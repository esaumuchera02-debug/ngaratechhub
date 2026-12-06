import { assertSandboxEnvironment } from "./mpesa";

const SANDBOX_HOST = "https://sandbox.safaricom.co.ke";

type DarajaSandboxConfig = {
  consumerKey: string;
  consumerSecret: string;
  shortcode: string;
  passkey: string;
  callbackUrl: string;
};

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Payment setup is incomplete: missing ${name}.`);
  return value;
}

export function getDarajaSandboxConfig(): DarajaSandboxConfig {
  assertSandboxEnvironment(process.env["MPESA_ENV"]);
  const callbackUrl = requiredEnv("MPESA_CALLBACK_URL");
  const parsedCallback = new URL(callbackUrl);
  if (parsedCallback.protocol !== "https:" || parsedCallback.pathname !== "/api/public/mpesa/callback") {
    throw new Error("MPESA_CALLBACK_URL must be the public HTTPS M-PESA callback address.");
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
  const body = await response.json() as { access_token?: string; errorMessage?: string };
  if (!response.ok || !body.access_token) {
    throw new Error(body.errorMessage || "Could not authenticate with the M-PESA sandbox.");
  }
  return body.access_token;
}

/**
 * Confirm a successful callback with Daraja before any order is marked paid.
 * A failed query throws, causing Safaricom to retry the callback later.
 */
export async function verifySuccessfulStkPayment(checkoutRequestId: string) {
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
  const result = await response.json() as {
    ResponseCode?: string;
    ResultCode?: string;
    CheckoutRequestID?: string;
    ResponseDescription?: string;
    ResultDesc?: string;
    errorMessage?: string;
  };
  if (!response.ok || result.ResponseCode !== "0" || result.ResultCode !== "0" || result.CheckoutRequestID !== checkoutRequestId) {
    throw new Error(result.errorMessage || result.ResultDesc || result.ResponseDescription || "Daraja did not verify the successful payment.");
  }
}

export const darajaSandboxHost = SANDBOX_HOST;
