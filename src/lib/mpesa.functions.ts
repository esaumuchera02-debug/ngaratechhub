import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { normalizeKenyanPhone } from "./mpesa";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { SERVICE_DETAILS, quoteOrder, type OrderState } from "@/lib/service-details";
import { bulkEstimate, type BulkJob } from "@/lib/bulk-calculator";
import { calculateDeliveryFee, getDeliveryArea, qualifiesForFreeNairobiDelivery, MATATU_PARCEL_DELIVERY_FEE_KES } from "@/lib/delivery-rates";
import { createShopTrackingUrl } from "@/lib/order-tracking";
import { getAvailableProductColours } from "@/lib/product-variants";

const bulkJobSchema = z.object({ documents: z.array(z.object({ pages: z.number().int().min(1).max(100000), copies: z.number().int().min(1).max(10000) })).min(1).max(100), colour: z.enum(["bw", "colour"]), paper: z.enum(["white80", "cream80", "white100", "glossy150"]), binding: z.enum(["none", "tape", "thread", "spiral"]), sides: z.enum(["single", "double"]) });
const printOrderSchema = z.object({ serviceKey: z.string().trim().min(1).max(80), bulkJob: bulkJobSchema.optional(), attachments: z.array(z.object({ path: z.string().min(1).max(500), name: z.string().trim().min(1).max(180), size: z.number().int().positive().max(50 * 1024 * 1024), type: z.string().max(120) })).max(5).optional(), uploadFolder: z.string().uuid().optional(), uploadToken: z.string().min(40).max(200).optional(), state: z.object({ selected: z.record(z.string(), z.string().max(120)).default({}), quantity: z.number().int().min(1).max(100000), turnaround: z.enum(["rush", "express", "standard"]).optional(), zone: z.string().max(40).optional(), date: z.string().max(10).optional(), deliveryTown: z.string().max(100).optional(), deliveryCourier: z.string().max(120).optional(), deliveryMethod: z.enum(["doorstep_rider", "matatu_parcel"]).optional(), parcelDestination: z.string().max(100).optional(), parcelService: z.string().max(120).optional(), artwork: z.enum(["ready", "later", "design"]).optional(), fileName: z.string().max(255).optional(), binding: z.string().max(100).optional(), boundCopies: z.number().int().min(1).max(10000).optional(), notes: z.string().max(500).optional(), size: z.string().max(80).optional(), laminate: z.boolean().optional(), laminatedSheets: z.number().int().min(1).max(100000).optional(), documents: z.array(z.object({ pages: z.number().int().min(1).max(100000), copies: z.number().int().min(1).max(10000) })).max(100).optional() }) });
const itemSchema = z.array(z.object({ id: z.string().trim().min(1).max(120), qty: z.number().int().min(1).max(50), clientQuoteKes: z.number().finite().nonnegative().nullable().optional(), phoneModel: z.string().trim().max(100).optional().default(""), colour: z.string().trim().max(60).optional().default(""), printOrder: printOrderSchema.optional() }).superRefine((item, ctx) => {
  if (item.printOrder && !item.id.startsWith("svc-")) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["id"], message: "Printing cart lines must use a service cart ID." });
  if (!item.printOrder && !z.string().uuid().safeParse(item.id).success) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["id"], message: "Product cart lines must use a valid product ID." });
  if (item.printOrder && item.clientQuoteKes == null) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["clientQuoteKes"], message: "A displayed print quote is required for price confirmation." });
})).min(1).max(30);
const ONLINE_PRINT_ELIGIBLE_SERVICES = new Set([
  "Business Cards", "Posters & Flyers", "Stickers & Product Labels", "Water Bottle Labels",
  "Banners", "Certificates", "Letterheads",
]);
const ONLINE_PRINT_DISCOUNT_RATE = 0.10;
const ONLINE_PRINT_DISCOUNT_CAP_KES = 500;

const fulfilmentSchema = z.enum(["pickup", "delivery"]);
const deliveryMethodSchema = z.enum(["doorstep_rider", "matatu_parcel"]);
const checkoutInput = z.object({
  requestShopFirstOrderDiscount: z.boolean().default(false),
  requestPrintFirstOrderDiscount: z.boolean().default(false),
  pointsToRedeem: z.number().int().min(0).max(250000).default(0),
  loyaltyAuthorizationToken: z.string().min(20).max(2000).optional(),
  verificationToken: z.string().min(20).max(2000).optional(),
  sessionId: z.string().uuid().optional(),
  customerName: z.string().trim().min(1).max(100),
  customerEmail: z.string().trim().email().max(255),
  privacyTermsAccepted: z.literal(true),
  ageGuardianConfirmed: z.literal(true),
  etimsRequested: z.boolean().default(false),
  companyName: z.string().trim().min(1).max(160).optional(),
  kraPin: z.string().trim().toUpperCase().regex(/^[A-Z]\d{9}[A-Z]$/).optional(),
  phone: z.string().trim().min(10).max(16),
  items: itemSchema,
  fulfilmentMethod: fulfilmentSchema.default("pickup"),
  deliveryZone: z.string().max(80).default(""),
  deliveryMethod: deliveryMethodSchema.default("doorstep_rider"),
  parcelDestination: z.string().trim().max(100).optional().default(""),
  parcelService: z.string().trim().max(120).optional().default(""),
  deliveryAddress: z.string().trim().max(250).optional().default(""),
  deliveryTown: z.string().trim().max(100).optional().default(""),
  deliveryCourier: z.string().trim().max(120).optional().default(""),
});


const ONLINE_DISCOUNT_RATE = 0.05;

function signLoyaltyRedemptionAuthorization(userId: string, phone: string, expiresAt: number) {
  const secret = verificationSecret();
  if (!secret) throw new Error("Rewards verification is not configured.");
  const payload = Buffer.from(JSON.stringify({ userId, phone, exp: expiresAt })).toString("base64url");
  const signature = createHmac("sha256", secret).update("loyalty-redemption:").update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function validateLoyaltyRedemptionAuthorization(token: string, phone: string) {
  const secret = verificationSecret();
  const [payload, signature] = token.split(".");
  if (!secret || !payload || !signature) return false;
  const expected = createHmac("sha256", secret).update("loyalty-redemption:").update(payload).digest();
  let supplied: Buffer;
  try { supplied = Buffer.from(signature, "base64url"); } catch { return false; }
  if (supplied.length !== expected.length || !timingSafeEqual(expected, supplied)) return false;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { userId?: unknown; phone?: unknown; exp?: unknown };
    return typeof claims.userId === "string" && claims.phone === phone &&
      typeof claims.exp === "number" && Number.isSafeInteger(claims.exp) && claims.exp > Date.now() &&
      claims.exp <= Date.now() + 6 * 60 * 1000;
  } catch { return false; }
}

