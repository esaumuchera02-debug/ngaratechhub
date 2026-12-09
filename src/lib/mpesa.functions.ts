import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { normalizeKenyanPhone } from "./mpesa";

const itemSchema = z.array(z.object({ id: z.string().uuid(), qty: z.number().int().min(1).max(50), phoneModel: z.string().trim().max(100).optional().default(""), colour: z.string().trim().max(60).optional().default("") })).min(1).max(30);
const fulfilmentSchema = z.enum(["pickup", "delivery"]);
const NAIROBI_DELIVERY_AREAS = [
  "ngara", "parklands", "westlands", "nairobi", "highlands plaza", "qwetu", "cbd", "central business district", "upper hill",
  "kilimani", "kileleshwa", "lavington", "hurlingham", "south b", "south c", "langata", "lang ata", "lang'ata",
  "karen", "runda", "gigiri", "muthaiga", "kasarani", "roysambu", "kahawa", "embakasi",
  "donholm", "umoja", "buruburu", "eastleigh", "pangani", "spring valley", "ridgeways",
  "garden estate", "ruaka", "ruiru", "thome", "imara daima", "syokimau", "fedha", "pipeline",
  "rongai", "ongata rongai", "ngong", "kikuyu", "kitengela", "kawangware", "dagoretti",
  "kariobangi", "dandora", "mathare", "githurai", "kahawa west", "kahawa sukari", "juja",
  "kiambu", "thika road", "mombasa road", "naivasha road",
] as const;

