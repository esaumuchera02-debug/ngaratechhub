import { getMpesaEnvironment, type MpesaEnvironment } from "./mpesa";

const HOSTS: Record<MpesaEnvironment, string> = {
  sandbox: "https://sandbox.safaricom.co.ke",
  production: "https://api.safaricom.co.ke",
};

type DarajaConfig = {
  environment: MpesaEnvironment;
  host: string;
  consumerKey: string;
  consumerSecret: string;
  shortcode: string;
  passkey: string;
  partyB: string;
  transactionType: "CustomerPayBillOnline" | "CustomerBuyGoodsOnline";
  callbackUrl: string;
};

const PENDING_QUERY_CODE = "500.001.1001";

export class DarajaPaymentPendingError extends Error {
  constructor() {
    super("Safaricom is still processing this M-PESA transaction.");
    this.name = "DarajaPaymentPendingError";
  }
}

/** An HTTP-level Daraja failure that keeps the status so callers can decide whether a retry is safe. */
export class DarajaHttpError extends Error {
  readonly status: number;
  readonly nonJson: boolean;
  constructor(message: string, status: number, nonJson: boolean) {
    super(message);
    this.name = "DarajaHttpError";
    this.status = status;
    this.nonJson = nonJson;
  }
}

const DARAJA_HEADERS = { "User-Agent": "NgaraTechHub/1.0", Accept: "application/json" } as const;
const RETRYABLE_TOKEN_STATUSES = new Set([403, 429, 502, 503, 504]);
const TOKEN_RETRY_DELAYS_MS = [400, 1200];
const NON_JSON_403_RETRY_DELAY_MS = 600;
const tokenCache = new Map<string, { token: string; expiresAt: number }>();

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function tokenCacheKey(config: Pick<DarajaConfig, "environment" | "consumerKey">) {
  return `${config.environment}:${config.consumerKey}`;
}

export function clearDarajaTokenCache(config: Pick<DarajaConfig, "environment" | "consumerKey">) {
  tokenCache.delete(tokenCacheKey(config));
}

export async function readDarajaJson<T>(response: Response, operation: string, attempt = 1): Promise<T> {
  const raw = await response.text();
  try {
    const parsed = JSON.parse(raw) as T;
    if (!response.ok) {
      const details = parsed as Record<string, unknown>;
      const errorCode = details["errorCode"] ?? details["error_code"] ?? null;
      const errorMessage = details["errorMessage"] ?? details["error_description"] ?? details["message"] ?? null;
      const requestId = details["requestId"] ?? details["requestID"] ?? details["RequestId"] ??
        response.headers.get("x-request-id") ?? response.headers.get("x-correlation-id");
      const logDetails = {
        environment: process.env["MPESA_ENV"] ?? "unset",
        status: response.status,
        contentType: response.headers.get("content-type"),
        requestId,
        errorCode,
        errorMessage,
      };
      if (String(errorCode) === PENDING_QUERY_CODE) {
        console.warn(`[M-PESA] ${operation} is still processing`, logDetails);
      } else {
        console.error(`[M-PESA] ${operation} rejected by Daraja`, logDetails);
      }
    }
    return parsed;
  } catch (error) {
    if (error instanceof SyntaxError) {
      // Never log request headers, credentials, tokens, passkeys or passwords.
      const bodyPreview = raw.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 240);
      console.error(`[M-PESA] ${operation} returned a non-JSON response`, {
        environment: process.env["MPESA_ENV"] ?? "unset",
        attempt,
        status: response.status,
        contentType: response.headers.get("content-type"),
        server: response.headers.get("server"),
        requestId: response.headers.get("x-request-id") || response.headers.get("x-correlation-id"),
        bodyPreview,
        bodyLength: raw.length,
      });
      throw new DarajaHttpError(
        `${operation} returned an invalid response from Daraja (HTTP ${response.status}). Please try again later.`,
        response.status,
        true,
      );
    }
    throw error;
  }
}

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Payment setup is incomplete: missing ${name}.`);
  return value;
}

export function getDarajaConfig(): DarajaConfig {
  const environment = getMpesaEnvironment(process.env["MPESA_ENV"]);
  // The callback destination is deliberately fixed; no other host/path is accepted.
  const callbackBaseUrl = process.env["MPESA_CALLBACK_URL"] || "https://www.ngaratech.co.ke/api/public/mpesa/callback";
  const parsedCallback = new URL(callbackBaseUrl);
  if (
    parsedCallback.protocol !== "https:" ||
    parsedCallback.hostname !== "www.ngaratech.co.ke" ||
    parsedCallback.pathname !== "/api/public/mpesa/callback" ||
    parsedCallback.search ||
    parsedCallback.hash
  ) {
    throw new Error("MPESA_CALLBACK_URL must be https://www.ngaratech.co.ke/api/public/mpesa/callback without a query string.");
  }
  const callbackSecret = requiredEnv("MPESA_CALLBACK_SECRET");
  if (Buffer.byteLength(callbackSecret, "utf8") < 32) {
    throw new Error("MPESA_CALLBACK_SECRET must contain at least 32 bytes of random data.");
  }
  parsedCallback.searchParams.set("token", callbackSecret);
  const callbackUrl = parsedCallback.toString();

  if (environment === "production") {
    const shortcode = requiredEnv("MPESA_LIVE_SHORTCODE");
    return {
      environment,
      host: HOSTS.production,
      consumerKey: requiredEnv("MPESA_LIVE_CONSUMER_KEY"),
      consumerSecret: requiredEnv("MPESA_LIVE_CONSUMER_SECRET"),
      shortcode,
      passkey: requiredEnv("MPESA_LIVE_PASSKEY"),
      partyB: requiredEnv("MPESA_LIVE_TILL_NUMBER"),
      transactionType: "CustomerBuyGoodsOnline",
      callbackUrl,
    };
  }

  const shortcode = requiredEnv("MPESA_SHORTCODE");
  return {
    environment,
    host: HOSTS.sandbox,
    consumerKey: requiredEnv("MPESA_CONSUMER_KEY"),
    consumerSecret: requiredEnv("MPESA_CONSUMER_SECRET"),
    shortcode,
    passkey: requiredEnv("MPESA_PASSKEY"),
    partyB: shortcode,
    transactionType: "CustomerPayBillOnline",
    callbackUrl,
  };
}

export function createDarajaPassword(config: Pick<DarajaConfig, "shortcode" | "passkey">, now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const timestamp = `${values["year"]}${values["month"]}${values["day"]}${values["hour"]}${values["minute"]}${values["second"]}`;
  return { timestamp, password: btoa(`${config.shortcode}${config.passkey}${timestamp}`) };
}

export async function getDarajaAccessToken(config: Pick<DarajaConfig, "environment" | "host" | "consumerKey" | "consumerSecret">) {
  const key = tokenCacheKey(config);
  const cached = tokenCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.token;

  const auth = btoa(`${config.consumerKey}:${config.consumerSecret}`);
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${config.host}/oauth/v1/generate?grant_type=client_credentials`, {
        headers: { ...DARAJA_HEADERS, Authorization: `Basic ${auth}` },
        redirect: "manual",
      });
      const body = await readDarajaJson<{ access_token?: string; expires_in?: string | number; errorMessage?: string }>(
        response,
        "M-PESA authentication",
        attempt,
      );
      if (response.ok && body.access_token) {
        const expiresIn = Number(body.expires_in);
        const ttlSeconds = Number.isFinite(expiresIn) && expiresIn > 180 ? expiresIn - 120 : 3000;
        tokenCache.set(key, { token: body.access_token, expiresAt: Date.now() + ttlSeconds * 1000 });
        return body.access_token;
      }
      throw new DarajaHttpError(
        body.errorMessage || `Could not authenticate with the M-PESA ${config.environment} environment.`,
        response.status,
        false,
      );
    } catch (error) {
      // Bad credentials (400/401) are never retried; gateway-style blocks and transient errors are.
      const retryable = error instanceof DarajaHttpError && (error.nonJson || RETRYABLE_TOKEN_STATUSES.has(error.status));
      if (!retryable || attempt > TOKEN_RETRY_DELAYS_MS.length) throw error;
      await sleep(TOKEN_RETRY_DELAYS_MS[attempt - 1]!);
    }
  }
}