export const authorizeLoyaltyRedemption = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ phone: z.string().trim().min(10).max(16) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: authResult, error } = await context.supabase.auth.getUser();
    const user = authResult?.user;
    if (error || !user) {
      throw new Error("Sign in to your customer account and verify your mobile number before redeeming Ngara Rewards.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: manualVerification, error: manualVerificationError } = await (supabaseAdmin as any)
      .from("customer_phone_verifications")
      .select("phone")
      .eq("user_id", user.id)
      .eq("status", "verified")
      .order("verified_at", { ascending: false })
      .limit(1).maybeSingle();
    if (manualVerificationError && manualVerificationError.code !== "42P01") {
      throw new Error("We couldn't confirm your verified mobile number. Please try again.");
    }
    const accountPhone = manualVerification?.phone ?? (user.phone_confirmed_at ? user.phone : null);
    if (!accountPhone) {
      throw new Error("Verify your mobile number through your Ngara Tech Hub account before redeeming Ngara Rewards.");
    }
    const verifiedPhone = normalizeKenyanPhone(accountPhone);
    if (normalizeKenyanPhone(data.phone) !== verifiedPhone) {
      throw new Error("Ngara Rewards can only be redeemed when the M-PESA number matches the verified mobile number on your account.");
    }
    return { token: signLoyaltyRedemptionAuthorization(context.userId, verifiedPhone, Date.now() + 5 * 60 * 1000) };
  });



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
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    email: z.string().trim().email().max(255),
    phone: z.string().trim().min(10).max(16),
    sessionId: z.string().uuid(),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: authResult, error: authError } = await context.supabase.auth.getUser();
    const user = authResult?.user;
    if (authError || !user || user.is_anonymous || !user.email || !user.email_confirmed_at) {
      throw new Error("Sign in with a verified account email to use checkout email verification. You can still purchase as a guest without first-order discounts.");
    }
    const email = normalizeCheckoutEmail(user.email);
    if (normalizeCheckoutEmail(data.email) !== email) {
      throw new Error("Checkout verification can only use your verified account email. Enter that address for this order.");
    }
    const phone = normalizeKenyanPhone(data.phone);
    const sessionHash = checkoutSessionHash(data.sessionId);
    await Promise.all([
      enforcePublicRateLimit("checkout_email_otp_ip", 10, 3600),
      enforcePublicRateLimitForKey("checkout_email_otp_email", email, 3, 3600),
      enforcePublicRateLimitForKey("checkout_email_otp_session", sessionHash, 3, 3600),
    ]);
    const [{ supabaseAdmin }, { sendTemplateEmail }] = await Promise.all([
      import("@/integrations/supabase/client.server"),
      import("@/lib/email-templates/send-email"),
    ]);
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
      const result = await sendTemplateEmail("checkout_email_verification", email, {
        templateData: { code, expiresMinutes: 10 },
        idempotencyKey: `checkout-email-code:${email}:${codeHash}`,
      });
      if (!result.sent) throw new Error("Verification email was not delivered.");
    } catch (error) {
      await (supabaseAdmin as any).from("checkout_email_verifications").delete().eq("email", email).eq("session_hash", sessionHash).eq("code_hash", codeHash);
      console.error("[CHECKOUT] Verification email could not be sent", error instanceof Error ? error.message : "Unknown error");
      throw new Error("We couldn't send your verification code. Check your email address and try again.");
    }
    return { sent: true };
  });

export const verifyCheckoutEmailCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    email: z.string().trim().email().max(255),
    phone: z.string().trim().min(10).max(16),
    sessionId: z.string().uuid(),
    code: z.string().regex(/^\d{6}$/),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: authResult, error: authError } = await context.supabase.auth.getUser();
    const user = authResult?.user;
    if (authError || !user || user.is_anonymous || !user.email || !user.email_confirmed_at) {
      throw new Error("Sign in with a verified account email to use checkout email verification. You can still purchase as a guest without first-order discounts.");
    }
    const email = normalizeCheckoutEmail(user.email);
    if (normalizeCheckoutEmail(data.email) !== email) {
      throw new Error("Checkout verification can only use your verified account email. Enter that address for this order.");
    }
    await enforcePublicRateLimit("checkout_email_verify_ip", 10, 3600);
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
    // One verified email + M-PESA check returns eligibility for both independent offers.
    const [hasPreviousShopOrder, hasPreviousPrintOrder] = await Promise.all([
      hasPreviousPaidOrder(supabaseAdmin, email, phone),
      hasPreviousPaidPrintOrder(supabaseAdmin, email, phone),
    ]);
    const firstOrderDiscountEligible = !hasPreviousShopOrder;
    const firstPrintOrderDiscountEligible = !hasPreviousPrintOrder;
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
    return { verificationToken, firstOrderDiscountEligible, firstPrintOrderDiscountEligible };
  });

async function hasPreviousPaidPrintOrder(supabaseAdmin: any, email: string, phone: string) {
  const [emailPaid, phonePaid, emailPending, phonePending] = await Promise.all([
    supabaseAdmin.from("orders").select("items").not("paid_at", "is", null).eq("payment_method", "mpesa").ilike("customer_email", email).limit(1000),
    supabaseAdmin.from("orders").select("items").not("paid_at", "is", null).eq("payment_method", "mpesa").eq("customer_phone", phone).limit(1000),
    supabaseAdmin.from("orders").select("id").eq("status", "pending_payment").gt("online_printing_discount_kes", 0).ilike("customer_email", email).limit(1),
    supabaseAdmin.from("orders").select("id").eq("status", "pending_payment").gt("online_printing_discount_kes", 0).eq("customer_phone", phone).limit(1),
  ]);
  const errors = [emailPaid, phonePaid, emailPending, phonePending].filter((result) => result.error);
  if (errors.length) {
    console.error("[CHECKOUT] Could not verify first online print order eligibility", {
      errorCodes: errors.map((result) => result.error?.code ?? "unknown"),
    });
    throw new Error("We couldn't verify first online print order eligibility. Please try again.");
  }
  const hasPaidPrintOrder = [emailPaid, phonePaid].some((result) =>
    (result.data ?? []).some((order: any) =>
      Array.isArray(order.items) && order.items.some((line: any) =>
        typeof line?.service_key === "string" && line.service_key.length > 0
      )
    )
  );
  return hasPaidPrintOrder || (emailPending.data?.length ?? 0) > 0 || (phonePending.data?.length ?? 0) > 0;
}