function isLikelyNairobiDeliveryAddress(value: string) {
  const normalized = value.toLowerCase().replace(/[’']/g, " ");
  const outsideNairobi = /\b(mombasa(?!\s+road)|kisumu|nakuru|eldoret|nyeri|meru|nanyuki|malindi|diani|voi|kakamega|kitale|bungoma|kericho|naivasha(?!\s+road))\b/i;
  return !outsideNairobi.test(normalized) && NAIROBI_DELIVERY_AREAS.some((area) => normalized.includes(area));
}

const deliveryInput = z.object({ address: z.string().trim().min(5).max(300) })
  .refine(({ address }) => isLikelyNairobiDeliveryAddress(address), {
    message: "Enter a Nairobi estate, building, road or neighbourhood for online delivery pricing.",
  });
const checkoutInput = z.object({
  requestFirstOrderDiscount: z.boolean().default(false),
  verificationToken: z.string().min(20).max(2000).optional(),
  sessionId: z.string().uuid().optional(),
  customerName: z.string().trim().min(1).max(100),
  customerEmail: z.string().trim().email().max(255),
  phone: z.string().trim().min(10).max(16),
  items: itemSchema,
  fulfilmentMethod: fulfilmentSchema.default("pickup"),
  deliveryAddress: z.string().trim().max(300).optional().default(""),
});

const DELIVERY_ORIGIN = "Highlands Plaza, Ground Floor, Opposite Qwetu Parklands, Ngara, Nairobi, Kenya";
const MIN_DELIVERY_FEE_KES = 150;
const ONLINE_DISCOUNT_RATE = 0.05;


const normalizeCheckoutEmail = (email: string) => email.trim().toLowerCase();
const verificationSecret = () => process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";

function checkoutSessionHash(sessionId: string) {
  const secret = verificationSecret();
  if (!secret) throw new Error("Email verification is not configured.");
  return createHash("sha256").update(secret).update(":checkout-session:").update(sessionId).digest("hex");
}

function signEmailVerification(email: string, phone: string, sessionHash: string, expiresAt: number) {
  const secret = verificationSecret();
  if (!secret) throw new Error("Email verification is not configured.");
  const payload = Buffer.from(JSON.stringify({ email, phone, sessionHash, exp: expiresAt })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function validateEmailVerification(token: string, email: string, phone: string, sessionHash: string) {
  const secret = verificationSecret();
  const [payload, signature] = token.split(".");
  if (!secret || !payload || !signature) return false;
  const expected = createHmac("sha256", secret).update(payload).digest();
  let supplied: Buffer;
  try { supplied = Buffer.from(signature, "base64url"); } catch { return false; }
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { email?: string; phone?: string; sessionHash?: string; exp?: number };
    return decoded.email === email && decoded.phone === phone && decoded.sessionHash === sessionHash && typeof decoded.exp === "number" && decoded.exp > Date.now();
  } catch { return false; }
}

export const sendCheckoutEmailCode = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({
    email: z.string().trim().email().max(255),
    phone: z.string().trim().min(10).max(16),
    sessionId: z.string().uuid(),
  }).parse(input))
  .handler(async ({ data }) => {
    // A low per-IP cap blocks legitimate shoppers sharing mobile-carrier, office or home Wi-Fi NAT.\n    // Keep the stricter per-email limit below (3/hour) as the primary OTP abuse control.\n    await enforcePublicRateLimit("checkout_email_otp_ip", 15, 3600);
    const email = normalizeCheckoutEmail(data.email);
    const phone = normalizeKenyanPhone(data.phone);
    const sessionHash = checkoutSessionHash(data.sessionId);
    await enforcePublicRateLimitForKey("checkout_email_otp_session", sessionHash, 3, 3600);
    const emailHash = createHash("sha256").update(verificationSecret()).update(":").update(email).digest("hex");
    const [{ supabaseAdmin }, { sendTemplateEmail }] = await Promise.all([
      import("@/integrations/supabase/client.server"),
      import("@/lib/email-templates/send-email"),
    ]);
    const { data: rateAllowed, error: rateError } = await (supabaseAdmin as any).rpc("consume_public_rate_limit", {
      p_scope: "checkout_email_otp_email", p_key_hash: emailHash, p_limit: 3, p_window_seconds: 3600,
    });
    if (rateError) {
      // Keep infrastructure failures distinct from a genuine per-email limit. A failed
      // rate-limit RPC must fail closed, but should not falsely tell every shopper that
      // their individual email has exceeded its allowance.
      console.error("[CHECKOUT] Email OTP rate-limit check failed", {
        code: rateError.code ?? "unknown",
        message: rateError.message ?? "Rate-limit RPC unavailable",
      });
      throw new Error("Email verification is temporarily unavailable. Please try again shortly.");
    }
    if (rateAllowed !== true) {
      throw new Error("Too many verification requests for this email. Please try again later.");
    }

    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const codeHash = createHash("sha256").update(verificationSecret()).update(":").update(email).update(":").update(phone).update(":").update(sessionHash).update(":").update(code).digest("hex");
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const { data: reserved, error } = await (supabaseAdmin as any).rpc("reserve_checkout_email_verification", {
      p_email: email,
      p_phone: phone,
      p_session_hash: sessionHash,
      p_code_hash: codeHash,
      p_expires_at: expiresAt,
    });
    if (error) {
      console.error("[CHECKOUT] Could not reserve verification code", { code: error.code ?? "unknown" });
      throw new Error("Email verification is temporarily unavailable. Please try again shortly.");
    }
    if (reserved !== true) {
      throw new Error("A verification code was sent recently. A code is already active for this checkout session. Use it or wait for its 10-minute expiry before requesting another.");
    }
    try {
      await sendTemplateEmail("checkout_email_verification", email, {
        templateData: { code, expiresMinutes: 10 },
        idempotencyKey: `checkout-email-code:${email}:${codeHash}`,
      });
    } catch (error) {
      await (supabaseAdmin as any).from("checkout_email_verifications").delete().eq("email", email).eq("session_hash", sessionHash).eq("code_hash", codeHash);
      console.error("[CHECKOUT] Verification email could not be sent", error instanceof Error ? error.message : "Unknown error");
      throw new Error("We couldn't send your verification code. Check your email address and try again.");
    }
    return { sent: true };
  });

export const verifyCheckoutEmailCode = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({
    email: z.string().trim().email().max(255),
    phone: z.string().trim().min(10).max(16),
    sessionId: z.string().uuid(),
    code: z.string().regex(/^\d{6}$/),
  }).parse(input))
  .handler(async ({ data }) => {
    await enforcePublicRateLimit("checkout_email_verify_ip", 10, 3600);
    const email = normalizeCheckoutEmail(data.email);
    const phone = normalizeKenyanPhone(data.phone);
    const sessionHash = checkoutSessionHash(data.sessionId);
    const [{ supabaseAdmin }] = await Promise.all([import("@/integrations/supabase/client.server")]);
    const { data: record, error } = await (supabaseAdmin as any).from("checkout_email_verifications")
      .select("email,phone,session_hash,code_hash,expires_at,attempts").eq("email", email).eq("session_hash", sessionHash).maybeSingle();
    if (error || !record || record.phone !== phone || new Date(record.expires_at).getTime() <= Date.now() || record.attempts >= 5) {
      throw new Error("That verification code is invalid or expired. Request a new code.");
    }
    const codeHash = createHash("sha256").update(verificationSecret()).update(":").update(email).update(":").update(phone).update(":").update(sessionHash).update(":").update(data.code).digest("hex");
    if (codeHash !== record.code_hash) {
      const { data: attempts } = await (supabaseAdmin as any).rpc("increment_checkout_email_attempt", {
        p_email: email, p_session_hash: sessionHash, p_code_hash: record.code_hash,
      });
      if (attempts == null || attempts >= 5) {
        throw new Error("Too many incorrect attempts for this checkout session. Request a new code after the current one expires.");
      }
      throw new Error("That verification code is incorrect. Please try again.");
    }
    const { data: consumedCode } = await (supabaseAdmin as any).from("checkout_email_verifications")
      .delete().eq("email", email).eq("session_hash", sessionHash).eq("code_hash", record.code_hash)
      .select("email").maybeSingle();
    if (!consumedCode) throw new Error("That verification code was already used. Request a new code.");
    const verificationToken = signEmailVerification(email, phone, sessionHash, Date.now() + 15 * 60 * 1000);
    const tokenHash = createHash("sha256").update(verificationToken).digest("hex");
    const { error: tokenError } = await (supabaseAdmin as any).from("checkout_email_verified_tokens").insert({
      token_hash: tokenHash, email, phone, session_hash: sessionHash, expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    });
    if (tokenError) throw new Error("We couldn't complete email verification. Please request a new code.");
    return { verificationToken };
  });

async function hasPreviousPaidOrder(supabaseAdmin: any, email: string, phone: string) {
  const [emailPaid, phonePaid, emailPendingDiscount, phonePendingDiscount] = await Promise.all([
    // paid_at is historical and remains set even if an admin later changes fulfilment/cancellation status.
    supabaseAdmin.from("orders").select("id").not("paid_at", "is", null).ilike("customer_email", email).limit(1),
    supabaseAdmin.from("orders").select("id").not("paid_at", "is", null).eq("customer_phone", phone).limit(1),
    supabaseAdmin.from("orders").select("id").eq("status", "pending_payment").gt("discount_kes", 0).ilike("customer_email", email).limit(1),
    supabaseAdmin.from("orders").select("id").eq("status", "pending_payment").gt("discount_kes", 0).eq("customer_phone", phone).limit(1),
  ]);
  const errors = [emailPaid, phonePaid, emailPendingDiscount, phonePendingDiscount].filter((result) => result.error);
  if (errors.length) {
    console.error("[CHECKOUT] Could not verify first-order discount eligibility", {
      errorCodes: errors.map((result) => result.error?.code ?? "unknown"),
    });
    throw new Error("We couldn't verify first-order discount eligibility. Please try again.");
  }
  return [emailPaid, phonePaid, emailPendingDiscount, phonePendingDiscount]
    .some((result) => (result.data?.length ?? 0) > 0);
}


async function enforcePublicRateLimitForKey(scope: string, rawKey: string, limit: number, windowSeconds: number) {
  const pepper = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!pepper) throw new Error("Request protection is not configured.");
  const keyHash = createHash("sha256").update(pepper).update(":").update(scope).update(":").update(rawKey).digest("hex");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await (supabaseAdmin as any).rpc("consume_public_rate_limit", {
    p_scope: scope,
    p_key_hash: keyHash,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error("[RATE LIMIT] Could not evaluate public request limit", { scope, code: error.code });
    throw new Error("Checkout protection is temporarily unavailable. Please try again shortly.");
  }
  if (data !== true) {
    throw new Error("Too many requests. Please wait a moment and try again.");
  }
}

async function enforcePublicRateLimit(scope: string, limit: number, windowSeconds: number) {
  const request = getRequest();
  const forwarded = request?.headers.get("cf-connecting-ip")
    ?? request?.headers.get("x-real-ip")
    ?? request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!forwarded) throw new Error("We couldn't verify this request. Please try again.");
  await enforcePublicRateLimitForKey(scope, forwarded, limit, windowSeconds);
}

