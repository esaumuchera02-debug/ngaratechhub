import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), send: vi.fn(), remove: vi.fn(), eq: vi.fn(), getUser: vi.fn(), from: vi.fn(), role: vi.fn() }));

// Execute the real handler with its validated input, without an HTTP transport.
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate: (input: unknown) => unknown = (input) => input;
    const chain = {
      middleware: () => chain,
      inputValidator: (validator: typeof validate) => { validate = validator; return chain; },
      handler: (handler: (args: any) => unknown) =>
        (args: { data: unknown }) => handler({ data: validate(args.data), context: { userId: "customer-id", supabase: { auth: { getUser: mocks.getUser }, rpc: mocks.role } } }),
    };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { rpc: mocks.rpc, from: mocks.from },
}));
vi.mock("@/lib/email-templates/send-email", () => ({ sendTemplateEmail: mocks.send }));

vi.mock("@/lib/supabase-auth-client-middleware", () => ({ forwardSupabaseAuth: {} }));
vi.mock("@/lib/documents/order-pdf.server", () => ({ createDocumentUrl: () => "https://example.com/receipt" }));

import { emailWalkInReceipt } from "@/lib/walk-in-checkout.functions";
import { sendCheckoutEmailCode, verifyCheckoutEmailCode } from "@/lib/mpesa.functions";

const request = (sessionId: string) => sendCheckoutEmailCode({ data: {
  email: "customer@example.com", phone: "0712345678", sessionId,
} });

beforeEach(() => {
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-only-verification-secret");
  mocks.getUser.mockReset().mockResolvedValue({ data: { user: { email: "customer@example.com", email_confirmed_at: "2026-12-21" } }, error: null });
  mocks.role.mockReset().mockResolvedValue({ data: true, error: null });
  mocks.from.mockReset().mockReturnValue({ delete: mocks.remove });
  mocks.rpc.mockReset().mockResolvedValue({ data: true, error: null });
  mocks.send.mockReset().mockResolvedValue({ sent: true });
  mocks.eq.mockReset().mockReturnValue({ eq: mocks.eq });
  mocks.remove.mockReset().mockReturnValue({ eq: mocks.eq });
});
afterEach(() => vi.unstubAllEnvs());