async function hasPreviousPaidOrder(supabaseAdmin: any, email: string, phone: string) {
  const [emailPaid, phonePaid, emailPendingDiscount, phonePendingDiscount] = await Promise.all([
    // paid_at is historical and remains set even if an admin later changes fulfilment/cancellation status.
    supabaseAdmin.from("orders").select("items").not("paid_at", "is", null).ilike("customer_email", email).limit(1000),
    supabaseAdmin.from("orders").select("items").not("paid_at", "is", null).eq("customer_phone", phone).limit(1000),
    supabaseAdmin.from("orders").select("id").eq("status", "pending_payment").gt("welcome_discount_kes", 0).ilike("customer_email", email).limit(1),
    supabaseAdmin.from("orders").select("id").eq("status", "pending_payment").gt("welcome_discount_kes", 0).eq("customer_phone", phone).limit(1),
  ]);
  const errors = [emailPaid, phonePaid, emailPendingDiscount, phonePendingDiscount].filter((result) => result.error);
  if (errors.length) {
    console.error("[CHECKOUT] Could not verify first-order discount eligibility", {
      errorCodes: errors.map((result) => result.error?.code ?? "unknown"),
    });
    throw new Error("We couldn't verify first online shop order eligibility. Please try again.");
  }
  const hasPaidShopOrder = [emailPaid, phonePaid].some((result) =>
    (result.data ?? []).some((order: any) =>
      Array.isArray(order.items) && order.items.some((line: any) => typeof line?.product_id === "string")
    )
  );
  return hasPaidShopOrder ||
    (emailPendingDiscount.data?.length ?? 0) > 0 ||
    (phonePendingDiscount.data?.length ?? 0) > 0;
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

/**
 * Abuse controls shared by public checkout and customer payment retries.
 * The phone cooldown prevents repeated STK prompts, while the hourly phone
 * cap and source-IP cap constrain scripted order/payment creation.
 */
async function enforceMpesaCheckoutAbuseControls(phone: string) {
  await enforcePublicRateLimitForKey("mpesa_stk_phone_cooldown", phone, 1, 120);
  await enforcePublicRateLimitForKey("mpesa_stk_phone_hourly", phone, 5, 3600);
  await enforcePublicRateLimit("mpesa_stk_ip", 15, 900);
}

/**
 * A rate limit alone does not stop a second browser tab or a parallel request
 * from sending another prompt. Refuse a new prompt while this phone already
 * has a recent initiated/pending request. Failed/cancelled requests are not
 * included, so customers can retry after a genuine failure (subject to cooldown).
 */
async function assertNoRecentActiveStkPrompt(supabaseAdmin: any, phone: string) {
  const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { data, error } = await supabaseAdmin.from("mpesa_payments")
    .select("id")
    .eq("phone_number", phone)
    .in("status", ["initiated", "pending"])
    .gte("created_at", cutoff)
    .limit(1);
  if (error) {
    console.error("[M-PESA SECURITY] Could not check active phone prompts", { code: error.code ?? "unknown" });
    throw new Error("We couldn't verify whether an M-PESA prompt is already active. Please try again shortly.");
  }
  if (data?.length) {
    throw new Error("An M-PESA prompt is already active for this number. Complete or cancel it before requesting another.");
  }
}

export const initiateMpesaCheckout = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => checkoutInput.parse(input))
  .handler(async ({ data }) => {
    const phone = normalizeKenyanPhone(data.phone);
    if (data.pointsToRedeem > 0 && (!data.loyaltyAuthorizationToken || !validateLoyaltyRedemptionAuthorization(data.loyaltyAuthorizationToken, phone))) {
      throw new Error("Verify ownership of this mobile number in your signed-in customer account before redeeming Ngara Rewards.");
    }
    const email = normalizeCheckoutEmail(data.customerEmail);
    const needsEmailVerification = data.requestShopFirstOrderDiscount || data.requestPrintFirstOrderDiscount;
    const sessionHash = needsEmailVerification && data.sessionId
      ? checkoutSessionHash(data.sessionId)
      : "";
    if (needsEmailVerification) {
      if (!data.sessionId || !data.verificationToken ||
          !validateEmailVerification(data.verificationToken, email, phone, sessionHash)) {
        throw new Error("Verify your email to claim the optional first-order discount, or continue without the discount.");
      }
    }
    // Apply abuse controls before any order/payment rows are created.
    await enforceMpesaCheckoutAbuseControls(phone);
    const [{ supabaseAdmin }, { createDarajaPassword, getDarajaAccessToken, getDarajaConfig, postDarajaJson }, { createDocumentUrl }] = await Promise.all([
      import("@/integrations/supabase/client.server"),
      import("./mpesa.server"),
      import("./documents/order-pdf.server"),
    ]);
    await assertNoRecentActiveStkPrompt(supabaseAdmin, phone);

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
      throw new Error("We couldn't start the M-PESA payment. Please try again.");
    }

    const printItems = data.items.filter((item) => !!item.printOrder);
    const productItems = data.items.filter((item) => !item.printOrder);
    const ids = [...new Set(productItems.map((item) => item.id))];
    let products: Array<{ id: string; name: string; category: string | null; price: number | null; in_stock: boolean; active: boolean; compatible_models: unknown; available_colours: unknown; model_colours: unknown }> = [];
    if (ids.length) {
      const { data: verifiedProducts, error: productsError } = await supabaseAdmin.from("products").select("id,name,category,price,in_stock,active,compatible_models,available_colours,model_colours").in("id", ids);
      if (productsError) throw new Error("We couldn't verify the cart. Please try again.");
      if (!verifiedProducts || verifiedProducts.length !== ids.length || verifiedProducts.some((product) => !product.active || !product.in_stock || product.price == null || Number(product.price) <= 0)) throw new Error("One or more products are unavailable or need a confirmed price. Please refresh your cart.");
      products = verifiedProducts;
    }
    const byId = new Map(products.map((product) => [product.id, product]));
    const verifyCartPrintAttachments = async (printOrder: z.infer<typeof printOrderSchema>) => {
      const attachments = printOrder.attachments ?? [];
      if (!attachments.length) {
        if (printOrder.uploadFolder || printOrder.uploadToken) throw new Error("The print file upload details are incomplete. Please re-upload your files.");
        return [];
      }
      const folder = printOrder.uploadFolder;
      const uploadToken = printOrder.uploadToken;
      const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
      if (!folder || !uploadToken || !secret) throw new Error("The print file upload session is missing or expired. Please return to the service page and upload your files again.");
      const [payload, signature] = uploadToken.split(".");
      if (!payload || !signature) throw new Error("The print file upload session is invalid. Please upload your files again.");
      const expected = createHmac("sha256", secret).update("print-upload:").update(payload).digest();
      const supplied = Buffer.from(signature, "base64url");
      if (supplied.length !== expected.length || !timingSafeEqual(expected, supplied)) throw new Error("The print file upload session is invalid. Please upload your files again.");
      let claims: { folder?: unknown; exp?: unknown };
      try {
        claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { folder?: unknown; exp?: unknown };
      } catch {
        throw new Error("The print file upload session is invalid. Please upload your files again.");
      }
      const now = Date.now();
      if (claims.folder !== folder || typeof claims.exp !== "number" || !Number.isSafeInteger(claims.exp) || claims.exp <= now || claims.exp > now + 8 * 24 * 60 * 60 * 1000) {
        throw new Error("The print file upload session has expired. Please return to the service page and upload your files again.");
      }
      const folderPath = `incoming/${folder}`;
      const seen = new Set<string>();
      for (const file of attachments) {
        if (!file.path.startsWith(folderPath + "/") || file.path.split("/").length !== 3 || seen.has(file.path)) {
          throw new Error("One or more print attachments are invalid. Please upload your files again.");
        }
        seen.add(file.path);
      }
      const { data: stored, error: storageError } = await supabaseAdmin.storage.from("print-order-files").list(folderPath, { limit: 20 });
      if (storageError) throw new Error("We couldn't verify your print files. Please try again.");
      const byName = new Map((stored ?? []).map((entry) => [entry.name, entry]));
      const freshAfter = now - 8 * 24 * 60 * 60 * 1000;
      if (attachments.some((file) => {
        const entry = byName.get(file.path.split("/").pop()!);
        const metadata = entry?.metadata as { size?: number } | undefined;
        const createdAt = entry?.created_at ? Date.parse(entry.created_at) : NaN;
        return !entry || !(createdAt >= freshAfter) || metadata?.size !== file.size;
      })) throw new Error("One or more uploaded print files could not be verified. Please upload them again.");
      return attachments.map(({ path, name, size, type }) => ({ path, name, size, type }));
    };
    const verifiedPrintAttachments = new Map<string, { path: string; name: string; size: number; type: string }[]>();
    for (const item of printItems) {
      if (item.printOrder) verifiedPrintAttachments.set(item.id, await verifyCartPrintAttachments(item.printOrder));
    }
    const snapshot = data.items.map((item) => {
      if (item.printOrder) {
        const attachments = verifiedPrintAttachments.get(item.id) ?? [];
        if (item.printOrder.bulkJob) {
          if (!attachments.length && item.printOrder.state.artwork !== "design") {
            throw new Error("Please attach your print artwork or choose design assistance before M-PESA checkout.");
          }
          const serviceKey = item.printOrder.serviceKey;
          if (serviceKey !== "Bulk Printing" && serviceKey !== "Bulk Photocopying") throw new Error("Bulk calculator pricing is only valid for bulk printing and photocopying.");
          const bulk = item.printOrder.bulkJob;
          const estimate = bulkEstimate(bulk as BulkJob, bulk.sides === "single" ? 1 : 2, serviceKey);
          if (!estimate || !estimate.bindingAllowed || !Number.isSafeInteger(estimate.total) || estimate.total <= 0) throw new Error("This bulk job needs more pages or a different binding before online payment. Please review the calculator or use WhatsApp for a quote.");
          if (item.clientQuoteKes == null || Math.round(item.clientQuoteKes) !== estimate.total) throw new Error("The bulk printing price has changed. Please refresh the calculator and review the updated total before paying.");
          return { service_key: serviceKey, name: serviceKey, unit_price_kes: estimate.total, quantity: item.qty, print_details: { ...bulk, sides: bulk.sides, ...(item.printOrder.state.artwork ? { artwork: item.printOrder.state.artwork } : {}), ...(attachments.length ? { attachments } : {}) }, price_lines: [{ label: "Printing", amount: estimate.printing }, { label: "Binding", amount: estimate.binding }] };
        }
        const detail = SERVICE_DETAILS[item.printOrder.serviceKey];
        if (!detail || !detail.printJob) throw new Error("This printing service is not available for online checkout.");
        const printState = item.printOrder.state as OrderState;
        if (!attachments.length && printState.artwork !== "design") {
          throw new Error("Please attach your print artwork or choose design assistance before M-PESA checkout.");
        }
        const invalidSelection = detail.options.some((group) => {
          const selected = printState.selected?.[group.label];
          return !selected || !group.choices.some((choice) => choice.label === selected);
        });
        if (invalidSelection) throw new Error(item.printOrder.serviceKey + " has an incomplete or invalid option selection. Please refresh the service and try again.");
        if (detail.documents && (!printState.documents?.length || printState.documents.some((document) => !Number.isInteger(document.pages) || document.pages < 1 || !Number.isInteger(document.copies) || document.copies < 1))) throw new Error("Enter valid page and copy counts for every printing document.");
        const quote = quoteOrder(detail, printState);
        if (quote.pending.length || quote.lines.some((line) => line.amount === undefined || !Number.isFinite(line.amount)) || !Number.isSafeInteger(Math.round(quote.total)) || quote.total <= 0) throw new Error(item.printOrder.serviceKey + " needs price or specification confirmation before M-PESA payment. Please use WhatsApp to confirm the quote.");
        if (item.clientQuoteKes == null || Math.round(item.clientQuoteKes) !== Math.round(quote.total)) throw new Error("The price for " + item.printOrder.serviceKey + " has changed. Please refresh the service and review the updated total before paying.");
        return { service_key: item.printOrder.serviceKey, name: item.printOrder.serviceKey, unit_price_kes: Math.round(quote.total), quantity: item.qty, print_details: { ...printState, ...(attachments.length ? { attachments } : {}) }, price_lines: quote.lines };
      }
      const product = byId.get(item.id);
      if (!product) throw new Error("A cart item could not be verified.");
      const compatibleModels = Array.isArray(product.compatible_models) ? product.compatible_models : [];
      const availableColours = getAvailableProductColours(product.available_colours, product.model_colours, item.phoneModel);
      const requiresModel = /case|cover|screen protector|screen glass|tempered glass|screen guard/i.test(`${product.name} ${product.category}`);
      if ((compatibleModels.length > 0 || requiresModel) && !item.phoneModel) throw new Error(`Select a phone model for ${product.name}.`);
      if (compatibleModels.length > 0 && !compatibleModels.includes(item.phoneModel)) throw new Error(`The selected phone model is not available for ${product.name}. Please refresh the shop and try again.`);
      if (availableColours.length > 0 && !item.colour) throw new Error(`Select a colour for ${product.name}.`);
      if (availableColours.length > 0 && !availableColours.includes(item.colour)) throw new Error(`The selected colour is not available for ${product.name}. Please refresh the shop and try again.`);
      return { product_id: product.id, name: product.name, unit_price_kes: Number(product.price), quantity: item.qty, ...(item.phoneModel ? { phone_model: item.phoneModel } : {}), ...(item.colour ? { colour: item.colour } : {}) };
    });
    const subtotal = snapshot.reduce((sum, item) => sum + Math.round(item.unit_price_kes * 100) / 100 * item.quantity, 0);
    const eligibleRetailPrintingSubtotal = snapshot.reduce((sum, item) =>
      "service_key" in item && item.service_key && ONLINE_PRINT_ELIGIBLE_SERVICES.has(item.service_key)
        ? sum + Math.round(item.unit_price_kes * 100) / 100 * item.quantity
        : sum, 0);
    let onlinePrintingDiscountKes = 0;
    if (!Number.isSafeInteger(Math.round(subtotal)) || subtotal < 1 || subtotal > 250000) {
      throw new Error("The order total is outside the supported M-PESA payment range.");
    }

    let deliveryFeeKes = 0;
    let deliveryFeeWaived = false;
    let distanceKm: number | null = null;
    let normalizedAddress: string | null = null;
    if (data.fulfilmentMethod === "delivery") {
      const selectedArea = getDeliveryArea(data.deliveryZone);
      if (!data.deliveryZone || !selectedArea) throw new Error("Select a valid delivery estate or area.");
      const deliveryRate = calculateDeliveryFee(data.deliveryZone);
      if (!selectedArea || !deliveryRate) throw new Error("Select a valid delivery estate or area.");
      distanceKm = deliveryRate.distanceKm;
      if (data.deliveryMethod === "matatu_parcel") {
        if (data.deliveryZone === "outside-nairobi" || deliveryRate.distanceKm === null || deliveryRate.distanceKm <= 10) throw new Error("Matatu Stage Parcel is available only for outer Nairobi and satellite-town destinations more than 10 km from Ngara. Choose Direct Doorstep Rider for closer areas.");
        const destination = data.parcelDestination.trim();
        const service = data.parcelService.trim();
        if (destination.length < 2 || service.length < 2) throw new Error("Enter the destination town or stage and preferred SACCO / matatu service.");
        normalizedAddress = `Matatu Stage Parcel — ${destination} — ${service}`;
        deliveryFeeKes = MATATU_PARCEL_DELIVERY_FEE_KES;
        deliveryFeeWaived = false;
      } else if (data.deliveryZone === "outside-nairobi") {
        const town = data.deliveryTown.trim();
        const courier = data.deliveryCourier.trim();
        if (town.length < 2 || courier.length < 2) throw new Error("Enter your destination town and preferred courier or parcel office.");
        normalizedAddress = `${town} — pickup at ${courier}`;
        deliveryFeeKes = deliveryRate.feeKes;
      } else {
        normalizedAddress = data.deliveryAddress.trim();
        if (normalizedAddress.length < 5) throw new Error("Enter a complete delivery address.");
        // Free delivery is available only for doorstep rider delivery within 10 km.
        deliveryFeeWaived = qualifiesForFreeNairobiDelivery(data.deliveryZone, subtotal);
        deliveryFeeKes = deliveryFeeWaived ? 0 : deliveryRate.feeKes;
      }
    }
    // Recheck each opted-in offer against paid history on the server.
    // Mixed carts can claim both, each discount applying only to its own items.
    const hasPrintingOrder = printItems.length > 0;
    const returningCustomer = data.requestShopFirstOrderDiscount ? await hasPreviousPaidOrder(supabaseAdmin, email, phone) : true;
    const returningPrintCustomer = data.requestPrintFirstOrderDiscount ? await hasPreviousPaidPrintOrder(supabaseAdmin, email, phone) : true;
    const eligibleShopSubtotal = snapshot.reduce((sum, item) => "service_key" in item ? sum : sum + Math.round(item.unit_price_kes * 100) / 100 * item.quantity, 0);
    let discountKes = data.requestShopFirstOrderDiscount && !returningCustomer ? Math.round(Math.round(eligibleShopSubtotal) * ONLINE_DISCOUNT_RATE) : 0;
    onlinePrintingDiscountKes = data.requestPrintFirstOrderDiscount && hasPrintingOrder && !returningPrintCustomer ? Math.min(ONLINE_PRINT_DISCOUNT_CAP_KES, Math.round(eligibleRetailPrintingSubtotal * ONLINE_PRINT_DISCOUNT_RATE)) : 0;
    let amountKes = Math.round(subtotal) - discountKes - onlinePrintingDiscountKes + deliveryFeeKes;
    if (!Number.isSafeInteger(amountKes) || amountKes < 1 || amountKes > 250000) {
      throw new Error("The order total is outside the supported M-PESA payment range.");
    }

    if (needsEmailVerification) {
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
    if (data.etimsRequested && (!data.companyName || !data.kraPin)) throw new Error("Company name and a valid KRA PIN are required for an eTIMS invoice request.");
    const orderPayload = {
      customer_name: data.customerName,
      etims_requested: data.etimsRequested,
      company_name: data.etimsRequested ? data.companyName : null,
      kra_pin: data.etimsRequested ? data.kraPin : null,
      customer_email: email,
      age_guardian_confirmed_at: new Date().toISOString(),
      customer_phone: phone,
      items: snapshot,
      amount_kes: amountKes,
      discount_kes: discountKes,
      welcome_discount_kes: discountKes,
      online_printing_discount_kes: onlinePrintingDiscountKes,
      status: "pending_payment",
      fulfilment_method: data.fulfilmentMethod,
      delivery_zone: data.fulfilmentMethod === "delivery" ? data.deliveryZone : null,
      delivery_method: data.fulfilmentMethod === "delivery" ? data.deliveryMethod : null,
      parcel_destination: data.fulfilmentMethod === "delivery" && data.deliveryMethod === "matatu_parcel" ? data.parcelDestination.trim() : null,
      parcel_service: data.fulfilmentMethod === "delivery" && data.deliveryMethod === "matatu_parcel" ? data.parcelService.trim() : null,
      delivery_address: normalizedAddress,
      delivery_distance_km: distanceKm,
      delivery_fee_kes: deliveryFeeKes,
      delivery_fee_waived: deliveryFeeWaived,
    };
    let { data: order, error: orderError } = await supabaseAdmin.from("orders").insert(orderPayload as any).select("id").single();
    // Pending-order unique indexes serialize first-print and first-shop discount claims
    // by email and phone. If another checkout won the race, retry at regular price.
    if (orderError?.code === "23505" && (discountKes > 0 || onlinePrintingDiscountKes > 0)) {
      console.info("[CHECKOUT] Concurrent first-order discount claim detected; continuing at regular price.");
      discountKes = 0;
      onlinePrintingDiscountKes = 0;
      amountKes = Math.round(subtotal) + deliveryFeeKes;
      order = null;
      ({ data: order, error: orderError } = await supabaseAdmin.from("orders")
        .insert({ ...orderPayload, amount_kes: amountKes, discount_kes: 0, welcome_discount_kes: 0, online_printing_discount_kes: 0 } as any).select("id").single());
    }
    if (orderError || !order) {
      console.error("[M-PESA] Order insert failed", {
        code: orderError?.code ?? null,
        message: orderError?.message ?? "No order row returned",
        details: orderError?.details ?? null,
        hint: orderError?.hint ?? null,
      });
      if (orderError?.code === "42703") {
        throw new Error("Checkout is missing a database update. Please try again shortly or contact the shop.");
      }
      if (orderError?.code === "23514" || orderError?.code === "23502") {
        throw new Error("The order details could not be saved because the checkout database needs attention. Please contact the shop.");
      }
      throw new Error("We couldn't save your order details. Please try again or contact the shop if this continues.");
    }

    let loyaltyPointsRedeemed = 0;
    if (data.pointsToRedeem > 0) {
      try {
        const { data: redeemed, error: redemptionError } = await (supabaseAdmin as any).rpc("redeem_shop_loyalty_points", {
          p_order_id: order.id,
          p_customer_email: email,
          p_customer_phone: phone,
          p_requested_points: data.pointsToRedeem,
          p_max_discount_kes: Math.max(0, Math.round(subtotal) - discountKes - onlinePrintingDiscountKes - 1),
        });
        if (redemptionError) throw redemptionError;
        loyaltyPointsRedeemed = Math.max(0, Number(redeemed ?? 0));
        amountKes -= Math.floor(loyaltyPointsRedeemed / 10);
      } catch (error) {
        await supabaseAdmin.from("orders").delete().eq("id", order.id).eq("status", "pending_payment");
        console.error("[LOYALTY] Checkout redemption failed", { code: (error as any)?.code ?? "unknown" });
        throw new Error("We couldn't apply your loyalty points. Please refresh and try checkout again.");
      }
    }

    // Issue a high-entropy, order-specific capability for this browser checkout.
    // Only its SHA-256 hash is persisted; the raw token is returned once to the client.
    const retryToken = randomBytes(32).toString("base64url");
    const retryTokenHash = createHash("sha256").update(retryToken).digest("hex");
    const { error: retryTokenError } = await (supabaseAdmin as any).from("orders")
      .update({ payment_retry_token_hash: retryTokenHash }).eq("id", order.id).eq("status", "pending_payment");
    if (retryTokenError) {
      await supabaseAdmin.from("orders").update({ status: "payment_failed" }).eq("id", order.id).eq("status", "pending_payment");
      throw new Error("We couldn't secure this checkout session. Please start checkout again.");
    }

    const { data: payment, error: paymentError } = await supabaseAdmin.from("mpesa_payments").insert({
      order_id: order.id, phone_number: phone, amount_kes: amountKes, status: "initiated",
    }).select("id").single();
    if (paymentError || !payment) {
      await supabaseAdmin.from("orders").update({ status: "payment_failed" }).eq("id", order.id).eq("status", "pending_payment");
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
            trackingUrl: createShopTrackingUrl(order.id),
            discountKes,
            loyaltyPointsRedeemed,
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
      return { orderId: order.id, checkoutRequestId: result.CheckoutRequestID, retryToken, amountKes, deliveryFeeKes, deliveryFeeWaived, discountKes, onlinePrintingDiscountKes, loyaltyPointsRedeemed, distanceKm };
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
        throw new Error("We couldn't start the M-PESA payment. Please try again.");
      }
      throw new Error("The M-PESA request was sent, but status tracking is unavailable. Do not pay again; contact us on WhatsApp for help.");
    }
  });