type GeoPoint = { lat: number; lng: number };

async function getCachedGeocode(supabaseAdmin: any, address: string): Promise<GeoPoint> {
  const apiKey = process.env["GOOGLE_MAPS_API_KEY"];
  if (!apiKey) throw new Error("Online delivery location verification is not configured. Please contact Ngara Tech Hub on WhatsApp.");
  const normalized = address.trim().toLowerCase().replace(/[^a-z0-9\s,-]/g, " ").replace(/\s+/g, " ").slice(0, 300);
  const pepper = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!pepper) throw new Error("Delivery location verification is temporarily unavailable.");
  const keyHash = createHash("sha256").update(pepper).update(":delivery-geocode:").update(normalized).digest("hex");
  const freshSince = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data: cached, error: cacheError } = await supabaseAdmin.from("delivery_geocode_cache")
    .select("latitude,longitude").eq("key_hash", keyHash).gt("cached_at", freshSince).maybeSingle();
  if (!cacheError && cached) {
    const lat = Number(cached.latitude), lng = Number(cached.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
  }

  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("address", address);
  url.searchParams.set("components", "country:KE");
  url.searchParams.set("key", apiKey);
  const response = await fetch(url, { redirect: "manual" });
  if (!response.ok) throw new Error("Delivery location verification is temporarily unavailable. Please contact us on WhatsApp.");
  const result = await response.json() as {
    status?: string;
    results?: Array<{ geometry?: { location?: { lat?: number; lng?: number } }; address_components?: Array<{ short_name?: string; types?: string[] }> }>;
  };
  const first = result.results?.[0];
  const location = first?.geometry?.location;
  const isKenya = first?.address_components?.some((component) => component.types?.includes("country") && component.short_name === "KE");
  if (result.status !== "OK" || !location || typeof location.lat !== "number" || typeof location.lng !== "number" || !isKenya) {
    throw new Error("We couldn't verify that delivery location in Kenya. Enter a Nairobi estate, building or road.");
  }
  const point = { lat: location.lat, lng: location.lng };
  const { error: cacheWriteError } = await supabaseAdmin.from("delivery_geocode_cache").upsert({
    key_hash: keyHash, latitude: point.lat, longitude: point.lng, cached_at: new Date().toISOString(),
  }, { onConflict: "key_hash" });
  if (cacheWriteError) console.warn("[DELIVERY] Geocode cache write unavailable", { code: cacheWriteError.code ?? "unknown" });
  return point;
}