/**
 * POST JSON to Daraja. A non-JSON HTTP 403 means the gateway blocked the request before it reached
 * the M-PESA API, so it is retried once. Every other response is returned or thrown as-is, so an
 * STK push is never repeated after Safaricom actually processed it (no duplicate customer prompts).
 */
export async function postDarajaJson<T>(
  config: Pick<DarajaConfig, "environment" | "host" | "consumerKey">,
  token: string,
  path: string,
  payload: unknown,
  operation: string,
): Promise<{ response: Response; result: T }> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(`${config.host}${path}`, {
      method: "POST",
      headers: { ...DARAJA_HEADERS, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "manual",
    });
    try {
      const result = await readDarajaJson<T>(response, operation, attempt);
      if (response.status === 401) clearDarajaTokenCache(config);
      return { response, result };
    } catch (error) {
      if (error instanceof DarajaHttpError && error.status === 401) clearDarajaTokenCache(config);
      if (error instanceof DarajaHttpError && error.nonJson && error.status === 403 && attempt === 1) {
        await sleep(NON_JSON_403_RETRY_DELAY_MS);
        continue;
      }
      throw error;
    }
  }
}

/** Ask Daraja for the current result of one specific STK checkout request. */
export async function queryDarajaStkPayment(checkoutRequestId: string) {
  const config = getDarajaConfig();
  const token = await getDarajaAccessToken(config);
  const { timestamp, password } = createDarajaPassword(config);
  const { response, result } = await postDarajaJson<{
    ResponseCode?: string;
    ResultCode?: string | number;
    CheckoutRequestID?: string;
    ResponseDescription?: string;
    ResultDesc?: string;
    errorCode?: string;
    errorMessage?: string;
    pending?: boolean;
  }>(
    config,
    token,
    "/mpesa/stkpushquery/v1/query",
    {
      BusinessShortCode: config.shortcode,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    },
    "M-PESA payment status query",
  );
  if (!response.ok && String(result.errorCode) === PENDING_QUERY_CODE) {
    return { ...result, pending: true };
  }
  if (!response.ok) {
    throw new Error(result.errorMessage || result.ResponseDescription || "Daraja could not check this payment yet.");
  }
  return result;
}

/** Confirm every public callback outcome with Daraja before changing an order or payment record. */
export async function verifyStkCallback(checkoutRequestId: string, callbackResultCode: number) {
  const result = await queryDarajaStkPayment(checkoutRequestId);
  if (result.pending) throw new DarajaPaymentPendingError();
  if (
    result.ResponseCode !== "0" ||
    result.CheckoutRequestID !== checkoutRequestId ||
    String(result.ResultCode) !== String(callbackResultCode)
  ) {
    throw new Error(
      result.errorMessage || result.ResultDesc || result.ResponseDescription ||
      "Daraja did not confirm this callback result.",
    );
  }
}

/** Backwards-compatible success-only verifier for other server callers. */
export async function verifySuccessfulStkPayment(checkoutRequestId: string) {
  await verifyStkCallback(checkoutRequestId, 0);
}
