import { describe, expect, it, vi } from "vitest";
import { confirmVerifiedMpesaPayment } from "@/lib/payment-confirmation.server";

function mockSupabase(items: unknown[], splitAllocation: boolean) {
  const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
  const from = vi.fn((table: string) => {
    const query: { eq: () => typeof query; maybeSingle: () => Promise<{ data: unknown; error: null }> } = {
      eq: () => query,
      maybeSingle: async () => table === "orders"
        ? { data: { items }, error: null }
        : { data: splitAllocation ? { id: "allocation-1" } : null, error: null },
    };
    return { select: () => query };
  });
  return { from, rpc };
}

const args = {
  p_order_id: "123e4567-e89b-42d3-a456-426614174001",
  p_payment_id: "223e4567-e89b-42d3-a456-426614174002",
  p_receipt: "TEST123",
  p_transaction_date: null,
  p_result_code: 0,
  p_result_description: "Verified",
};

describe("shared M-PESA post-payment handler", () => {
  it("uses the standard confirmation RPC for online shop orders", async () => {
    const supabase = mockSupabase([{ product_id: "item-1" }], false);
    await confirmVerifiedMpesaPayment(supabase, args);
    expect(supabase.rpc).toHaveBeenCalledWith("confirm_mpesa_order_payment", args);
  });

  it("uses the standard confirmation RPC for non-split counter sales", async () => {
    const supabase = mockSupabase([{ sale_type: "walk_in_custom" }], false);
    await confirmVerifiedMpesaPayment(supabase, args);
    expect(supabase.rpc).toHaveBeenCalledWith("confirm_mpesa_order_payment", args);
  });

  it("uses allocation-aware confirmation for walk-in split payments", async () => {
    const supabase = mockSupabase([{ sale_type: "walk_in_inventory" }], true);
    await confirmVerifiedMpesaPayment(supabase, args);
    expect(supabase.rpc).toHaveBeenCalledWith("confirm_walk_in_split_payment", args);
  });
});