function straightLineDistanceKm(a: GeoPoint, b: GeoPoint) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const dLat = radians(b.lat - a.lat), dLng = radians(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

async function calculateRoadDelivery(origin: GeoPoint, destination: GeoPoint) {
  const apiKey = process.env["GOOGLE_MAPS_API_KEY"];
  if (!apiKey) throw new Error("Online delivery pricing is not yet activated. Please contact Ngara Tech Hub on WhatsApp.");
  const response = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "routes.distanceMeters",
    },
    body: JSON.stringify({
      origin: { location: { latLng: { latitude: origin.lat, longitude: origin.lng } } },
      destination: { location: { latLng: { latitude: destination.lat, longitude: destination.lng } } },
      travelMode: "DRIVE",
      routingPreference: "TRAFFIC_UNAWARE",
    }),
    redirect: "manual",
  });
  if (!response.ok) {
    const body = await response.text();
    // Log provider diagnostics only; never log the API key or request headers.
    console.error("[DELIVERY] Google Routes API request failed", {
      status: response.status,
      statusText: response.statusText,
      contentType: response.headers.get("content-type"),
      bodyPreview: body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 500),
    });
    throw new Error("We couldn't calculate the road distance. Please check the location or contact us on WhatsApp.");
  }
  const result = await response.json() as {
    routes?: Array<{ distanceMeters?: number }>;
  };
  const route = result.routes?.[0];
  if (!route || typeof route.distanceMeters !== "number" || !Number.isFinite(route.distanceMeters) || route.distanceMeters <= 0) {
    console.error("[DELIVERY] Google Routes API returned no usable route", {
      routeCount: result.routes?.length ?? 0,
      hasDistance: typeof route?.distanceMeters === "number",
    });
    throw new Error("We couldn't find that delivery location. Enter a more specific estate, building or road in Nairobi.");
  }
  const distanceKm = Math.round((route.distanceMeters / 1000) * 10) / 10;
  // Keep online routing within the Nairobi delivery area; longer routes require manual confirmation.
  if (distanceKm > 35) {
    throw new Error("That location is outside our online Nairobi delivery area. Please contact us on WhatsApp.");
  }
  const baseFee = Number(process.env["DELIVERY_BASE_FEE_KES"] ?? MIN_DELIVERY_FEE_KES);
  const perKmRate = Number(process.env["DELIVERY_PER_KM_KES"] ?? 30);
  if (!Number.isFinite(baseFee) || !Number.isFinite(perKmRate) || baseFee < MIN_DELIVERY_FEE_KES || perKmRate < 0) {
    throw new Error("Delivery pricing is not configured correctly. Please contact Ngara Tech Hub.");
  }
  const deliveryFeeKes = Math.ceil(baseFee + Math.ceil(distanceKm) * perKmRate);
  if (!Number.isSafeInteger(deliveryFeeKes) || deliveryFeeKes > 20000) {
    throw new Error("That delivery location is outside the current online delivery range. Please contact us on WhatsApp.");
  }
  return { distanceKm, deliveryFeeKes };
}

