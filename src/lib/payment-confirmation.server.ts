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
    const savedEmail = order?.customer_email?.trim().toLowerCase();
    if (!savedEmail || !payment.mpesa_receipt_number) return;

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
    const result = await sendTemplateEmail("payment_receipt", savedEmail, {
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
        email: savedEmail,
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


/**
 * Counter cash and direct-Till payments have no Safaricom payment row. Their
 * receipt still flows through this shared post-payment layer, with an order-
 * scoped idempotency key so retries cannot send duplicate receipts.
 */
export async function sendWalkInPaymentReceipt(supabaseAdmin: any, orderId: string) {
  const { data: order, error } = await supabaseAdmin.from("orders")
    .select("id,customer_name,customer_email,customer_phone,items,amount_kes,discount_kes,payment_method,payment_reference,paid_at,fulfilment_method,delivery_address,delivery_fee_kes")
    .eq("id", orderId).maybeSingle();
  if (error || !order) throw new Error("Could not load the paid counter sale for its receipt.");
  const savedEmail = order.customer_email?.trim().toLowerCase();
  if (!savedEmail) return { sent: false, reason: "no_recipient" as const };

  const { data: payments, error: paymentError } = await supabaseAdmin.from("mpesa_payments")
    .select("id,order_id,amount_kes,status,mpesa_receipt_number,transaction_date")
    .eq("order_id", orderId).eq("status", "success")
    .order("created_at", { ascending: false }).limit(1);
  if (paymentError) throw new Error("Could not load the confirmed counter payment.");
  const payment = payments?.[0];
  if (payment?.mpesa_receipt_number) {
    await sendConfirmedPaymentReceipt(supabaseAdmin, payment);
    return { sent: true };
  }

  const [{ sendTemplateEmail }, { createDocumentUrl }] = await Promise.all([
    import("@/lib/email-templates/send-email"),
    import("@/lib/documents/order-pdf.server"),
  ]);
  const receiptNumber = order.payment_reference ||
    (order.payment_method === "cash" ? "CASH" : "COUNTER");
  const result = await sendTemplateEmail("payment_receipt", savedEmail, {
    templateData: {
      name: order.customer_name || "Walk-in Customer",
      orderId: order.id,
      amountKes: Number(order.amount_kes),
      receiptNumber,
      paymentMethod: order.payment_method || "cash",
      transactionDate: order.paid_at,
      phone: order.customer_phone,
      email: savedEmail,
      items: Array.isArray(order.items) ? order.items : [],
      fulfilmentMethod: order.fulfilment_method || "pickup",
      deliveryAddress: order.delivery_address,
      discountKes: Number(order.discount_kes ?? 0),
      deliveryFeeKes: Number(order.delivery_fee_kes ?? 0),
      receiptPdfUrl: createDocumentUrl({ type: "receipt", orderId: order.id, paper: "a4" }),
      trackingUrl: createShopTrackingUrl(order.id),
    },
    idempotencyKey: `walkin-receipt-email:${order.id}:${savedEmail}`,
  });
  return { sent: result.sent, reason: result.sent ? undefined : "not_sent" as const };
}
