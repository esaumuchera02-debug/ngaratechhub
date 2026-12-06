import { describe, expect, it } from "vitest";
import {
  assertSandboxEnvironment,
  callbackOutcome,
  mpesaCallbackSchema,
  normalizeKenyanPhone,
  validateSuccessfulCallback,
  type MpesaCallbackBody,
} from "@/lib/mpesa";

const successfulCallback: MpesaCallbackBody = {
  MerchantRequestID: "merchant-123",
  CheckoutRequestID: "checkout-123",
  ResultCode: 0,
  ResultDesc: "The service request is processed successfully.",
  CallbackMetadata: {
    Item: [
      { Name: "Amount", Value: 600 },
      { Name: "MpesaReceiptNumber", Value: "TESTRECEIPT1" },
      { Name: "TransactionDate", Value: 20261206110200 },
      { Name: "PhoneNumber", Value: 254712345678 },
    ],
  },
};

const expected = { amountKes: 600, phone: "254712345678", merchantRequestId: "merchant-123" };

describe("M-PESA sandbox restrictions", () => {
  it("allows only the sandbox environment", () => {
    expect(() => assertSandboxEnvironment("sandbox")).not.toThrow();
    expect(() => assertSandboxEnvironment("production")).toThrow("restricted to the Daraja sandbox");
    expect(() => assertSandboxEnvironment(undefined)).toThrow("restricted to the Daraja sandbox");
  });

  it("normalizes Kenyan customer phone numbers to Daraja format", () => {
    expect(normalizeKenyanPhone("0712 345 678")).toBe("254712345678");
    expect(normalizeKenyanPhone("+254 112 345 678")).toBe("254112345678");
    expect(normalizeKenyanPhone("712345678")).toBe("254712345678");
    expect(() => normalizeKenyanPhone("020 123 4567")).toThrow("valid Kenyan M-PESA number");
  });
});

describe("M-PESA callback outcomes", () => {
  it("treats result code 0 as successful", () => {
    expect(callbackOutcome(0)).toBe("success");
  });

  it("treats result code 1032 as customer cancellation", () => {
    expect(callbackOutcome(1032)).toBe("cancelled");
  });

  it("treats other non-zero result codes as failed", () => {
    expect(callbackOutcome(1)).toBe("failed");
    expect(callbackOutcome(1037)).toBe("failed");
  });

  it("rejects callbacks without a CheckoutRequestID", () => {
    expect(mpesaCallbackSchema.safeParse({ Body: { stkCallback: { MerchantRequestID: "merchant", ResultCode: 0 } } }).success).toBe(false);
  });
});

describe("successful M-PESA callback verification", () => {
  it("accepts matching amount, phone, merchant request and receipt", () => {
    expect(validateSuccessfulCallback(successfulCallback, expected)).toEqual({
      receipt: "TESTRECEIPT1",
      transactionDate: "20261206110200",
    });
  });

  it("rejects a successful callback with the wrong amount", () => {
    const callback = structuredClone(successfulCallback);
    callback.CallbackMetadata!.Item[0]!.Value = 599;
    expect(() => validateSuccessfulCallback(callback, expected)).toThrow("details do not match");
  });

  it("rejects a successful callback with the wrong phone number", () => {
    const callback = structuredClone(successfulCallback);
    callback.CallbackMetadata!.Item[3]!.Value = 254798765432;
    expect(() => validateSuccessfulCallback(callback, expected)).toThrow("details do not match");
  });

  it("rejects a successful callback without a receipt", () => {
    const callback = structuredClone(successfulCallback);
    callback.CallbackMetadata!.Item = callback.CallbackMetadata!.Item.filter((item) => item.Name !== "MpesaReceiptNumber");
    expect(() => validateSuccessfulCallback(callback, expected)).toThrow("details do not match");
  });

  it("rejects a successful callback for a different merchant request", () => {
    const callback = { ...successfulCallback, MerchantRequestID: "another-merchant" };
    expect(() => validateSuccessfulCallback(callback, expected)).toThrow("merchant request does not match");
  });
});