async function getCachedRoadDelivery(supabaseAdmin: any, address: string) {
  const normalizedAddress = address.trim().toLowerCase().replace(/[^a-z0-9\s,-]/g, " ").replace(/\s+/g, " ").slice(0, 300);
  if (normalizedAddress.length < 5 || !isLikelyNairobiDeliveryAddress(normalizedAddress)) {
    throw new Error("Enter a Nairobi estate, building, road or neighbourhood for online delivery pricing.");
  }
  const pepper = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  const keyHash = pepper
    ? createHash("sha256").update(pepper).update(":delivery:").update(normalizedAddress).digest("hex")
    : null;
  const freshSince = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // Resolve and validate coordinates before either returning a cached quote or
  // making the billable Routes API call. This also validates older quote-cache rows.
  const [originPoint, destinationPoint] = await Promise.all([
    getCachedGeocode(supabaseAdmin, DELIVERY_ORIGIN),
    getCachedGeocode(supabaseAdmin, `${normalizedAddress}, Nairobi, Kenya`),
  ]);
  const straightLineKm = straightLineDistanceKm(originPoint, destinationPoint);
  if (!Number.isFinite(straightLineKm) || straightLineKm > 35) {
    throw new Error("That location is outside our online Nairobi delivery radius. Please contact us on WhatsApp.");
  }

  // The cache is an optimization only. Missing tables, schema-cache lag, or cache
  // outages must never prevent a fresh Google Routes quote from being calculated.
  if (keyHash) {
    const { data: cached, error: cacheReadError } = await (supabaseAdmin as any).from("delivery_quote_cache")
      .select("distance_km,delivery_fee_kes").eq("key_hash", keyHash).gt("cached_at", freshSince).maybeSingle();
    if (cacheReadError) {
      console.warn("[DELIVERY] Cache lookup unavailable; calculating a fresh route", { code: cacheReadError.code ?? "unknown" });
    } else if (cached) {
      const distanceKm = Number(cached.distance_km);
      const deliveryFeeKes = Number(cached.delivery_fee_kes);
      if (Number.isFinite(distanceKm) && distanceKm > 0 && distanceKm <= 35 && Number.isSafeInteger(deliveryFeeKes) && deliveryFeeKes >= MIN_DELIVERY_FEE_KES && deliveryFeeKes <= 20000) {
        return { distanceKm, deliveryFeeKes };
      }
      console.warn("[DELIVERY] Ignoring invalid cached quote and calculating a fresh route");
    }
  } else {
    console.warn("[DELIVERY] Cache key unavailable; calculating a fresh route without caching");
  }

  const quote = await calculateRoadDelivery(originPoint, destinationPoint);
  if (keyHash) {
    const { error: cacheWriteError } = await (supabaseAdmin as any).from("delivery_quote_cache").upsert({
      key_hash: keyHash,
      distance_km: quote.distanceKm,
      delivery_fee_kes: quote.deliveryFeeKes,
      cached_at: new Date().toISOString(),
    }, { onConflict: "key_hash" });
    if (cacheWriteError) {
      console.warn("[DELIVERY] Cache write unavailable; returning the calculated quote", { code: cacheWriteError.code ?? "unknown" });
    }
  }
  return quote;
}
export const getDeliveryQuote = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => deliveryInput.parse(input))
  .handler(async ({ data }) => {
    await enforcePublicRateLimit("delivery_quote", 5, 900);
    await enforcePublicRateLimitForKey("delivery_quote_address", data.address.trim().toLowerCase(), 5, 900);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { distanceKm, deliveryFeeKes } = await getCachedRoadDelivery(supabaseAdmin, data.address);
    return { distanceKm, deliveryFeeKes };
  });