export const retryMpesaOrderPayment = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({
    orderId: z.string().uuid(),
    retryToken: z.string().min(40).max(200),
  }).parse(input))
  .handler(async ({ data }) => {
    const [{ supabaseAdmin }, { createDarajaPassword, getDarajaAccessToken, getDarajaConfig, postDarajaJson }] = await Promise.all([
      import("@/integrations/supabase/client.server"),
      import("./mpesa.server"),
    ]);
    const { data: order, error: orderError } = await (supabaseAdmin as any).from("orders")
      .select("id,customer_phone,amount_kes,status,discount_kes,loyalty_discount_kes,payment_retry_token_hash,payment_retry_count,payment_retry_last_at")
      .eq("id", data.orderId).maybeSingle();
    if (orderError || !order || order.status !== "payment_failed" ||
        typeof order.customer_phone !== "string" || !order.customer_phone ||
        typeof order.payment_retry_token_hash !== "string") {
      throw new Error("This payment can no longer be retried from this checkout. Please start a new checkout or contact the shop.");
    }

    const suppliedHash = createHash("sha256").update(data.retryToken).digest();
    const storedHash = Buffer.from(order.payment_retry_token_hash, "hex");
    if (storedHash.length !== suppliedHash.length || !timingSafeEqual(storedHash, suppliedHash)) {
      throw new Error("This checkout session has expired or is not valid. Please start a new checkout.");
    }

    const phone = normalizeKenyanPhone(order.customer_phone);
    const retryCount = Number(order.payment_retry_count ?? 0);
    if (!Number.isInteger(retryCount) || retryCount >= 3) {
      throw new Error("This order has reached its M-PESA retry limit. Please start a fresh checkout or contact the shop.");
    }
    const now = new Date();
    const lastRetryAt = order.payment_retry_last_at ? new Date(order.payment_retry_last_at).getTime() : 0;
    const elapsedMs = now.getTime() - lastRetryAt;
    if (lastRetryAt && elapsedMs < 60_000) {
      const waitSeconds = Math.ceil((60_000 - elapsedMs) / 1000);
      throw new Error(`Please wait ${waitSeconds} seconds before requesting another M-PESA prompt.`);
    }

    await enforceMpesaCheckoutAbuseControls(phone);
    await assertNoRecentActiveStkPrompt(supabaseAdmin, phone);
    const { data: payments, error: paymentsError } = await supabaseAdmin.from("mpesa_payments")
      .select("status").eq("order_id", order.id);
    if (paymentsError || !payments?.length || payments.some((payment) => ["initiated", "pending", "success"].includes(payment.status))) {
      throw new Error("A payment request is still active or already confirmed. Check its status before retrying.");
    }

    const { data: loyaltyRefunds, error: loyaltyRefundError } = await supabaseAdmin.from("loyalty_points_ledger")
      .select("id").eq("order_id", order.id).eq("reason", "checkout_redeem_refund").limit(1);
    if (loyaltyRefundError) throw new Error("Could not verify the Ngara Rewards refund before retrying.");
    const refundedLoyaltyDiscountKes = loyaltyRefunds?.length
      ? Math.max(0, Number(order.loyalty_discount_kes ?? 0))
      : 0;

    // Atomically claim this retry. The count and timestamp predicates stop concurrent
    // requests from bypassing the cooldown or the three-retry ceiling.
    const retryAt = now.toISOString();
    let claimQuery = (supabaseAdmin as any).from("orders")
      .update({
        status: "pending_payment",
        payment_retry_count: retryCount + 1,
        payment_retry_last_at: retryAt,
      })
      .eq("id", order.id).eq("status", "payment_failed")
      .eq("payment_retry_count", retryCount);
    claimQuery = lastRetryAt
      ? claimQuery.lte("payment_retry_last_at", new Date(now.getTime() - 60_000).toISOString())
      : claimQuery.is("payment_retry_last_at", null);
    const { data: claimed, error: claimError } = await claimQuery.select("id").maybeSingle();
    if (claimError || !claimed) throw new Error("This order is already being retried, or its retry cooldown is active. Please wait and try again.");

    let retryAmountKes = Number(order.amount_kes);
    if (refundedLoyaltyDiscountKes > 0) {
      const { data: repricedOrder, error: repriceError } = await supabaseAdmin.from("orders")
        .update({
          amount_kes: retryAmountKes + refundedLoyaltyDiscountKes,
          discount_kes: Math.max(0, Number(order.discount_kes ?? 0) - refundedLoyaltyDiscountKes),
          loyalty_discount_kes: 0,
        })
        .eq("id", order.id).eq("status", "pending_payment")
        .select("amount_kes").maybeSingle();
      if (repriceError || !repricedOrder) {
        await supabaseAdmin.from("orders").update({ status: "payment_failed" }).eq("id", order.id).eq("status", "pending_payment");
        throw new Error("We couldn't safely restore the refunded Ngara Rewards discount. Please contact the shop before retrying.");
      }
      retryAmountKes = Number(repricedOrder.amount_kes);
    }

    const { data: payment, error: paymentError } = await supabaseAdmin.from("mpesa_payments").insert({
      order_id: order.id, phone_number: phone, amount_kes: retryAmountKes, status: "initiated",
    }).select("id").single();
    if (paymentError || !payment) {
      await supabaseAdmin.from("orders").update({ status: "payment_failed" }).eq("id", order.id).eq("status", "pending_payment");
      throw new Error("We couldn't prepare a new M-PESA prompt. Please try again.");
    }

    let accepted = false;
    try {
      const config = getDarajaConfig();
      const token = await getDarajaAccessToken(config);
      const { timestamp, password } = createDarajaPassword(config);
      const { response, result } = await postDarajaJson<{
        MerchantRequestID?: string; CheckoutRequestID?: string; ResponseCode?: string;
        ResponseDescription?: string; errorCode?: string; errorMessage?: string;
      }>(config, token, "/mpesa/stkpush/v1/processrequest", {
        BusinessShortCode: config.shortcode, Password: password, Timestamp: timestamp,
        TransactionType: config.transactionType, Amount: Math.round(retryAmountKes),
        PartyA: phone, PartyB: config.partyB, PhoneNumber: phone,
        CallBackURL: config.callbackUrl, AccountReference: `NTH-${order.id.slice(0, 8)}`,
        TransactionDesc: "Ngara Tech Hub shop order",
      }, "M-PESA STK retry");
      if (!response.ok || result.ResponseCode !== "0" || !result.CheckoutRequestID) {
        throw new Error(result.errorMessage ?? result.ResponseDescription ?? "Safaricom did not accept the new prompt.");
      }
      accepted = true;
      const { error: trackingError } = await supabaseAdmin.from("mpesa_payments").update({
        merchant_request_id: result.MerchantRequestID ?? null,
        checkout_request_id: result.CheckoutRequestID,
        status: "pending", updated_at: new Date().toISOString(),
      }).eq("id", payment.id);
      if (trackingError) throw new Error("The new M-PESA prompt could not be tracked.");
      return { orderId: order.id, checkoutRequestId: result.CheckoutRequestID, amountKes: retryAmountKes };
    } catch (error) {
      if (!accepted) {
        await supabaseAdmin.from("mpesa_payments").update({
          status: "failed", result_description: "The retry STK request was not accepted.",
          updated_at: new Date().toISOString(),
        }).eq("id", payment.id);
        await supabaseAdmin.from("orders").update({ status: "payment_failed" }).eq("id", order.id).eq("status", "pending_payment");
      }
      const detail = error instanceof Error ? error.message : "Unknown provider error";
      if (/already in process|Unable to lock subscriber/i.test(detail)) {
        throw new Error("Your SIM is busy with another M-PESA prompt. Unlock your phone, finish or dismiss the earlier prompt, then try again.");
      }
      throw new Error("We couldn't send a fresh M-PESA prompt. Please try again.");
    }
  });

