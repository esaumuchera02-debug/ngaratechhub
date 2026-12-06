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

export async function readDarajaJson<T>(response: Response, operation: string): Promise<T> {
  const raw = await response.text();
  try {
    const parsed = JSON.parse(raw) as T;
    if (!response.ok) {
      const details = parsed as Record<string, unknown>;
      const errorCode = details.errorCode ?? details.error_code ?? null;
      const errorMessage = details.errorMessage ?? details.error_description ?? details.message ?? null;
      const requestId = details.requestId ?? details.requestID ?? details.RequestId ??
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
      const bodyPreview = raw.replace(/<[^>]*>/g, " ").replace(/\\s+/g, " ").trim().slice(0, 240);
      console.error(`[M-PESA] ${operation} returned a non-JSON response`, {
        environment: process.env["MPESA_ENV"] ?? "unset",
        status: response.status,
        contentType: response.headers.get("content-type"),
        server: response.headers.get("server"),
        requestId: response.headers.get("x-request-id") || response.headers.get("x-correlation-id"),
        bodyPreview,
        bodyLength: raw.length,
      });
      throw new Error(`${operation} returned an invalid response from Daraja (HTTP ${response.status}). Please try again later.`);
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
  const timestamp = `${values.year}${values.month}${values.day}${values.hour}${values.minute}${values.second}`;
  return { timestamp, password: btoa(`${config.shortcode}${config.passkey}${timestamp}`) };
}

export async function getDarajaAccessToken(config: Pick<DarajaConfig, "environment" | "host" | "consumerKey" | "consumerSecret">) {
  const auth = btoa(`${config.consumerKey}:${config.consumerSecret}`);
  const response = await fetch(`${config.host}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
    redirect: "manual",
  });
  const body = await readDarajaJson<{ access_token?: string; errorMessage?: string }>(response, "M-PESA authentication");
  if (!response.ok || !body.access_token) {
    throw new Error(body.errorMessage || `Could not authenticate with the M-PESA ${config.environment} environment.`);
  }
  return body.access_token;
}

/** Ask Daraja for the current result of one specific STK checkout request. */
export async function queryDarajaStkPayment(checkoutRequestId: string) {
  const config = getDarajaConfig();
  const token = await getDarajaAccessToken(config);
  const { timestamp, password } = createDarajaPassword(config);
  const response = await fetch(`${config.host}/mpesa/stkpushquery/v1/query`, {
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
    errorCode?: string;
    errorMessage?: string;
    pending?: boolean;
  }>(response, "M-PESA payment status query");
  if (!response.ok && String(result.errorCode) === PENDING_QUERY_CODE) {
    return { ...result, pending: true };
  }
  if (!response.ok) {
    throw new Error(result.errorMessage || result.ResponseDescription || "Daraja could not check this payment yet.");
  }
  return result;
}

/** Confirm a successful callback with Daraja before any order is marked paid. */
export async function verifySuccessfulStkPayment(checkoutRequestId: string) {
  const result = await queryDarajaStkPayment(checkoutRequestId);
  if (result.pending) throw new DarajaPaymentPendingError();
  if (result.ResponseCode !== "0" || String(result.ResultCode) !== "0" || result.CheckoutRequestID !== checkoutRequestId) {
    throw new Error(result.errorMessage || result.ResultDesc || result.ResponseDescription || "Daraja did not verify the successful payment.");
  }
}