export const initiateMpesaCheckout = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => checkoutInput.parse(input))
  .handler(async ({ data }) => {
    const phone = normalizeKenyanPhone(data.phone);
    const email = normalizeCheckoutEmail(data.customerEmail);
    const sessionHash = data.requestFirstOrderDiscount && data.sessionId
      ? checkoutSessionHash(data.sessionId)
      : "";
    if (data.requestFirstOrderDiscount) {
      if (!data.sessionId || !data.verificationToken ||
          !validateEmailVerification(data.verificationToken, email, phone, sessionHash)) {
        throw new Error("Verify your email to claim the optional first-order discount, or continue without the discount.");
      }
    }
    // Keep a strict per-phone cap, but allow more requests per source IP because
    // mobile carriers and shared networks commonly place many customers behind one public IP.
    await enforcePublicRateLimitForKey("mpesa_stk_phone", phone, 3, 900);
    await enforcePublicRateLimit("mpesa_stk_ip", 15, 900);
    const [{ supabaseAdmin }, { createDarajaPassword, getDarajaAccessToken, getDarajaConfig, postDarajaJson }, { createDocumentUrl }] = await Promise.all([
      import("@/integrations/supabase/client.server"),
      import("./mpesa.server"),
      import("./documents/order-pdf.server"),
    ]);

    const config = getDarajaConfig();
    let token: string;
    try {
      token = await getDarajaAccessToken(config);
    } catch (error) {
      // Keep provider diagnostics in server logs; customers only see a plain message.
      console.error("[M-PESA] Could not get a Daraja access token", {
        environment: config.environment,
        message: error instanceof Error ? error.message : "Unknown error",
      });
      throw new Error("We couldn't start the M-PESA payment. Please try again or use the Till details.");
    }

    const ids = [...new Set(data.items.map((item) => item.id))];
    const { data: products, error: productsError } = await supabaseAdmin
      .from("products").select("id,name,category,price,in_stock,active,compatible_models,available_colours").in("id", ids);
    if (productsError) throw new Error("We couldn't verify the cart. Please try again.");
    if (!products || products.length !== ids.length || products.some((product) => !product.active || !product.in_stock || product.price == null || Number(product.price) <= 0)) {
      throw new Error("One or more products are unavailable or need a confirmed price. Please refresh your cart.");
    }

    const byId = new Map(products.map((product) => [product.id, product]));
    const snapshot = data.items.map((item) => {
      const product = byId.get(item.id);
      if (!product) throw new Error("A cart item could not be verified.");
      const compatibleModels = Array.isArray(product.compatible_models) ? product.compatible_models : [];
      const availableColours = Array.isArray(product.available_colours) ? product.available_colours : [];
      const requiresModel = /case|cover|screen protector|screen glass|tempered glass|screen guard/i.test(`${product.name} ${product.category}`);
      if ((compatibleModels.length > 0 || requiresModel) && !item.phoneModel) {
        throw new Error(`Select a phone model for ${product.name}.`);
      }
      if (compatibleModels.length > 0 && !compatibleModels.includes(item.phoneModel)) {
        throw new Error(`The selected phone model is not available for ${product.name}. Please refresh the shop and try again.`);
      }
      if (availableColours.length > 0 && !item.colour) {
        throw new Error(`Select a colour for ${product.name}.`);
      }
      if (availableColours.length > 0 && !availableColours.includes(item.colour)) {
        throw new Error(`The selected colour is not available for ${product.name}. Please refresh the shop and try again.`);
      }
      return { product_id: product.id, name: product.name, unit_price_kes: Number(product.price), quantity: item.qty, ...(item.phoneModel ? { phone_model: item.phoneModel } : {}), ...(item.colour ? { colour: item.colour } : {}) };
    });
    const subtotal = snapshot.reduce((sum, item) => sum + Math.round(item.unit_price_kes * 100) / 100 * item.quantity, 0);
    if (!Number.isSafeInteger(Math.round(subtotal)) || subtotal < 1 || subtotal > 250000) {
      throw new Error("The order total is outside the supported M-PESA payment range.");
    }

    let deliveryFeeKes = 0;
    let distanceKm: number | null = null;
    let normalizedAddress: string | null = null;
    if (data.fulfilmentMethod === "delivery") {
      await enforcePublicRateLimit("delivery_checkout", 5, 900);
      normalizedAddress = data.deliveryAddress.trim();
      await enforcePublicRateLimitForKey("delivery_checkout_address", normalizedAddress.toLowerCase(), 5, 900);
      if (normalizedAddress.length < 5) throw new Error("Enter a complete delivery location.");
      const quote = await getCachedRoadDelivery(supabaseAdmin, normalizedAddress);
      deliveryFeeKes = quote.deliveryFeeKes;
      distanceKm = quote.distanceKm;
    }
    // Apply the 5% promotion only to a customer's first successfully paid order.
    // Match by either email or M-PESA phone so changing one contact detail does not repeat it.
    const returningCustomer = data.requestFirstOrderDiscount
      ? await hasPreviousPaidOrder(supabaseAdmin, email, phone)
      : true;
    let discountKes = data.requestFirstOrderDiscount && !returningCustomer
      ? Math.round(Math.round(subtotal) * ONLINE_DISCOUNT_RATE)
      : 0;
    let amountKes = Math.round(subtotal) - discountKes + deliveryFeeKes;
    if (!Number.isSafeInteger(amountKes) || amountKes < 1 || amountKes > 250000) {
      throw new Error("The order total is outside the supported M-PESA payment range.");
    }

    if (data.requestFirstOrderDiscount) {
      const tokenHash = createHash("sha256").update(data.verificationToken!).digest("hex");
      const { data: consumedToken, error: consumeError } = await (supabaseAdmin as any).from("checkout_email_verified_tokens")
        .update({ consumed_at: new Date().toISOString() })
        .eq("token_hash", tokenHash).eq("email", email).eq("phone", phone).eq("session_hash", sessionHash)
        .is("consumed_at", null).gt("expires_at", new Date().toISOString())
        .select("token_hash").maybeSingle();
      if (consumeError || !consumedToken) {
        throw new Error("Your email verification has expired or was already used. Please verify again.");
      }
    }
    const orderPayload = {
      customer_name: data.customerName,
      customer_email: email,
      customer_phone: phone,
      items: snapshot,
      amount_kes: amountKes,
      discount_kes: discountKes,
      status: "pending_payment",
      fulfilment_method: data.fulfilmentMethod,
      delivery_address: normalizedAddress,
      delivery_distance_km: distanceKm,
      delivery_fee_kes: deliveryFeeKes,
    };
    let { data: order, error: orderError } = await supabaseAdmin.from("orders").insert(orderPayload).select("id").single();
    // Partial unique indexes in migration 0023 serialize first-order discount claims
    // by email and phone. If another checkout won the race, retry at regular price.
    if (orderError?.code === "23505" && discountKes > 0) {
      console.info("[CHECKOUT] Concurrent first-order discount claim detected; continuing at regular price.");
      discountKes = 0;
      amountKes = Math.round(subtotal) + deliveryFeeKes;
      order = null;
      ({ data: order, error: orderError } = await supabaseAdmin.from("orders")
        .insert({ ...orderPayload, amount_kes: amountKes, discount_kes: 0 }).select("id").single());
    }
    if (orderError || !order) {
      console.error("[M-PESA] Order insert failed", {
        code: orderError?.code ?? null,
        message: orderError?.message ?? "No order row returned",
        details: orderError?.details ?? null,
        hint: orderError?.hint ?? null,
      });
      throw new Error("We couldn't create your order. Please try again.");
    }

    const { data: payment, error: paymentError } = await supabaseAdmin.from("mpesa_payments").insert({
      order_id: order.id, phone_number: phone, amount_kes: amountKes, status: "initiated",
    }).select("id").single();
    if (paymentError || !payment) {
      await supabaseAdmin.from("orders").delete().eq("id", order.id);
      throw new Error("We couldn't prepare the payment. Please try again.");
    }

    let requestAccepted = false;
    const { timestamp, password } = createDarajaPassword(config);
    try {
      const { response, result } = await postDarajaJson<{
        MerchantRequestID?: string;
        CheckoutRequestID?: string;
        ResponseCode?: string;
        ResponseDescription?: string;
        errorCode?: string;
        errorMessage?: string;
      }>(
        config,
        token,
        "/mpesa/stkpush/v1/processrequest",
        {
          BusinessShortCode: config.shortcode,
          Password: password,
          Timestamp: timestamp,
          TransactionType: config.transactionType,
          Amount: amountKes,
          PartyA: phone,
          PartyB: config.partyB,
          PhoneNumber: phone,
          CallBackURL: config.callbackUrl,
          AccountReference: `NTH-${order.id.slice(0, 8)}`,
          TransactionDesc: "Ngara Tech Hub shop order",
        },
        "M-PESA STK Push",
      );
      if (!response.ok || result.ResponseCode !== "0" || !result.CheckoutRequestID) {
        console.error("[M-PESA] STK request rejected by Daraja", {
          environment: config.environment,
          errorCode: result.errorCode ?? null,
          errorMessage: result.errorMessage ?? result.ResponseDescription ?? null,
        });
        throw new Error(`DARAJA_PROVIDER:${result.errorCode ?? "unknown"}:${result.errorMessage ?? result.ResponseDescription ?? "Unknown provider response"}`);
      }
      requestAccepted = true;
      const { error: trackingError } = await supabaseAdmin.from("mpesa_payments").update({
        merchant_request_id: result.MerchantRequestID ?? null,
        checkout_request_id: result.CheckoutRequestID,
        status: "pending",
        updated_at: new Date().toISOString(),
      }).eq("id", payment.id);
      if (trackingError) throw new Error("The accepted payment request could not be tracked.");
      try {
        const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
        await sendTemplateEmail("order_confirmation", email, {
          templateData: {
            name: data.customerName,
            orderId: order.id,
            amountKes,
            items: snapshot,
            fulfilmentMethod: data.fulfilmentMethod,
            deliveryAddress: normalizedAddress,
            phone,
            email,
            invoicePdfUrl: createDocumentUrl({ type: "invoice", orderId: order.id }),
            discountKes,
            deliveryFeeKes,
          },
          idempotencyKey: `order-confirmation:${order.id}`,
        });
      } catch (emailError) {
        console.error("[EMAIL] Order confirmation failed", {
          orderId: order.id,
          message: emailError instanceof Error ? emailError.message : "Unknown error",
        });
      }
      try {
        const { BUSINESS } = await import("@/lib/business");
        const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
        const adminEmail = process.env["ADMIN_NOTIFICATION_EMAIL"] || BUSINESS.email;
        await sendTemplateEmail("admin_new_order", adminEmail, {
          templateData: {
            customerName: data.customerName,
            customerEmail: email,
            phone,
            orderId: order.id,
            amountKes,
            items: snapshot,
            fulfilmentMethod: data.fulfilmentMethod,
            deliveryAddress: normalizedAddress,
            discountKes,
            deliveryFeeKes,
          },
          idempotencyKey: `admin-order:${order.id}`,
        });
      } catch (emailError) {
        console.error("[EMAIL] Admin order notification failed", {
          orderId: order.id,
          message: emailError instanceof Error ? emailError.message : "Unknown error",
        });
      }
      return { orderId: order.id, checkoutRequestId: result.CheckoutRequestID, amountKes, deliveryFeeKes, discountKes, distanceKm };
    } catch (error) {
      const providerMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("[M-PESA] STK checkout failed", {
        environment: config.environment,
        providerError: providerMessage.startsWith("DARAJA_PROVIDER:") ? providerMessage.slice("DARAJA_PROVIDER:".length) : null,
        message: providerMessage.startsWith("DARAJA_PROVIDER:") ? "Daraja rejected the STK request." : providerMessage,
      });
      if (!requestAccepted) {
        await supabaseAdmin.from("orders").update({ status: "payment_failed" }).eq("id", order.id);
        await supabaseAdmin.from("mpesa_payments").update({
          status: "failed",
          result_description: "The STK request was not accepted.",
          updated_at: new Date().toISOString(),
        }).eq("id", payment.id);
        if (/Unable to lock subscriber|already in process/i.test(providerMessage)) {
          throw new Error("You already have an M-PESA prompt waiting on your phone. Complete or cancel it, wait about a minute, then try again.");
        }
        throw new Error("We couldn't start the M-PESA payment. Please try again or use the Till details.");
      }
      throw new Error("The M-PESA request was sent, but status tracking is unavailable. Do not pay again; contact us on WhatsApp for help.");
    }
  });

