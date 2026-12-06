import { assertSandboxEnvironment } from "./mpesa";

const SANDBOX_HOST = "https://sandbox.safaricom.co.ke";

type DarajaSandboxConfig = {
  consumerKey: string;
  consumerSecret: string;
  shortcode: string;
  passkey: string;
  callbackUrl: string;
};

export async function readDarajaJson<T>(response: Response, operation: string): Promise<T> {
  const raw = await response.text();
  try {
    const parsed = JSON.parse(raw) as T;
    if (!response.ok) {
      const details = parsed as Record<string, unknown>;
      console.error(`[M-PESA] ${operation} rejected by Safaricom`, {
        status: response.status,
        contentType: response.headers.get("content-type"),
        requestId: response.headers.get("x-request-id") || response.headers.get("x-correlation-id"),
        error: details.error || details.errorCode || details.errorMessage || details.error_description || details.message || null,
      });
    }
    return parsed;
  } catch {
    // Do not log request headers, credentials, tokens, or the complete provider response.
    const bodyPreview = raw
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 240);
    console.error(`[M-PESA] ${operation} returned a non-JSON response`, {
      status: response.status,
      contentType: response.headers.get("content-type"),
      server: response.headers.get("server"),
      requestId: response.headers.get("x-request-id") || response.headers.get("x-correlation-id"),
      bodyPreview,
      bodyLength: raw.length,
    });
    throw new Error(`${operation} returned an invalid response from Safaricom (HTTP ${response.status}). Please try again later.`);
  }
}

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Payment setup is incomplete: missing ${name}.`);
  return value;
}

export function getDarajaSandboxConfig(): DarajaSandboxConfig {
  assertSandboxEnvironment(process.env["MPESA_ENV"]);
  // Use the production site callback by default so sandbox STK requests always
  // point back to this shop even when MPESA_CALLBACK_URL is not configured.
  const callbackUrl = process.env["MPESA_CALLBACK_URL"] || "https://www.ngaratech.co.ke/api/public/mpesa/callback";
  const parsedCallback = new URL(callbackUrl);
  if (
    parsedCallback.protocol !== "https:" ||
    parsedCallback.hostname !== "www.ngaratech.co.ke" ||
    parsedCallback.pathname !== "/api/public/mpesa/callback" ||
    parsedCallback.search ||
    parsedCallback.hash
  ) {
    throw new Error("MPESA_CALLBACK_URL must be https://www.ngaratech.co.ke/api/public/mpesa/callback.");
  }
  return {
    consumerKey: requiredEnv("MPESA_CONSUMER_KEY"),
    consumerSecret: requiredEnv("MPESA_CONSUMER_SECRET"),
    shortcode: requiredEnv("MPESA_SHORTCODE"),
    passkey: requiredEnv("MPESA_PASSKEY"),
    callbackUrl,
  };
}

export function createDarajaPassword(config: Pick<DarajaSandboxConfig, "shortcode" | "passkey">, now = new Date()) {
  const timestamp = now.toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
  return { timestamp, password: btoa(`${config.shortcode}${config.passkey}${timestamp}`) };
}

export async function getDarajaAccessToken(config: Pick<DarajaSandboxConfig, "consumerKey" | "consumerSecret">) {
  const auth = btoa(`${config.consumerKey}:${config.consumerSecret}`);
  const response = await fetch(`${SANDBOX_HOST}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
    redirect: "manual",
  });
  const body = await readDarajaJson<{ access_token?: string; errorMessage?: string }>(response, "M-PESA authentication");
  if (!response.ok || !body.access_token) {
    throw new Error(body.errorMessage || "Could not authenticate with the M-PESA sandbox.");
  }
  return body.access_token;
}

/**
 * Ask Daraja for the current result of one specific STK checkout request.
 * The CheckoutRequestID is checked again by callers before changing an order.
 */
export async function queryDarajaStkPayment(checkoutRequestId: string) {
  const config = getDarajaSandboxConfig();
  const token = await getDarajaAccessToken(config);
  const { timestamp, password } = createDarajaPassword(config);
  const response = await fetch(`${SANDBOX_HOST}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: config.shortcode,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    }),
    redirect: "manual",
  });
  const result = await readDarajaJson<{
    ResponseCode?: string;
    ResultCode?: string | number;
    CheckoutRequestID?: string;
    ResponseDescription?: string;
    ResultDesc?: string;
    errorMessage?: string;
  }>(response, "M-PESA payment status query");
  if (!response.ok) {
    throw new Error(result.errorMessage || result.ResponseDescription || "Safaricom could not check this payment yet.");
  }
  return result;
}

/**
 * Confirm a successful callback with Daraja before any order is marked paid.
 * A failed query throws, causing Safaricom to retry the callback later.
 */
export async function verifySuccessfulStkPayment(checkoutRequestId: string) {
  const result = await queryDarajaStkPayment(checkoutRequestId);
  if (result.ResponseCode !== "0" || String(result.ResultCode) !== "0" || result.CheckoutRequestID !== checkoutRequestId) {
    throw new Error(result.errorMessage || result.ResultDesc || result.ResponseDescription || "Daraja did not verify the successful payment.");
  }
}

export const darajaSandboxHost = SANDBOX_HOST;