describe("checkout email request isolation", () => {
  it("does not let one session exhaust another customer's email allowance", async () => {
    mocks.rpc.mockImplementation(async (_name: string, input: { p_scope?: string }) => ({
      // A previously exhausted victim email must have no effect on a new session.
      data: input.p_scope !== "checkout_email_otp_email", error: null,
    }));
    await expect(request("123e4567-e89b-42d3-a456-426614174001")).resolves.toEqual({ sent: true });
    await expect(request("123e4567-e89b-42d3-a456-426614174002")).resolves.toEqual({ sent: true });
    const limits = mocks.rpc.mock.calls.filter(([name]) => name === "consume_public_rate_limit");
    expect(limits).toHaveLength(2);
    expect(limits[0]?.[1]).toMatchObject({ p_scope: "checkout_email_otp_session" });
    expect(limits[1]?.[1]).toMatchObject({ p_scope: "checkout_email_otp_session" });
    expect(limits[0]?.[1].p_key_hash).not.toBe(limits[1]?.[1].p_key_hash);
    expect(mocks.send).toHaveBeenCalledTimes(2);
  });

  it("keeps the existing limit on the requesting session", async () => {
    mocks.rpc.mockResolvedValueOnce({ data: false, error: null });
    await expect(request("123e4567-e89b-42d3-a456-426614174001")).rejects.toThrow("Too many requests");
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it("does not report success and releases the reservation when delivery is declined", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.send.mockResolvedValueOnce({ sent: false, reason: "recipient_suppressed" });
    await expect(request("123e4567-e89b-42d3-a456-426614174001")).rejects.toThrow("We couldn't send your verification code");
    expect(mocks.remove).toHaveBeenCalledOnce();
    expect(mocks.eq).toHaveBeenCalledWith("email", "customer@example.com");
    expect(mocks.eq).toHaveBeenCalledWith("session_hash", expect.any(String));
    expect(mocks.eq).toHaveBeenCalledWith("code_hash", expect.any(String));
    vi.restoreAllMocks();
  });
});

describe("verified checkout account recipient", () => {
  it.each([null, { email: "customer@example.com", email_confirmed_at: null }])("rejects missing or unverified accounts", async (user) => {
    mocks.getUser.mockResolvedValue({ data: { user }, error: null });
    await expect(request("123e4567-e89b-42d3-a456-426614174001")).rejects.toThrow("verified account email");
    expect(mocks.send).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("rejects an arbitrary recipient before sending", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { email: "owner@example.com", email_confirmed_at: "2026-12-21" } }, error: null });
    await expect(request("123e4567-e89b-42d3-a456-426614174001")).rejects.toThrow("only use your verified account email");
    expect(mocks.send).not.toHaveBeenCalled();
  });
  it("also rejects another account email when verifying a code", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { email: "owner@example.com", email_confirmed_at: "2026-12-21" } }, error: null });
    await expect(verifyCheckoutEmailCode({ data: { email: "customer@example.com", phone: "0712345678", sessionId: "123e4567-e89b-42d3-a456-426614174001", code: "123456" } })).rejects.toThrow("only use your verified account email");
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("normalizes and sends only to the verified address", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { email: "Customer@Example.com", email_confirmed_at: "2026-12-21" } }, error: null });
    await request("123e4567-e89b-42d3-a456-426614174001");
    expect(mocks.send).toHaveBeenCalledWith("checkout_email_verification", "customer@example.com", expect.any(Object));
  });
});

describe("counter receipt saved recipient", () => {
  function setOrder(email: string | null, status = "paid") {
    const order = { id: "123e4567-e89b-42d3-a456-426614174001", customer_email: email, status, items: [{ sale_type: "walk_in_custom" }], amount_kes: 600, payment_method: "cash" };
    mocks.from.mockImplementation((table: string) => {
      const chain: any = { select: () => chain, eq: () => chain, order: () => chain, limit: async () => ({ data: [] }), maybeSingle: async () => ({ data: order, error: null }) };
      if (table !== "orders" && table !== "mpesa_payments") throw new Error("Unexpected write");
      return chain;
    });
  }
  it("does not capture an initial recipient after payment", async () => {
    setOrder(null);
    await expect(emailWalkInReceipt({ data: { orderId: "123e4567-e89b-42d3-a456-426614174001", email: "outsider@example.com" } } as any)).rejects.toThrow("No customer email was saved");
    expect(mocks.send).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("ignores a supplied recipient and sends only to the saved sale address", async () => {
    setOrder("Customer@Example.com");
    await expect(emailWalkInReceipt({ data: { orderId: "123e4567-e89b-42d3-a456-426614174001", email: "outsider@example.com" } } as any)).resolves.toEqual({ sent: true, email: "customer@example.com" });
    expect(mocks.send).toHaveBeenCalledWith("payment_receipt", "customer@example.com", expect.objectContaining({ templateData: expect.objectContaining({ email: "customer@example.com" }) }));
  });
  it("still refuses unpaid sales", async () => {
    setOrder("customer@example.com", "pending_payment");
    await expect(emailWalkInReceipt({ data: { orderId: "123e4567-e89b-42d3-a456-426614174001" } })).rejects.toThrow("after payment is confirmed");
    expect(mocks.send).not.toHaveBeenCalled();
  });
  it("does not report a declined receipt delivery as sent", async () => {
    setOrder("customer@example.com");
    mocks.send.mockResolvedValue({ sent: false });
    await expect(emailWalkInReceipt({ data: { orderId: "123e4567-e89b-42d3-a456-426614174001" } })).rejects.toThrow("could not be sent");
  });
});
