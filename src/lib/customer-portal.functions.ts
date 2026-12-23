import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeKenyanPhone } from "@/lib/mpesa";

const EMPTY_INPUT = z.object({});

function getKenyanPhoneLookupValues(phone: string | null): string[] {
  if (!phone) return [];
  const normalized = normalizeKenyanPhone(phone);
  const local = `0${normalized.slice(3)}`;
  const spacedLocal = `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  return [...new Set([normalized, `+${normalized}`, local, spacedLocal, normalized.slice(3)])];
}

type StoredPrintOrder = {
  id: string;
  service: string | null;
  message: string;
  print_reference: string | null;
  print_status: string | null;
  quote_kes: number | null;
  deposit_kes: number | null;
  created_at: string;
  print_updated_at: string | null;
  attachments?: unknown;
};

export const getCustomerPortalData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => EMPTY_INPUT.parse(input))
  .handler(async ({ context }) => {
    const { data: authResult, error: authError } = await context.supabase.auth.getUser();
    const user = authResult?.user;
    const email = user?.email?.trim().toLowerCase() ?? null;
    const verifiedEmail = email && user?.email_confirmed_at ? email : null;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let rawPhone: string | null = user?.phone_confirmed_at ? user.phone ?? null : null;
    if (user) {
      const { data: manualVerification, error: manualVerificationError } = await (supabaseAdmin as any)
        .from("customer_phone_verifications")
        .select("phone")
        .eq("user_id", user.id)
        .eq("status", "verified")
        .order("verified_at", { ascending: false })
        .limit(1).maybeSingle();
      if (!manualVerificationError && manualVerification?.phone) rawPhone = manualVerification.phone;
      else if (manualVerificationError && manualVerificationError.code !== "42P01") {
        console.error("[CUSTOMER PORTAL] Manual phone verification lookup failed", { code: manualVerificationError.code });
      }
    }
    let phone: string | null = null;
    if (typeof rawPhone === "string" && rawPhone.trim()) {
      try { phone = normalizeKenyanPhone(rawPhone); } catch { phone = null; }
    }
    if (authError || !user || (!verifiedEmail && !phone)) {
      throw new Error("Please verify your account details before opening your orders.");
    }
    // Rewards can be attached to either verified account identifier.
    // Query both independently, then deduplicate by ledger row ID so entries
    // containing both email and phone are counted exactly once.
    const phoneLookupValues = getKenyanPhoneLookupValues(phone);
    const loyaltyQueries = [
      ...(verifiedEmail ? [supabaseAdmin.from("loyalty_points_ledger")
        .select("id,points,reason,created_at,order_id")
        .eq("customer_email", verifiedEmail)
        .order("created_at", { ascending: false }).limit(10000)] : []),
      ...(phone ? [supabaseAdmin.from("loyalty_points_ledger")
        .select("id,points,reason,created_at,order_id")
        .in("customer_phone", phoneLookupValues)
        .order("created_at", { ascending: false }).limit(10000)] : []),
    ];
    const loyaltyResults = await Promise.all(loyaltyQueries);
    const loyaltyError = loyaltyResults.find((result) => result.error)?.error ?? null;
    const loyaltyRows = [...new Map(loyaltyResults.flatMap((result) => result.data ?? []).map((entry) => [entry.id, entry] as const)).values()]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    const loyaltyAvailable = !loyaltyError;
    if (!loyaltyAvailable) {
      console.error("[CUSTOMER PORTAL] Loyalty lookup failed; continuing without rewards", {
        ledgerCode: loyaltyError?.code,
      });
    }
    const loyalty = {
      available: loyaltyAvailable,
      balance: loyaltyAvailable
        ? Math.max(0, loyaltyRows.reduce((total, entry) => total + Number(entry.points ?? 0), 0))
        : 0,
      history: loyaltyAvailable ? loyaltyRows.slice(0, 50).map((entry) => ({
        points: Number(entry.points),
        reason: entry.reason,
        createdAt: entry.created_at,
        orderReference: entry.order_id ? String(entry.order_id).slice(0, 8).toUpperCase() : null,
      })) : [],
    };
    const paidStatuses = ["paid", "processing", "ready_for_collection", "ready_for_dispatch", "shipped", "delivered", "completed", "cancelled"];
    const printFields = "id,name,service,message,print_reference,print_status,quote_kes,deposit_kes,created_at,print_updated_at";
    const printQuery = (includeAttachments: boolean) => {
      const query = supabaseAdmin.from("enquiries");
      const selected = includeAttachments
        ? query.select("id,name,service,message,print_reference,print_status,quote_kes,deposit_kes,created_at,print_updated_at,attachments")
        : query.select(printFields);
      return selected
        .eq("kind", "print_order")
        .in("email", Array.from(new Set([(verifiedEmail ?? "").trim(), (verifiedEmail ?? "").trim().toLowerCase()])))
        .order("created_at", { ascending: false })
        .limit(50);
    };
    const shopQueries = phone
      ? [supabaseAdmin.from("orders")
          .select("id,customer_name,status,amount_kes,items,fulfilment_method,created_at")
          .in("customer_phone", phoneLookupValues).in("status", paidStatuses)
          .order("created_at", { ascending: false }).limit(50)]
      : verifiedEmail ? [supabaseAdmin.from("orders")
          .select("id,customer_name,status,amount_kes,items,fulfilment_method,created_at")
          .eq("customer_email", verifiedEmail).in("status", paidStatuses)
          .order("created_at", { ascending: false }).limit(50)] : [];
    const [shopResults, initialPrintResult] = await Promise.all([
      Promise.all(shopQueries),
      verifiedEmail ? printQuery(true) : Promise.resolve({ data: [], error: null }),
    ]);
    // Some databases predate the optional artwork column. Keep account access
    // working there; databases with the column still return private file links.
    const printResult = initialPrintResult.error?.code === "42703" && verifiedEmail
      ? await printQuery(false)
      : initialPrintResult;
    const shopError = shopResults.find((result) => result.error)?.error ?? null;
    const shopOrders = [...new Map(shopResults.flatMap((result) => result.data ?? []).map((order) => [order.id, order] as const)).values()]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 50);
    const printOrders = (printResult.data ?? []) as unknown as StoredPrintOrder[];
    const printError = printResult.error;
    if (shopError || printError) {
      console.error("[CUSTOMER PORTAL] Order lookup failed", { shopCode: shopError?.code, printCode: printError?.code });
      throw new Error("We couldn't load your orders right now. Please try again.");
    }

    const historicalItems = (shopOrders ?? []).flatMap((order) =>
      (Array.isArray(order.items) ? order.items as Array<{ product_id?: string }> : [])
        .map((item) => item.product_id)
        .filter((id): id is string => Boolean(id)),
    );
    const productIds = [...new Set(historicalItems)];
    const { data: currentProducts } = productIds.length
      ? await supabaseAdmin.from("products").select("id,name,price,in_stock,active").in("id", productIds)
      : { data: [] as Array<{id:string;name:string;price:number|null;in_stock:boolean;active:boolean}> };
    const currentProductById = new Map((currentProducts ?? []).map((product) => [product.id, product]));

    // Fetch receipts for the whole page in one request instead of one query per order.
    const orderIds = (shopOrders ?? []).map((order) => order.id);
    const [paymentsResult, { createDocumentUrl }] = await Promise.all([
      orderIds.length
        ? supabaseAdmin.from("mpesa_payments")
            .select("id,order_id,mpesa_receipt_number")
            .in("order_id", orderIds)
            .eq("status", "success")
            .not("mpesa_receipt_number", "is", null)
            .order("created_at", { ascending: false })
            .limit(orderIds.length * 10)
        : Promise.resolve({ data: [], error: null }),
      import("@/lib/documents/order-pdf.server"),
    ]);
    if (paymentsResult.error) {
      console.error("[CUSTOMER PORTAL] Receipt lookup failed", { code: paymentsResult.error.code });
    }
    const receiptsByOrder = new Map<string, Array<{ id: string; mpesa_receipt_number: string | null }>>();
    for (const payment of paymentsResult.data ?? []) {
      const existing = receiptsByOrder.get(payment.order_id) ?? [];
      if (existing.length < 10) existing.push(payment);
      receiptsByOrder.set(payment.order_id, existing);
    }

    const orders = (shopOrders ?? []).map((order) => {
      const payments = receiptsByOrder.get(order.id) ?? [];
      return {
        id: order.id,
        reference: order.id.slice(0, 8).toUpperCase(),
        status: order.status,
        amountKes: order.amount_kes,
        items: Array.isArray(order.items) ? order.items : [],
        reorderItems: (Array.isArray(order.items) ? order.items as Array<{product_id?:string;name?:string;quantity?:number;phone_model?:string;colour?:string}> : []).flatMap((item) => {
          const product = item.product_id ? currentProductById.get(item.product_id) : null;
          if (!product || !product.active || !product.in_stock || product.price === null) return [];
          const details = [
            ...(item.phone_model ? [`Phone model: ${item.phone_model}`] : []),
            ...(item.colour ? [`Colour: ${item.colour}`] : []),
          ];
          return [{
            id: `${product.id}-again-${item.phone_model || ""}-${item.colour || ""}`,
            productId: product.id,
            name: product.name,
            price: product.price,
            qty: Math.max(1, Number(item.quantity) || 1),
            ...(details.length ? { details } : {}),
          }];
        }),
        fulfilmentMethod: order.fulfilment_method,
        createdAt: order.created_at,
        invoiceUrl: createDocumentUrl({ type: "invoice", orderId: order.id }),
        receiptUrls: payments.map((payment) => ({
          receipt: payment.mpesa_receipt_number,
          url: createDocumentUrl({ type: "receipt", orderId: order.id, paymentId: payment.id }),
        })),
      };
    });

    const jobs = (printOrders ?? []).map((job) => {
      const storedAttachments = job.attachments;
      const rawAttachments = Array.isArray(storedAttachments) ? storedAttachments as Array<{path?: string;name?: string;size?: number;type?: string}> : [];
      const attachments = rawAttachments.slice(0, 5).flatMap((file) => {
        if (!file.path || !/^incoming\/[0-9a-f-]{36}\/[a-zA-Z0-9._-]{1,140}$/i.test(file.path)) return [];
        return [{ name: file.name || "Artwork file", size: file.size ?? null, path: file.path }];
      });
      return {
        id: job.id,
        reference: job.print_reference,
        service: job.service,
        details: job.message,
        status: job.print_status || "received",
        quoteKes: job.quote_kes,
        depositKes: job.deposit_kes,
        createdAt: job.created_at,
        updatedAt: job.print_updated_at,
        attachments: attachments.filter((file): file is NonNullable<typeof file> => Boolean(file)),
      };
    });

    return { email: verifiedEmail, phone, orders, printJobs: jobs, loyalty };
  });