export const getMpesaOrderStatus = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({
    orderId: z.string().uuid(),
    checkoutRequestId: z.string().min(1).max(150),
  }).parse(input))
  .handler(async ({ data }) => {
    const [{ supabaseAdmin }, { queryDarajaStkPayment }] = await Promise.all([
      import("@/integrations/supabase/client.server"),
      import("./mpesa.server"),
    ]);
    const { data: payment, error: paymentError } = await supabaseAdmin
      .from("mpesa_payments")
      .select("id,order_id,status,mpesa_receipt_number")
      .eq("order_id", data.orderId)
      .eq("checkout_request_id", data.checkoutRequestId)
      .maybeSingle();
    if (paymentError || !payment) throw new Error("Payment request not found.");

    const { data: order, error } = await supabaseAdmin
      .from("orders").select("status,amount_kes").eq("id", data.orderId).maybeSingle();
    if (error || !order) throw new Error("Order not found.");

    // Recover safely if the payment row was marked successful but the order update
    // did not complete (for example, if the callback was interrupted between writes).
    // A successful payment row is only written after Daraja verification.
    if (order.status === "pending_payment" && payment.status === "success") {
      const { error: reconcileError } = await supabaseAdmin.from("orders")
        .update({
          status: "paid",
          paid_at: new Date().toISOString(),
          payment_method: "mpesa",
          payment_reference: payment.mpesa_receipt_number,
        })
        .eq("id", data.orderId)
        .eq("status", "pending_payment");
      if (reconcileError) {
        console.error("[M-PESA] Could not reconcile an already-confirmed payment", {
          orderId: data.orderId,
          message: reconcileError.message,
        });
        throw new Error("Payment is confirmed, but the order update needs attention.");
      }
    }

    // Only query Safaricom while the matching local payment is still pending.
    // A provider-confirmed success for this exact CheckoutRequestID safely repairs a missed callback.
    if (order.status === "pending_payment" && payment.status === "pending") {
      try {
        const result = await queryDarajaStkPayment(data.checkoutRequestId);
        if (
          result.ResponseCode === "0" &&
          String(result.ResultCode) === "0" &&
          result.CheckoutRequestID === data.checkoutRequestId
        ) {
          const now = new Date().toISOString();
          const { error: paymentUpdateError } = await supabaseAdmin.from("mpesa_payments").update({
            status: "success",
            result_code: 0,
            result_description: result.ResultDesc ?? "Safaricom STK Query confirmed payment",
            updated_at: now,
          }).eq("id", payment.id).eq("checkout_request_id", data.checkoutRequestId).eq("status", "pending");
          if (paymentUpdateError) throw new Error("Could not record the Safaricom-confirmed payment.");
          const { error: orderUpdateError } = await supabaseAdmin.from("orders")
            .update({ status: "paid", paid_at: now }).eq("id", data.orderId).eq("status", "pending_payment");
          if (orderUpdateError) throw new Error("Could not update the confirmed order.");
        }
      } catch (error) {
        // A query timeout or a still-processing response must never be treated as a failed payment.
        console.warn("[M-PESA] STK status query did not confirm payment", error instanceof Error ? error.message : "Unknown error");
      }
    }

    const { data: latestOrder, error: latestOrderError } = await supabaseAdmin
      .from("orders").select("status,amount_kes").eq("id", data.orderId).maybeSingle();
    if (latestOrderError || !latestOrder) throw new Error("Order not found.");
    return { status: latestOrder.status, amountKes: latestOrder.amount_kes };
  });
