import { createShopTrackingUrl } from "@/lib/order-tracking";

type VerifiedMpesaPayment = {
  id: string;
  order_id: string;
  amount_kes: number;
  mpesa_receipt_number?: string | null;
  transaction_date?: string | null;
};

type MpesaConfirmationArgs = {
  p_order_id: string;
  p_payment_id: string;
  p_receipt: string | null;
  p_transaction_date: string | null;
  p_result_code: number;
  p_result_description: string;
};

/**
 * The single database confirmation entry point for a provider-verified M-PESA
 * payment. Walk-in split sales are routed to their allocation-aware RPC; all
 * other orders use the standard idempotent confirmation RPC.
 */
export async function confirmVerifiedMpesaPayment(supabaseAdmin: any, args: MpesaConfirmationArgs) {
  const { data: order, error: orderError } = await supabaseAdmin
    .from("orders").select("items").eq("id", args.p_order_id).maybeSingle();
  if (orderError || !order) throw new Error("Could not inspect the order before confirming payment.");

  const isWalkIn = Array.isArray(order.items) &&
    order.items.some((item: any) => String(item?.sale_type ?? "").startsWith("walk_in"));

  if (isWalkIn) {
    const { data: splitAllocation, error: allocationError } = await supabaseAdmin
      .from("walk_in_payment_allocations").select("id")
      .eq("order_id", args.p_order_id).eq("payment_method", "mpesa").maybeSingle();
    if (allocationError) throw new Error("Could not inspect walk-in payment allocations.");
    if (splitAllocation) return supabaseAdmin.rpc("confirm_walk_in_split_payment", args);
  }

  return supabaseAdmin.rpc("confirm_mpesa_order_payment", args);
}

/**
 * Sends the customer receipt after the payment has been confirmed. The stable
 * payment idempotency key makes callback retries and status rechecks safe.
 */
export async function sendConfirmedPaymentReceipt(supabaseAdmin: any, payment: VerifiedMpesaPayment) {
  try {
    const { data: order, error } = await supabaseAdmin.from("orders")
      .select("id,customer_name,customer_email,customer_phone,amount_kes,items,fulfilment_method,delivery_address,delivery_fee_kes,discount_kes")
      .eq("id", payment.order_id).maybeSingle();
    if (error) throw new Error("Could not load order details for receipt.");
    if (!order?.customer_email || !payment.mpesa_receipt_number) return;

    const isWalkIn = Array.isArray(order.items) &&
      order.items.some((item: any) => String(item?.sale_type ?? "").startsWith("walk_in"));
    let splitAllocations: any[] = [];
    if (isWalkIn) {
      const { data, error: allocationError } = await supabaseAdmin.from("walk_in_payment_allocations")
        .select("payment_method,amount_kes,payment_reference,status")
        .eq("order_id", payment.order_id).order("created_at", { ascending: true });
      if (allocationError) throw new Error("Could not load split payment allocations for receipt.");
      splitAllocations = data ?? [];
    }

    const isSplit = splitAllocations.length > 0;
    const [{ sendTemplateEmail }, { createDocumentUrl }] = await Promise.all([
      import("@/lib/email-templates/send-email"),
      import("@/lib/documents/order-pdf.server"),
    ]);
    const result = await sendTemplateEmail("payment_receipt", order.customer_email, {
      templateData: {
        name: order.customer_name,
        orderId: order.id,
        amountKes: isSplit ? Number(order.amount_kes) : payment.amount_kes,
        paymentMethod: isSplit ? "split" : "mpesa",
        paymentAllocations: isSplit ? splitAllocations : undefined,
        receiptNumber: payment.mpesa_receipt_number,
        receiptPdfUrl: createDocumentUrl({ type: "receipt", orderId: order.id, paymentId: payment.id }),
        trackingUrl: createShopTrackingUrl(order.id),
        transactionDate: payment.transaction_date,
        phone: order.customer_phone,
        email: order.customer_email,
        items: Array.isArray(order.items) ? order.items : [],
        fulfilmentMethod: order.fulfilment_method,
        deliveryAddress: order.delivery_address,
        deliveryFeeKes: Number(order.delivery_fee_kes ?? 0),
        discountKes: Number(order.discount_kes ?? 0),
      },
      idempotencyKey: `payment-receipt:${payment.id}`,
    });
    if (!result.sent) throw new Error("The payment receipt email was not sent.");
  } catch (error) {
    console.error("[EMAIL] Payment receipt failed", {
      paymentId: payment.id,
      message: error instanceof Error ? error.message : "Unknown error",
    });
    throw error;
  }
}
