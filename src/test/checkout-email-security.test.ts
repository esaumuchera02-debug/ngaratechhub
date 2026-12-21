import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), send: vi.fn(), remove: vi.fn(), eq: vi.fn() }));

// Execute the real handler with its validated input, without an HTTP transport.
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate: (input: unknown) => unknown = (input) => input;
    const chain = {
      middleware: () => chain,
      inputValidator: (validator: typeof validate) => { validate = validator; return chain; },
      handler: (handler: (args: { data: unknown }) => unknown) =>
        (args: { data: unknown }) => handler({ data: validate(args.data) }),
    };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { rpc: mocks.rpc, from: () => ({ delete: mocks.remove }) },
}));
vi.mock("@/lib/email-templates/send-email", () => ({ sendTemplateEmail: mocks.send }));

import { sendCheckoutEmailCode } from "@/lib/mpesa.functions";

const request = (sessionId: string) => sendCheckoutEmailCode({ data: {
  email: "customer@example.com", phone: "0712345678", sessionId,
} });

beforeEach(() => {
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-only-verification-secret");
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