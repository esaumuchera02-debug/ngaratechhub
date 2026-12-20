import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Orders are written by trusted server-side checkout handlers. Read them through
// the same server-side database connection, but only after verifying the caller
// with their own authenticated session and the database admin-role function.
export const getAdminShopOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || !isAdmin) {
      throw new Error("You don't have permission to view shop orders.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[ADMIN] Could not load shop orders", {
        code: error.code,
        message: error.message,
      });
      throw new Error("We couldn't load shop orders. Please refresh and try again.");
    }
    const orders = data ?? [];
    if (!orders.length) return orders;

    // Payment receipts live in mpesa_payments, not on the orders row. Attach the
    // latest successful Safaricom receipt to each order for the admin workspace.
    const orderIds = orders.map((order) => order.id);
    const { data: payments, error: paymentsError } = await supabaseAdmin
      .from("mpesa_payments")
      .select("order_id,mpesa_receipt_number,status,transaction_date,created_at")
      .in("order_id", orderIds)
      .eq("status", "success")
      .order("created_at", { ascending: false });
    if (paymentsError) {
      console.error("[ADMIN] Could not load M-PESA receipt details", {
        code: paymentsError.code,
        message: paymentsError.message,
      });
      return orders;
    }
    const receiptByOrder = new Map<string, string>();
    for (const payment of payments ?? []) {
      if (payment.mpesa_receipt_number && !receiptByOrder.has(payment.order_id)) {
        receiptByOrder.set(payment.order_id, payment.mpesa_receipt_number);
      }
    }
    return orders.map((order) => ({
      ...order,
      mpesa_receipt_number: receiptByOrder.get(order.id) ?? null,
    }));
  });