export const getMpesaOrderStatus = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({
    orderId: z.string().uuid(),
    checkoutRequestId: z.string().min(1).max(150),
    retryToken: z.string().min(40).max(200),
  }).parse(input))
  .handler(async ({ data }) => {
    const [{ supabaseAdmin }, { queryDarajaStkPayment }, { confirmVerifiedMpesaPayment, sendConfirmedPaymentReceipt }] = await Promise.all([
      import("@/integrations/supabase/client.server"),
      import("./mpesa.server"),
      import("@/lib/payment-confirmation.server"),
    ]);

    // The order ID and Safaricom CheckoutRequestID are identifiers, not secrets.
    // Require the high-entropy checkout capability issued to the initiating browser
    // before reading payment/order data or querying Safaricom.
    const { data: order, error: orderError } = await (supabaseAdmin as any).from("orders")
      .select("id,status,amount_kes,payment_retry_token_hash")
      .eq("id", data.orderId).maybeSingle();
    if (orderError || !order || typeof order.payment_retry_token_hash !== "string") {
      throw new Error("Payment request not found.");
    }
    const suppliedHash = createHash("sha256").update(data.retryToken).digest();
    let storedHash: Buffer;
    try { storedHash = Buffer.from(order.payment_retry_token_hash, "hex"); } catch { throw new Error("Payment request not found."); }
    if (storedHash.length !== suppliedHash.length || !timingSafeEqual(storedHash, suppliedHash)) {
      throw new Error("Payment request not found.");
    }

    const { data: payment, error: paymentError } = await supabaseAdmin
      .from("mpesa_payments")
      .select("id,order_id,status,amount_kes,mpesa_receipt_number,transaction_date,result_code,result_description")
      .eq("order_id", data.orderId)
      .eq("checkout_request_id", data.checkoutRequestId)
      .maybeSingle();
    if (paymentError || !payment) throw new Error("Payment request not found.");

    // Recover safely if the payment row was marked successful but the order update
    // did not complete (for example, if the callback was interrupted between writes).
    // A successful payment row is only written after Daraja verification.
    if (payment.status === "success") {
      if (order.status === "pending_payment") {
        // Recover safely if the payment row was marked successful but the order update
        // did not complete. The shared handler also handles walk-in split allocations.
        const { data: confirmed, error: reconcileError } = await confirmVerifiedMpesaPayment(supabaseAdmin, {
          p_order_id: data.orderId,
          p_payment_id: payment.id,
          p_receipt: payment.mpesa_receipt_number,
          p_transaction_date: payment.transaction_date,
          p_result_code: 0,
          p_result_description: "Previously verified M-PESA payment reconciled during status check",
        });
        if (reconcileError || confirmed !== true) {
          console.error("[M-PESA] Could not reconcile an already-confirmed payment", {
            orderId: data.orderId,
            message: reconcileError?.message ?? "Confirmation handler did not complete",
          });
          throw new Error("Payment is confirmed, but the order update needs attention.");
        }
        try {
          await sendConfirmedPaymentReceipt(supabaseAdmin, payment);
        } catch (receiptError) {
          console.warn("[M-PESA] Payment confirmed; receipt email will be retried on the next status check", receiptError instanceof Error ? receiptError.message : "Unknown error");
        }
      } else if (["paid", "processing", "ready_for_collection", "ready_for_dispatch", "shipped", "delivered", "completed"].includes(order.status)) {
        // A receipt send may have failed after the order was paid. Retry it with
        // the same provider idempotency key without reopening or changing the order.
        try {
          await sendConfirmedPaymentReceipt(supabaseAdmin, payment);
        } catch (receiptError) {
          console.warn("[M-PESA] Payment receipt retry failed", receiptError instanceof Error ? receiptError.message : "Unknown error");
        }
      }
    }

    // Only query Safaricom while the matching local payment is still pending.
    // A provider-confirmed success for this exact CheckoutRequestID safely repairs a missed callback.
    if (order.status === "pending_payment" && ["initiated", "pending"].includes(payment.status)) {
      try {
        const result = await queryDarajaStkPayment(data.checkoutRequestId);
        const matchesRequest = result.CheckoutRequestID === data.checkoutRequestId;
        const resultCode = Number(result.ResultCode);
        if (result.ResponseCode === "0" && matchesRequest && Number.isFinite(resultCode) && resultCode === 0) {
          const { data: confirmed, error: confirmationError } = await confirmVerifiedMpesaPayment(supabaseAdmin, {
            p_order_id: data.orderId,
            p_payment_id: payment.id,
            p_receipt: payment.mpesa_receipt_number,
            p_transaction_date: payment.transaction_date,
            p_result_code: 0,
            p_result_description: result.ResultDesc ?? "Safaricom STK Query confirmed payment",
          });
          if (confirmationError || confirmed !== true) {
            throw new Error("Could not complete the Safaricom-confirmed order.");
          }
          try {
            await sendConfirmedPaymentReceipt(supabaseAdmin, payment);
          } catch (receiptError) {
            console.warn("[M-PESA] Payment confirmed; receipt email will be retried on the next status check", receiptError instanceof Error ? receiptError.message : "Unknown error");
          }
        } else if (result.ResponseCode === "0" && matchesRequest && Number.isFinite(resultCode) && [1032, 1037, 2001].includes(resultCode)) {
          const failureReason = resultCode === 1032
            ? "Cancelled by customer. The M-PESA request was cancelled on the phone."
            : "The M-PESA prompt timed out before your PIN was entered. Make sure your phone screen is unlocked, then send a fresh prompt.";
          const { data: failedPayment, error: failureError } = await supabaseAdmin.from("mpesa_payments")
            .update({ status: "failed", result_code: resultCode, result_description: failureReason, updated_at: new Date().toISOString() })
            .eq("id", payment.id).in("status", ["initiated", "pending"])
            .select("id").maybeSingle();
          if (failureError) throw new Error("Could not save the terminal M-PESA payment result.");
          if (failedPayment) {
            const { error: orderUpdateError } = await supabaseAdmin.from("orders").update({ status: "payment_failed" })
              .eq("id", data.orderId).eq("status", "pending_payment");
            if (orderUpdateError) throw new Error("Could not update the order after the M-PESA payment ended.");
          }
        }
      } catch (error) {
        // A query timeout or a still-processing response must never be treated as a failed payment.
        console.warn("[M-PESA] STK status query did not confirm payment", error instanceof Error ? error.message : "Unknown error");
      }
    }

    const { data: latestOrder, error: latestOrderError } = await supabaseAdmin
      .from("orders").select("status,amount_kes").eq("id", data.orderId).maybeSingle();
    if (latestOrderError || !latestOrder) throw new Error("Order not found.");
    const { data: latestPayment } = await supabaseAdmin.from("mpesa_payments")
      .select("status,result_code,result_description").eq("id", payment.id).maybeSingle();
    const terminalCancelled = latestPayment?.status === "failed" && Number(latestPayment.result_code) === 1032;
    return {
      status: terminalCancelled ? "cancelled" : latestOrder.status,
      amountKes: latestOrder.amount_kes,
      resultCode: latestPayment?.result_code ?? null,
      resultDescription: latestPayment?.result_description ?? null,
    };
  });