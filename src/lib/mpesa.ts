import { z } from "zod";

export const mpesaCallbackSchema = z.object({
  Body: z.object({
    stkCallback: z.object({
      MerchantRequestID: z.string().min(1).max(100),
      CheckoutRequestID: z.string().min(1).max(150),
      ResultCode: z.number().int(),
      ResultDesc: z.string().max(500).optional(),
      CallbackMetadata: z.object({
        Item: z.array(z.object({
          Name: z.string().max(100).optional(),
          Value: z.union([z.string(), z.number()]).optional(),
        }).passthrough()).max(30),
      }).passthrough().optional(),
    }).passthrough(),
  }).passthrough(),
}).passthrough();

export type MpesaCallback = z.infer<typeof mpesaCallbackSchema>;
export type MpesaCallbackBody = MpesaCallback["Body"]["stkCallback"];
export type MpesaPaymentOutcome = "success" | "cancelled" | "failed";

export function normalizeKenyanPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  if (/^[17]\d{8}$/.test(digits)) return `254${digits}`;
  throw new Error("Enter a valid Kenyan M-PESA number, e.g. 07XXXXXXXX.");
}

export type MpesaEnvironment = "sandbox" | "production";

export function getMpesaEnvironment(environment: string | undefined): MpesaEnvironment {
  if (environment === "sandbox" || environment === "production") return environment;
  throw new Error('Payment setup is incomplete: MPESA_ENV must be set to "sandbox" or "production".');
}

export function assertSandboxEnvironment(environment: string | undefined) {
  if (environment !== "sandbox") {
    throw new Error("M-PESA checkout is restricted to the Daraja sandbox.");
  }
}

export function callbackOutcome(resultCode: number): MpesaPaymentOutcome {
  if (resultCode === 0) return "success";
  // Safaricom result 1032: the customer cancelled the STK request.
  if (resultCode === 1032) return "cancelled";
  return "failed";
}

export function validateSuccessfulCallback(
  callback: MpesaCallbackBody,
  expected: { amountKes: number; phone: string; merchantRequestId: string | null },
) {
  if (callbackOutcome(callback.ResultCode) !== "success") {
    throw new Error("The callback is not a successful payment.");
  }
  if (expected.merchantRequestId && callback.MerchantRequestID !== expected.merchantRequestId) {
    throw new Error("The M-PESA merchant request does not match.");
  }

  const metadata = callback.CallbackMetadata?.Item ?? [];
  const value = (name: string) => metadata.find((item) => item.Name === name)?.Value;
  const paidAmount = Number(value("Amount"));
  const paidPhone = String(value("PhoneNumber") ?? "");
  const receiptValue = value("MpesaReceiptNumber");
  const receipt = typeof receiptValue === "string" ? receiptValue.trim() : "";

  if (paidAmount !== expected.amountKes || paidPhone !== expected.phone || !receipt) {
    throw new Error("The M-PESA payment details do not match the order.");
  }

  return {
    receipt,
    transactionDate: String(value("TransactionDate") ?? ""),
  };
}
