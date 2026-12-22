import { createHmac, timingSafeEqual } from "node:crypto";

const TRACKING_ORIGIN = "https://www.ngaratech.co.ke";
// A bounded stable expiry keeps the token reproducible for later status emails without storing it in plaintext.
const TRACKING_EXPIRY = Date.UTC(2036, 0, 1);

function trackingSecret() {
  const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!secret) throw new Error("Secure order tracking is not configured.");
  return secret;
}

export function createOrderTrackingToken(orderId: string, kind: "shop" | "print") {
  const payload = Buffer.from(JSON.stringify({
    orderId,
    kind,
    exp: TRACKING_EXPIRY,
  })).toString("base64url");
  const signature = createHmac("sha256", trackingSecret())
    .update("ngara-order-tracking:")
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyOrderTrackingToken(token: string, expectedKind: "shop" | "print") {
  const parts = token.split(".");
  if (parts.length !== 2 || token.length > 1024) return null;
  const [payload, signature] = parts;
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", trackingSecret())
    .update("ngara-order-tracking:")
    .update(payload)
    .digest();
  const supplied = Buffer.from(signature, "base64url");
  if (supplied.length !== expected.length || !timingSafeEqual(expected, supplied)) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      orderId?: unknown; kind?: unknown; exp?: unknown;
    };
    if (typeof claims.orderId !== "string" || !/^[0-9a-f-]{36}$/i.test(claims.orderId) ||
      claims.kind !== expectedKind || typeof claims.exp !== "number" ||
      !Number.isSafeInteger(claims.exp) || claims.exp <= Date.now()) return null;
    return claims.orderId;
  } catch {
    return null;
  }
}

export function createShopTrackingUrl(orderId: string) {
  return `${TRACKING_ORIGIN}/track/${createOrderTrackingToken(orderId, "shop")}`;
}

export function createPrintTrackingUrl(orderId: string) {
  return `${TRACKING_ORIGIN}/print/track/${createOrderTrackingToken(orderId, "print")}`;
}
