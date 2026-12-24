import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { draftEnquiryReply } from "@/lib/enquiry-reply.functions";
import { updateShopOrderStatus, sendShopCollectionReminder } from "@/lib/order-status.functions";
import { getAdminShopOrders } from "@/lib/admin-orders.functions";
import { getAdminLoyaltySummary } from "@/lib/admin-loyalty.functions";
import { createWalkInSale, emailWalkInReceipt, getWalkInCounterStatus, recordWalkInInvoicePayment } from "@/lib/walk-in-checkout.functions";
import { getAdminPrintOrders, updatePrintOrder, sendPrintCollectionReminder } from "@/lib/print-orders.functions";
import { containsPrice, customerWaLink, isPrintingEnquiry } from "@/lib/enquiry-reply";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PRODUCT_CATEGORIES, formatKES } from "@/lib/business";
import { getDeliveryArea } from "@/lib/delivery-rates";
import type { Product } from "@/lib/products";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { privatePageHead } from "@/lib/seo";
import { productImageRequestUrl, productImageStoragePath } from "@/lib/product-image-path";
import { ProductBundlesAdmin } from "@/components/site/ProductBundlesAdmin";
import { AdminReferralPanel } from "@/components/site/AdminReferralPanel";
import { AdminPhoneVerificationsPanel } from "@/components/site/AdminPhoneVerificationsPanel";
import { AdminWhatsAppFollowupPanel } from "@/components/site/AdminWhatsAppFollowupPanel";
import { AdminPrivacyRequestsPanel } from "@/components/site/AdminPrivacyRequestsPanel";
import { Bell, ChevronDown } from "lucide-react";
import { CartesianGrid, Cell, Line, LineChart, Pie, PieChart, Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => privatePageHead("/admin", "Admin — Ngara Tech Hub", "Private administration for Ngara Tech Hub products and enquiries."),
  component: Admin,
});

function Admin() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"products" | "orders" | "print" | "enquiries" | "analytics" | "reviews" | "bundles" | "walkin" | "loyalty" | "privacy">("analytics");
  const [salesRange, setSalesRange] = useState<"7d" | "30d" | "month">("7d");
  const [reviewFilter, setReviewFilter] = useState<"pending" | "approved" | "rejected">("pending");
  const [orderOverviewFilter, setOrderOverviewFilter] = useState<"all" | "new" | "incomplete" | "completed" | "cancelled" | "refunds" | "processing" | "collection" | "dispatch">("all");
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [variantImageFiles, setVariantImageFiles] = useState<Record<string, File>>({});
  const [adminImageUrls, setAdminImageUrls] = useState<Record<string, string>>({});
  const [pq, setPq] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [stockSaving, setStockSaving] = useState<string | null>(null);
  const [pFilter, setPFilter] = useState<"all" | "out" | "hidden">("all");
  const [eq, setEq] = useState("");
  const [eFilter, setEFilter] = useState<"all" | "new" | "contacted" | "done">("all");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [cancellationTarget, setCancellationTarget] = useState<any | null>(null);
  const [cancellationReason, setCancellationReason] = useState("customer_request");
  const [refundChoice, setRefundChoice] = useState("pending");
  const [refundReference, setRefundReference] = useState("");
  const [cancellationSaving, setCancellationSaving] = useState(false);
  const [printEdits, setPrintEdits] = useState<Record<string, { quote: string; deposit: string; email: string }>>({});
  const [walkInMode, setWalkInMode] = useState<"products" | "custom">("products");
  const [walkInName, setWalkInName] = useState("");
  const [walkInIssueInvoice, setWalkInIssueInvoice] = useState(false);
  const [walkInCompanyName, setWalkInCompanyName] = useState("");
  const [walkInKraPin, setWalkInKraPin] = useState("");
  const [walkInContactPerson, setWalkInContactPerson] = useState("");
  const [walkInBillingEmail, setWalkInBillingEmail] = useState("");
  const [walkInBillingAddress, setWalkInBillingAddress] = useState("");
  const [invoicePaymentReference, setInvoicePaymentReference] = useState("");
  const [invoicePaymentMethod, setInvoicePaymentMethod] = useState<"cash" | "direct_till">("direct_till");
  const [recordingInvoicePayment, setRecordingInvoicePayment] = useState(false);
  const [ordersInvoiceTarget, setOrdersInvoiceTarget] = useState<string | null>(null);
  const [ordersInvoiceMethod, setOrdersInvoiceMethod] = useState<"cash" | "direct_till">("direct_till");
  const [ordersInvoiceReference, setOrdersInvoiceReference] = useState("");
  const [ordersInvoiceSaving, setOrdersInvoiceSaving] = useState(false);
  const [walkInPaymentMethod, setWalkInPaymentMethod] = useState<"mpesa" | "cash" | "direct_till" | "split">("mpesa");
  const [walkInDiscount, setWalkInDiscount] = useState("0");
  const [walkInTillReference, setWalkInTillReference] = useState("");
  const [walkInSplitMpesaAmount, setWalkInSplitMpesaAmount] = useState("");
  const [walkInCounterOrderId, setWalkInCounterOrderId] = useState<string | null>(null);
  const [walkInPhone, setWalkInPhone] = useState("");
  const [walkInProductId, setWalkInProductId] = useState("");
  const [walkInItems, setWalkInItems] = useState<Record<string, number>>({});
  const [walkInCustomItems, setWalkInCustomItems] = useState<Array<{ description: string; quantity: string; unitPrice: string }>>([{ description: "", quantity: "1", unitPrice: "" }]);
  const [walkInSending, setWalkInSending] = useState(false);
  const [walkInEmailSending, setWalkInEmailSending] = useState(false);
  const updateOrderStatus = useServerFn(updateShopOrderStatus);
  const sendShopReminder = useServerFn(sendShopCollectionReminder);
  const sendPrintReminder = useServerFn(sendPrintCollectionReminder);
  const fetchAdminOrders = useServerFn(getAdminShopOrders);
  const fetchLoyaltySummary = useServerFn(getAdminLoyaltySummary);
  const fetchPrintOrders = useServerFn(getAdminPrintOrders);
  const savePrintOrder = useServerFn(updatePrintOrder);
  const createWalkInPayment = useServerFn(createWalkInSale);
  const sendWalkInReceiptEmail = useServerFn(emailWalkInReceipt);
  const recordInvoicePayment = useServerFn(recordWalkInInvoicePayment);
  const fetchWalkInCounterStatus = useServerFn(getWalkInCounterStatus);

  const role = useQuery({
    queryKey: ["is-admin"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data } = await supabase.rpc("has_role", { _user_id: u.user!.id, _role: "admin" });
      return !!data;
    },
  });
  const products = useQuery({
    queryKey: ["admin-products"],
    enabled: role.data === true,
    queryFn: async () => (await supabase.from("products").select("*").order("created_at", { ascending: false })).data as Product[],
  });
  const enquiries = useQuery({
    queryKey: ["admin-enquiries"],
    enabled: role.data === true,
    refetchInterval: 30_000,
    queryFn: async () => (await supabase.from("enquiries").select("*").order("created_at", { ascending: false })).data ?? [],
  });
  const printOrders = useQuery({
    queryKey: ["admin-print-orders"],
    enabled: role.data === true,
    refetchInterval: 30_000,
    queryFn: () => fetchPrintOrders(),
  });
  const orders = useQuery({
    queryKey: ["admin-orders"],
    enabled: role.data === true,
    refetchInterval: 30_000,
    queryFn: () => fetchAdminOrders(),
  });
  const counterStatus = useQuery({
    queryKey: ["walk-in-counter-status", walkInCounterOrderId],
    enabled: role.data === true && Boolean(walkInCounterOrderId),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return 2500;
      if (data.status === "pending_payment") return 2500;
      // Keep the counter view fresh briefly after the 60-second timeout so a late,
      // verified Safaricom callback can update the sale without a manual page refresh.
      if (data.payment?.result_code === 4999 && Date.now() - new Date(data.created_at).getTime() < 5 * 60_000) return 10_000;
      return false;
    },
    queryFn: () => fetchWalkInCounterStatus({ data: { orderId: walkInCounterOrderId! } }),
  });
  useEffect(() => {
    if (counterStatus.data?.status !== "payment_failed" || counterStatus.data?.payment?.status !== "failed") return;
    const reason = counterStatus.data.payment.result_description || "Safaricom did not complete the payment.";
    toast.error(`M-PESA payment not completed: ${reason}`);
  }, [counterStatus.data?.status, counterStatus.data?.payment?.status, counterStatus.data?.payment?.result_description]);

  const loyaltyCustomers = useQuery({
    queryKey: ["admin-loyalty-summary"],
    enabled: role.data === true,
    refetchInterval: 60_000,
    queryFn: () => fetchLoyaltySummary(),
  });
  const reviews = useQuery({
    queryKey: ["admin-product-reviews"],
    enabled: role.data === true,
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("product_reviews").select("id,product_id,customer_name,customer_email,customer_phone,rating,review_text,status,verified_purchase,created_at,products(name)").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });

  const newOrderCount = (orders.data ?? []).filter((o) => o.status === "paid").length;
  const incompleteCheckoutCount = (orders.data ?? []).filter((o) => o.status === "pending_payment").length;
  const newEnquiryCount = (enquiries.data ?? []).filter((q) => q.kind !== "print_order" && q.status === "new").length;
  const newPrintOrderCount = (printOrders.data ?? []).filter((q) => q.print_status === "received").length;
  const pendingReviewCount = (reviews.data ?? []).filter((review) => review.status === "pending").length;
  const visibleReviews = (reviews.data ?? []).filter((review) => review.status === reviewFilter);
  async function moderateReview(id: string, status: "approved" | "rejected") {
    const { error } = await supabase.from("product_reviews").update({ status }).eq("id", id);
    if (error) { toast.error("Could not update this review."); return; }
    toast.success(status === "approved" ? "Review published." : "Review rejected.");
    await qc.invalidateQueries({ queryKey: ["admin-product-reviews"] });
    await qc.invalidateQueries({ queryKey: ["product-reviews"] });
  }
  const paidOrders = (orders.data ?? []).filter((o) => ["paid", "processing", "ready_for_collection", "ready_for_dispatch", "shipped", "delivered", "completed"].includes(o.status));
  const salesRevenue = paidOrders.reduce((sum, o) => sum + Number(o.amount_kes ?? 0), 0);
  const averageOrderValue = paidOrders.length ? Math.round(salesRevenue / paidOrders.length) : 0;
  const customerOrderCounts = new Map<string, number>();
  for (const order of paidOrders) {
    const key = String(order.customer_email ?? order.customer_phone ?? "").trim().toLowerCase();
    if (key) customerOrderCounts.set(key, (customerOrderCounts.get(key) ?? 0) + 1);
  }
  const repeatCustomerCount = [...customerOrderCounts.values()].filter((count) => count > 1).length;
  const bestSellers = new Map<string, { quantity: number; revenue: number }>();
  for (const order of paidOrders) {
    const lines = (Array.isArray(order.items) ? order.items : []) as Array<{ name?: unknown; quantity?: unknown; unit_price_kes?: unknown } | null>;
    for (const line of lines) {
      if (!line) continue;
      const name = String(line.name ?? "Product");
      const quantity = Number(line.quantity ?? 0);
      const revenue = Number(line.unit_price_kes ?? 0) * quantity;
      const current = bestSellers.get(name) ?? { quantity: 0, revenue: 0 };
      bestSellers.set(name, { quantity: current.quantity + quantity, revenue: current.revenue + revenue });
    }
  }
  const topProducts = [...bestSellers.entries()].sort((a, b) => b[1].quantity - a[1].quantity).slice(0, 5);

  useEffect(() => {
    const values = new Set<string>();
    const addProductImages = (product: any) => {
      if (product?.image_url) values.add(String(product.image_url));
      for (const value of Object.values(product?.colour_images ?? {})) if (typeof value === "string") values.add(value);
      for (const images of Object.values(product?.variant_images ?? {})) {
        if (images && typeof images === "object") {
          for (const value of Object.values(images as Record<string, unknown>)) if (typeof value === "string") values.add(value);
        }
      }
    };
    for (const product of products.data ?? []) addProductImages(product);
    let active = true;
    const objectUrls: string[] = [];
    void Promise.all([...values].map(async (value) => {
      const requestUrl = productImageRequestUrl(value);
      if (!requestUrl || requestUrl === value) return [value, value] as const;
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return [value, ""] as const;
      const response = await fetch(requestUrl, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      if (!response.ok) return [value, ""] as const;
      const objectUrl = URL.createObjectURL(await response.blob());
      objectUrls.push(objectUrl);
      return [value, objectUrl] as const;
    })).then((entries) => {
      if (active) setAdminImageUrls(Object.fromEntries(entries.filter(([, url]) => Boolean(url))));
      else objectUrls.forEach((url) => URL.revokeObjectURL(url));
    });
    return () => { active = false; objectUrls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [products.data]);

  // Print deposits are entered and saved by an admin; there is no automated print-payment
  // transaction field yet. Count only positive recorded deposits, never the full quotation.
  const recordedPrintDeposits = (printOrders.data ?? []).filter((order: any) =>
    Number(order.deposit_kes ?? 0) > 0 && order.print_status !== "cancelled"
  );
  const printDepositRevenue = recordedPrintDeposits.reduce((sum: number, order: any) => sum + Number(order.deposit_kes ?? 0), 0);
  const shopRevenue = salesRevenue;
  const allRecordedRevenue = shopRevenue + printDepositRevenue;
  const salesRangeStart = new Date();
  if (salesRange === "7d") salesRangeStart.setDate(salesRangeStart.getDate() - 6);
  else if (salesRange === "30d") salesRangeStart.setDate(salesRangeStart.getDate() - 29);
  else salesRangeStart.setDate(1);
  salesRangeStart.setHours(0, 0, 0, 0);
  const chartDays: { key: string; label: string; revenue: number; orders: number; printing: number }[] = [];
  const dayCount = salesRange === "7d" ? 7 : salesRange === "30d" ? 30 : new Date().getDate();
  for (let offset = dayCount - 1; offset >= 0; offset--) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - offset);
    if (salesRange === "month" && date.getMonth() !== new Date().getMonth()) continue;
    const key = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
    chartDays.push({ key, label: salesRange === "30d" ? date.toLocaleDateString("en-KE", { day: "numeric", month: "short" }) : date.toLocaleDateString("en-KE", { weekday: "short", day: "numeric" }), revenue: 0, orders: 0, printing: 0 });
  }
  const dayMap = new Map(chartDays.map((day) => [day.key, day]));
  for (const order of paidOrders) {
    const date = new Date(order.created_at);
    const key = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
    const day = dayMap.get(key);
    if (day) { day.revenue += Number(order.amount_kes ?? 0); day.orders += 1; }
  }
  for (const order of recordedPrintDeposits as any[]) {
    const date = new Date(order.print_updated_at || order.created_at);
    const key = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
    const day = dayMap.get(key);
    if (day) { day.revenue += Number(order.deposit_kes ?? 0); day.printing += Number(order.deposit_kes ?? 0); }
  }
  const salesCategoryData = [
    { name: "Phone accessories", value: shopRevenue },
    { name: "Printing deposits", value: printDepositRevenue },
  ];
  const weekdayTotals = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((name) => ({ name, revenue: 0 }));
  const hourTotals = Array.from({ length: 24 }, (_, hour) => ({ hour: String(hour).padStart(2, "0") + ":00", revenue: 0 }));
  for (const order of paidOrders) {
    const date = new Date(order.created_at);
    const key = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
    if (dayMap.has(key)) {
      const weekday = weekdayTotals[date.getDay()];
      const hour = hourTotals[date.getHours()];
      if (weekday) weekday.revenue += Number(order.amount_kes ?? 0);
      if (hour) hour.revenue += Number(order.amount_kes ?? 0);
    }
  }
  for (const order of recordedPrintDeposits as any[]) {
    const date = new Date(order.print_updated_at || order.created_at);
    const key = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
    if (dayMap.has(key)) {
      const weekday = weekdayTotals[date.getDay()];
      const hour = hourTotals[date.getHours()];
      if (weekday) weekday.revenue += Number(order.deposit_kes ?? 0);
      if (hour) hour.revenue += Number(order.deposit_kes ?? 0);
    }
  }
  const peakHours = hourTotals.filter((item) => item.revenue > 0);


  useEffect(() => {
    if (role.data !== true) return;
    const channel = supabase.channel("admin-dashboard-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, () => {
        void qc.invalidateQueries({ queryKey: ["admin-orders"] });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, (payload) => {
        void qc.invalidateQueries({ queryKey: ["admin-orders"] });
        if (payload.new?.["status"] === "paid" && payload.old?.["status"] !== "paid") {
          toast.info("A paid shop order is ready to pack.");
        }
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "product_reviews" }, () => {
        void qc.invalidateQueries({ queryKey: ["admin-product-reviews"] });
        toast.info("A new product review is waiting for moderation.");
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "enquiries" }, () => {
        void qc.invalidateQueries({ queryKey: ["admin-enquiries"] });
        toast.info("A new customer enquiry has arrived.");
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [role.data, qc]);

  async function sendWalkInPayment() {
    const items = Object.entries(walkInItems).map(([id, quantity]) => ({ id, quantity }));
    const discountKes = Number(walkInDiscount || 0);
    const customItems = walkInCustomItems.map((item) => ({
      description: item.description.trim(),
      quantity: Number(item.quantity),
      unitPriceKes: Number(item.unitPrice),
    }));
    const customSubtotal = customItems.reduce((sum, item) => sum + item.quantity * item.unitPriceKes, 0);
    if (!Number.isSafeInteger(discountKes) || discountKes < 0) { toast.error("Enter a valid discount amount."); return; }
    if (!walkInIssueInvoice && (walkInPaymentMethod === "mpesa" || walkInPaymentMethod === "split") && !walkInPhone.trim()) { toast.error("Enter the customer's M-PESA phone number."); return; }
    if (!walkInIssueInvoice && walkInPaymentMethod === "direct_till" && walkInTillReference.trim().length < 4) { toast.error("Enter the M-PESA transaction code after confirming the Till payment."); return; }
    if (walkInMode === "products" && items.length === 0) { toast.error("Add at least one in-stock product."); return; }
    if (walkInMode === "custom" && (customItems.length === 0 || customItems.some((item) => !item.description || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 10000 || !Number.isSafeInteger(item.unitPriceKes) || item.unitPriceKes < 1 || item.unitPriceKes > 250000) || !Number.isSafeInteger(customSubtotal) || customSubtotal < 1 || customSubtotal > 250000)) { toast.error("Enter a description, quantity and valid unit price for every item. The subtotal must not exceed KES 250,000."); return; }
    const subtotal = walkInMode === "products"
      ? items.reduce((sum, item) => sum + Number((products.data ?? []).find((p) => p.id === item.id)?.price ?? 0) * item.quantity, 0)
      : customSubtotal;
    if (discountKes >= subtotal && discountKes > 0) { toast.error("Discount must be less than the subtotal."); return; }
    const totalToCollect = subtotal - discountKes;
    const splitMpesaAmount = Number(walkInSplitMpesaAmount);
    if (!walkInIssueInvoice && walkInPaymentMethod === "split" && (!Number.isSafeInteger(splitMpesaAmount) || splitMpesaAmount < 1 || splitMpesaAmount >= totalToCollect)) { toast.error("Enter an M-PESA amount that is at least KES 1 and less than the total. The balance will be cash."); return; }
    setWalkInSending(true);
    try {
      const result = await createWalkInPayment({ data: {
        customerName: walkInName.trim() || "Walk-in Customer",
        issueInvoice: walkInIssueInvoice,
        companyName: walkInCompanyName.trim() || undefined,
        kraPin: walkInKraPin.trim() || undefined,
        contactPerson: walkInContactPerson.trim() || undefined,
        billingEmail: walkInBillingEmail.trim() || undefined,
        billingAddress: walkInBillingAddress.trim() || undefined,
        phone: walkInPhone.trim() || undefined,
        mode: walkInMode, paymentMethod: walkInPaymentMethod, discountKes,
        ...(walkInPaymentMethod === "split" ? { mpesaAmountKes: splitMpesaAmount } : {}),
        ...(walkInPaymentMethod === "direct_till" ? { tillReference: walkInTillReference.trim() } : {}),
        items,
        ...(walkInMode === "custom" ? { customItems } : {}),
      } });
      setWalkInCounterOrderId(result.orderId);
      toast.success(result.issuedInvoice ? "Proforma invoice issued. Payment is still pending." : result.status === "paid" ? "Sale recorded as paid." : walkInPaymentMethod === "split" ? `Split recorded: ${formatKES(splitMpesaAmount)} by M-PESA and ${formatKES(totalToCollect - splitMpesaAmount)} cash. Waiting for M-PESA confirmation.` : "M-PESA prompt sent. Waiting for customer PIN.");
      await qc.invalidateQueries({ queryKey: ["admin-orders"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create the walk-in sale.");
    } finally { setWalkInSending(false); }
  }


  async function emailWalkInSaleReceipt() {
    if (!walkInCounterOrderId) return;
    setWalkInEmailSending(true);
    try {
      const result = await sendWalkInReceiptEmail({ data: { orderId: walkInCounterOrderId } });
      toast.success(`Receipt sent to ${result.email}`);
      await counterStatus.refetch();
      await qc.invalidateQueries({ queryKey: ["admin-orders"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not email the receipt.");
    } finally { setWalkInEmailSending(false); }
  }

  async function markWalkInInvoicePaid() {
    if (!walkInCounterOrderId) return;
    if (invoicePaymentMethod === "direct_till" && invoicePaymentReference.trim().length < 4) { toast.error("Enter the M-PESA Till transaction code."); return; }
    setRecordingInvoicePayment(true);
    try {
      await recordInvoicePayment({ data: { orderId: walkInCounterOrderId, paymentMethod: invoicePaymentMethod, ...(invoicePaymentMethod === "direct_till" ? { tillReference: invoicePaymentReference.trim() } : {}) } });
      toast.success("Invoice payment recorded against the existing order.");
      setInvoicePaymentReference("");
      await qc.invalidateQueries({ queryKey: ["admin-orders"] });
      await counterStatus.refetch();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not record invoice payment."); }
    finally { setRecordingInvoicePayment(false); }
  }
  async function recordPendingWalkInInvoice(orderId: string) {
    if (ordersInvoiceMethod === "direct_till" && ordersInvoiceReference.trim().length < 4) {
      toast.error("Enter the M-PESA Till transaction code.");
      return;
    }
    setOrdersInvoiceSaving(true);
    try {
      await recordInvoicePayment({ data: {
        orderId,
        paymentMethod: ordersInvoiceMethod,
        ...(ordersInvoiceMethod === "direct_till" ? { tillReference: ordersInvoiceReference.trim() } : {}),
      } });
      toast.success("Invoice payment recorded. Opening the counter receipt.");
      setOrdersInvoiceTarget(null);
      setOrdersInvoiceReference("");
      await qc.invalidateQueries({ queryKey: ["admin-orders"] });
      setWalkInCounterOrderId(orderId);
      setTab("walkin");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not record invoice payment.");
      await qc.invalidateQueries({ queryKey: ["admin-orders"] });
    } finally {
      setOrdersInvoiceSaving(false);
    }
  }

  function resetWalkInCounter() {
    setWalkInCounterOrderId(null);
    setWalkInName(""); setWalkInPhone(""); setWalkInItems({}); setWalkInCustomItems([{ description: "", quantity: "1", unitPrice: "" }]);
    setWalkInIssueInvoice(false); setWalkInCompanyName(""); setWalkInKraPin(""); setWalkInContactPerson(""); setWalkInBillingEmail(""); setWalkInBillingAddress("");
    setWalkInDiscount("0"); setWalkInTillReference(""); setWalkInSplitMpesaAmount("");
    setWalkInPaymentMethod("mpesa"); setWalkInProductId(""); setWalkInMode("products");
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  }

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    const fd = new FormData(e.currentTarget);
    let image_url = productImageStoragePath(editing?.image_url) ?? editing?.image_url ?? null;
    const file = fd.get("image") as File | null;
    if (file && file.size > 0) {
      const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9.]/g, "")}`;
      const up = await supabase.storage.from("product-images").upload(path, file);
      if (up.error) { toast.error(up.error.message); return; }
      image_url = path;
    }
    const variantImages: Record<string, Record<string, string>> = Object.fromEntries(
      Object.entries(editing?.variant_images ?? {}).map(([model, images]) => [model, Object.fromEntries(Object.entries(images).map(([colour, value]) => [colour, productImageStoragePath(value) ?? value]))]),
    );
    for (const [key, variantFile] of Object.entries(variantImageFiles)) {
      const [model, colour] = JSON.parse(key) as [string, string];
      const path = `variants/${crypto.randomUUID()}-${variantFile.name.replace(/[^a-zA-Z0-9.]/g, "")}`;
      const uploaded = await supabase.storage.from("product-images").upload(path, variantFile, { upsert: false });
      if (uploaded.error) { toast.error(`Could not upload ${model} ${colour}: ${uploaded.error.message}`); return; }
      variantImages[model] = { ...(variantImages[model] ?? {}), [colour]: path };
    }
    const priceRaw = String(fd.get("price") ?? "").trim();
    const row = {
      name: String(fd.get("name")).trim(),
      description: String(fd.get("description") ?? "").trim() || null,
      category: String(fd.get("category")),
      price: priceRaw ? Number(priceRaw) : null,
      in_stock: fd.get("in_stock") === "on",
      active: fd.get("active") === "on",
      image_url,
      compatible_models: String(fd.get("compatible_models") ?? "").split(/[\n,]/).map((value) => value.trim()).filter(Boolean),
      available_colours: String(fd.get("available_colours") ?? "").split(/[\n,]/).map((value) => value.trim()).filter(Boolean),
      model_colours: Object.fromEntries((editing.compatible_models ?? []).map((model) => [model, editing.model_colours?.[model] ?? editing.available_colours ?? []])),
      colour_images: Object.fromEntries(String(fd.get("colour_images") ?? "").split("\n").map((line) => line.split("|").map((part) => part.trim())).filter((parts) => parts.length >= 2 && parts[0] && parts.slice(1).join("|")) .map((parts) => [parts[0], parts.slice(1).join("|")])) ,
      variant_images: variantImages,
    };
    if (!row.name) { toast.error("Name is required"); return; }
    const res = editing?.id
      ? await supabase.from("products").update(row).eq("id", editing.id)
      : await supabase.from("products").insert(row);
    if (res.error) { toast.error(res.error.message); return; }
    toast.success("Saved");
    setEditing(null);
    setVariantImageFiles({});
    qc.invalidateQueries();
  }

  async function toggleProductStock(product: Product) {
    setStockSaving(product.id);
    const { error } = await supabase.from("products").update({ in_stock: !product.in_stock }).eq("id", product.id);
    setStockSaving(null);
    if (error) { toast.error("Could not update stock. " + error.message); return; }
    toast.success(product.in_stock ? "Product marked out of stock." : "Product marked in stock.");
    await qc.invalidateQueries({ queryKey: ["admin-products"] });
    await qc.invalidateQueries({ queryKey: ["products", "public"] });
  }

  async function saveInlinePrice(product: Product) {
    const raw = priceDrafts[product.id];
    if (raw === undefined) return;
    const price = raw.trim() === "" ? null : Number(raw);
    if (price !== null && (!Number.isSafeInteger(price) || price < 0)) { toast.error("Enter a valid whole-number price in KES."); return; }
    const { error } = await supabase.from("products").update({ price }).eq("id", product.id);
    if (error) { toast.error("Could not update price. " + error.message); return; }
    setPriceDrafts((current) => { const next = { ...current }; delete next[product.id]; return next; });
    toast.success("Product price updated.");
    await qc.invalidateQueries({ queryKey: ["admin-products"] });
    await qc.invalidateQueries({ queryKey: ["products", "public"] });
  }

  async function del(id: string) {
    if (!confirm("Delete this product?")) return;
    await supabase.from("products").delete().eq("id", id);
    qc.invalidateQueries();
  }

  async function applyOrderStatus(id: string, status: string, cancellation?: { reason: string; refundStatus: string; refundReference?: string }) {
    try {
      const result = await updateOrderStatus({ data: { orderId: id, status: status as "paid" | "processing" | "ready_for_collection" | "ready_for_dispatch" | "shipped" | "delivered" | "completed" | "cancelled", ...(cancellation ? { cancellation } : {}) } });
      toast.success(result.emailSent ? "Order updated and customer emailed" : result.updated ? "Order updated; no customer email was sent" : "No change");
      await qc.invalidateQueries({ queryKey: ["admin-orders"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update order status");
    }
  }

  async function confirmCancellation() {
    if (!cancellationTarget) return;
    setCancellationSaving(true);
    await applyOrderStatus(cancellationTarget.id, "cancelled", {
      reason: cancellationReason,
      refundStatus: refundChoice,
      ...(refundReference.trim() ? { refundReference: refundReference.trim() } : {}),
    });
    setCancellationSaving(false);
    setCancellationTarget(null);
    setRefundReference("");
    setCancellationReason("customer_request");
    setRefundChoice("pending");
  }

  async function setStatus(id: string, status: string) {
    await supabase.from("enquiries").update({ status }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-enquiries"] });
  }

  if (role.isLoading) return <p className="container-site py-20">Loading…</p>;
  if (!role.data)
    return (
      <section className="container-site py-20">
        <h1 className="text-2xl font-bold">No admin access</h1>
        <p className="mt-2 text-muted-foreground">This account isn't an administrator.</p>
        <Button className="mt-6" variant="outline" onClick={signOut}>Sign out</Button>
      </section>
    );

  return (
    <section className="admin-shell min-h-screen bg-background text-foreground">
      <div className="admin-layout mx-auto min-h-screen max-w-[1600px]">
        <aside className="admin-sidebar flex flex-col bg-[#000000] px-5 py-7 text-white">
          <div className="admin-brand-header flex flex-col items-start gap-3 border-b border-white/10 pb-6">
            <a href="https://www.ngaratech.co.ke/" aria-label="Ngara Tech Hub home" className="inline-flex max-w-full items-baseline whitespace-nowrap text-[21px] font-extrabold leading-tight tracking-[-0.055em] text-white no-underline">
              Ngara Tech Hub<span className="text-[#4AB1EC]">.</span>
            </a>
            <div className="flex max-w-full flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full border border-[#4AB1EC]/35 bg-[#4AB1EC]/10 px-2.5 py-1 text-[9px] font-extrabold tracking-[0.12em] text-[#75C9F7]">ADMIN WORKSPACE</span>
              <span className="text-[10px] font-medium text-white/55">Store management</span>
            </div>
          </div>
          <p className="mb-3 mt-8 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">Workspace</p>
          <nav className="admin-nav flex gap-1.5 overflow-x-auto pb-2 md:grid md:overflow-visible md:pb-0" aria-label="Admin navigation">
            {([
              ["analytics", "Sales insights", "↗"],
              ["reviews", "Product reviews", "★"],
              ["loyalty", "Ngara Rewards", "✦"],
              ["bundles", "Product bundles", "▣"],
              ["products", "Products", "▦"],
              ["orders", "Orders", "▤"],
              ["walkin", "Walk-in checkout", "↗"],
              ["print", "Print orders", "▧"],
              ["enquiries", "Enquiries", "✉"],
              ["privacy", "Privacy requests", "⚿"],
            ] as const).map(([key, label, glyph]) => (
              <button key={key} type="button" aria-current={tab === key ? "page" : undefined} onClick={() => setTab(key)} className={`flex items-center justify-between rounded-xl px-3.5 py-3 text-left text-sm font-semibold transition-colors ${tab === key ? "bg-[#4AB1EC] text-[#000000] shadow-lg shadow-black/10" : "text-white/70 hover:bg-card/10 hover:text-white"}`}>
                <span className="flex items-center gap-3"><span className="w-5 text-center text-base">{glyph}</span>{label}</span>
                {key === "orders" && newOrderCount > 0 && <span className="rounded-full bg-card px-2 py-0.5 text-[10px] font-bold text-[#000000]">{newOrderCount}</span>}
                {key === "print" && newPrintOrderCount > 0 && <span className="rounded-full bg-card px-2 py-0.5 text-[10px] font-bold text-[#000000]">{newPrintOrderCount}</span>}
                {key === "reviews" && pendingReviewCount > 0 && <span className="rounded-full bg-card px-2 py-0.5 text-[10px] font-bold text-[#000000]">{pendingReviewCount}</span>}
                {key === "enquiries" && newEnquiryCount > 0 && <span className="rounded-full bg-[#DDF3FF] px-2 py-0.5 text-[10px] font-bold text-[#000000]">{newEnquiryCount}</span>}
              </button>
            ))}
          </nav>
          <div className="mt-auto hidden rounded-2xl border border-white/10 bg-card/[0.06] p-4 lg:block">
            <p className="text-xs font-bold text-white">Ngara Tech Hub</p>
            <p className="mt-1 text-[11px] leading-relaxed text-white/55">Phone accessories & print services in Nairobi.</p>
            <a href="https://www.ngaratech.co.ke/shop" target="_blank" rel="noreferrer" className="mt-3 inline-flex text-xs font-semibold text-[#4AB1EC] hover:text-white">View online shop ↗</a>
          </div>
        </aside>
        <main className="admin-main min-w-0 px-4 py-6 sm:px-7 lg:px-9 lg:py-8">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-5 shadow-sm sm:px-7">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#4AB1EC]">Ngara Tech Hub</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Admin dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your shop activity and customer requests at a glance.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Button type="button" size="icon" variant="outline" className="relative" onClick={() => setNotificationsOpen((v) => !v)} aria-label={`Open notifications, ${newOrderCount + newEnquiryCount + pendingReviewCount} alerts`}>
              <Bell className="h-5 w-5" />
              {(newOrderCount + newEnquiryCount + pendingReviewCount) > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">{newOrderCount + newEnquiryCount + pendingReviewCount}</span>}
            </Button>
            {notificationsOpen && <div className="absolute right-0 z-30 mt-2 w-[min(360px,calc(100vw-2rem))] rounded-xl border bg-background p-3 shadow-xl">
              <div className="mb-2 flex items-center justify-between"><p className="font-bold">Needs attention</p><button type="button" className="text-xs text-primary" onClick={() => { setNotificationsOpen(false); setTab("orders"); }}>View orders</button></div>
              {newOrderCount + newEnquiryCount + pendingReviewCount === 0 ? <p className="py-4 text-sm text-muted-foreground">You're all caught up.</p> : <ul className="space-y-2">
                {newOrderCount > 0 && <li className="rounded-lg bg-primary/5 p-3"><p className="text-sm font-semibold">{newOrderCount} paid order(s) to pack</p><button type="button" className="mt-1 text-xs font-semibold text-primary" onClick={() => { setNotificationsOpen(false); setOrderOverviewFilter("new"); setTab("orders"); }}>Review orders</button></li>}
                {newEnquiryCount > 0 && <li className="rounded-lg bg-primary/5 p-3"><p className="text-sm font-semibold">{newEnquiryCount} new customer enquiry(ies)</p><button type="button" className="mt-1 text-xs font-semibold text-primary" onClick={() => { setNotificationsOpen(false); setTab("enquiries"); setEFilter("new"); }}>Read enquiries</button></li>}
                {pendingReviewCount > 0 && <li className="rounded-lg bg-primary/5 p-3"><p className="text-sm font-semibold">{pendingReviewCount} product review(s) awaiting approval</p><button type="button" className="mt-1 text-xs font-semibold text-primary" onClick={() => { setNotificationsOpen(false); setTab("reviews"); setReviewFilter("pending"); }}>Moderate reviews</button></li>}
              </ul>}
            </div>}
          </div>
          <details className="relative">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-muted"><span className="hidden sm:inline">Account</span><ChevronDown className="h-4 w-4" /></summary>
            <div className="absolute right-0 z-30 mt-2 w-40 rounded-xl border bg-background p-2 shadow-xl">
              <button type="button" onClick={signOut} className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-destructive hover:bg-destructive/10">Sign out</button>
            </div>
          </details>
        </div>
      </div>
      {tab === "walkin" ? (
        <section className="mt-8 max-w-none space-y-5">
          {walkInCounterOrderId ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h2 className="text-xl font-bold">Counter sale summary</h2><p className="text-sm text-muted-foreground">Reference NTH-WI-{walkInCounterOrderId.slice(0, 8).toUpperCase()}</p></div>
                <Button type="button" variant="outline" onClick={() => void counterStatus.refetch()}>Refresh payment</Button>
              </div>
              {counterStatus.isLoading ? <div className="rounded-xl border p-6 text-sm text-muted-foreground">Loading sale details…</div> : counterStatus.data ? (
                <>
                  <div className={`rounded-xl border p-5 ${counterStatus.data.paid ? "border-emerald-500/40 bg-emerald-500/5" : "border-amber-500/40 bg-amber-500/5"}`}>
                    <p className="text-lg font-bold">{counterStatus.data.paid ? "✓ Payment received" : counterStatus.data.status === "payment_failed" || counterStatus.data.status === "cancelled" ? "Payment not completed" : !counterStatus.data.payment_method ? "Proforma invoice issued — payment pending" : "Waiting for customer to enter PIN…"}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{counterStatus.data.customer_phone || "No phone recorded"} · {formatKES(counterStatus.data.amount_kes)}</p>
                    {counterStatus.data.status === "payment_failed" && <div role="alert" className="mt-3 rounded-lg border border-amber-600/40 bg-amber-500/10 p-3 text-sm">
                      <p className="font-semibold text-amber-800 dark:text-amber-300">Safaricom response: {counterStatus.data.payment?.result_description || "Payment was not completed."}</p>
                      <p className="mt-1 text-muted-foreground">No payment has been confirmed. Ask the customer whether they want to retry or pay using Till 3393370 or cash. Confirm receipt before recording a manual payment.</p>
                    </div>}
                    {counterStatus.data.paid && <p className="mt-2 text-sm font-semibold">{counterStatus.data.payment?.mpesa_receipt_number ? `M-PESA Code: ${counterStatus.data.payment.mpesa_receipt_number}` : counterStatus.data.payment_reference ? `Till Reference: ${counterStatus.data.payment_reference}` : `Payment method: ${String(counterStatus.data.payment_method ?? "cash").replaceAll("_", " ")}`}</p>}
                    {!counterStatus.data.paid && <p className="mt-2 text-xs text-muted-foreground">This screen checks payment status automatically. Do not release goods until payment is confirmed.</p>}
                  </div>
                  <div className="rounded-xl border bg-card p-4">
                    <div className="mb-3 flex items-center justify-between"><h3 className="font-bold">Sale receipt</h3><span className="text-xs text-muted-foreground">{new Date(counterStatus.data.created_at).toLocaleString("en-KE")}</span></div>
                    <div className="space-y-2">
                      {(Array.isArray(counterStatus.data.items) ? counterStatus.data.items : []).map((item: any, index: number) => <div key={item.product_id ?? index} className="flex justify-between gap-3 text-sm"><span>{item.name} × {item.quantity}</span><span className="shrink-0">{formatKES(Number(item.unit_price_kes) * Number(item.quantity))}</span></div>)}
                    </div>
                    <div className="mt-3 space-y-1 border-t pt-3 text-sm">
                      <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatKES((Array.isArray(counterStatus.data.items) ? counterStatus.data.items : []).reduce((sum: number, item: any) => sum + Number(item.unit_price_kes) * Number(item.quantity), 0))}</span></div>
                      {Number(counterStatus.data.discount_kes) > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>−{formatKES(counterStatus.data.discount_kes)}</span></div>}
                      <div className="flex justify-between text-base font-extrabold"><span>Total</span><span>{formatKES(counterStatus.data.amount_kes)}</span></div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {counterStatus.data.invoicePdfUrl && <Button asChild variant="outline"><a href={counterStatus.data.invoicePdfUrl} target="_blank" rel="noreferrer">View / Print Invoice</a></Button>}
                    {!counterStatus.data.paid && counterStatus.data.customer_phone && counterStatus.data.invoicePdfUrl && <Button type="button" variant="outline" onClick={() => { const msg = "NGARA TECH HUB — PROFORMA INVOICE\nAmount due: " + formatKES(counterStatus.data.amount_kes) + "\nInvoice: " + counterStatus.data.invoicePdfUrl + "\nPay via M-PESA Till 3393370 using the invoice reference."; window.open("https://wa.me/" + String(counterStatus.data.customer_phone).replace(/\\D/g, "") + "?text=" + encodeURIComponent(msg), "_blank", "noopener,noreferrer"); }}>Send Invoice via WhatsApp</Button>}
                    {!counterStatus.data.paid && !counterStatus.data.payment_method && counterStatus.data.status === "pending_payment" && <div className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
                      <div className="grid gap-1"><Label htmlFor="invoice-payment-method">Payment received by</Label><select id="invoice-payment-method" value={invoicePaymentMethod} onChange={(event) => setInvoicePaymentMethod(event.target.value as "cash" | "direct_till")} className="h-9 rounded-md border bg-background px-2 text-sm"><option value="direct_till">M-PESA Till 3393370</option><option value="cash">Cash</option></select></div>
                      {invoicePaymentMethod === "direct_till" && <div className="grid min-w-40 flex-1 gap-1"><Label htmlFor="invoice-payment-reference">Till transaction code</Label><Input id="invoice-payment-reference" value={invoicePaymentReference} onChange={(event) => setInvoicePaymentReference(event.target.value.toUpperCase())} placeholder="M-PESA code" maxLength={40} /></div>}
                      <Button type="button" disabled={recordingInvoicePayment} onClick={() => void markWalkInInvoicePaid()}>{recordingInvoicePayment ? "Saving…" : "Mark invoice paid"}</Button>
                    </div>}
                    {counterStatus.data.paid && counterStatus.data.receiptPdfUrl && <Button asChild><a href={counterStatus.data.receiptPdfUrl} target="_blank" rel="noreferrer">View / Print PDF Receipt</a></Button>}
                    {counterStatus.data.paid && counterStatus.data.receiptThermalPdfUrl && <Button asChild variant="outline"><a href={counterStatus.data.receiptThermalPdfUrl} target="_blank" rel="noreferrer">80mm Counter Slip</a></Button>}
                    {counterStatus.data.paid && counterStatus.data.customer_phone && <Button type="button" variant="outline" onClick={() => {
                      const lines = (Array.isArray(counterStatus.data.items) ? counterStatus.data.items : []).map((item: any) => `• ${item.name} × ${item.quantity}: ${formatKES(Number(item.unit_price_kes) * Number(item.quantity))}`);
                      const message = [`NGARA TECH HUB — PAYMENT RECEIPT`, `Reference: NTH-WI-${walkInCounterOrderId.slice(0, 8).toUpperCase()}`, ...lines, `Discount: ${formatKES(counterStatus.data.discount_kes)}`, `TOTAL PAID: ${formatKES(counterStatus.data.amount_kes)}`, `Payment: ${String(counterStatus.data.payment_method ?? "M-PESA").replaceAll("_", " ").toUpperCase()}`, counterStatus.data.payment?.mpesa_receipt_number ? `M-PESA Code: ${counterStatus.data.payment.mpesa_receipt_number}` : counterStatus.data.payment_reference ? `Till Ref: ${counterStatus.data.payment_reference}` : "", counterStatus.data.receiptPdfUrl ? `PDF receipt: ${counterStatus.data.receiptPdfUrl}` : "", "Thank you for shopping with Ngara Tech Hub."].filter(Boolean).join("\n");
                      window.open(`https://wa.me/${String(counterStatus.data.customer_phone).replace(/\D/g, "")}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
                    }}>Send Receipt via WhatsApp</Button>}
                    {counterStatus.data.paid && <div className="flex w-full flex-wrap items-end gap-2 rounded-lg border bg-muted/20 p-3">
                      <div className="grid min-w-0 flex-1 gap-1"><Label htmlFor="walkin-receipt-email">Email receipt to customer</Label><Input id="walkin-receipt-email" type="email" autoComplete="email" maxLength={254} value={counterStatus.data.customer_email || ""} readOnly placeholder="No email saved on this sale" /></div>
                      <Button type="button" disabled={walkInEmailSending || !counterStatus.data.customer_email} onClick={() => void emailWalkInSaleReceipt()}>{walkInEmailSending ? "Sending…" : "✉ Email Receipt"}</Button>
                    </div>}
                  </div>
                  <Button type="button" className="w-full sm:w-auto" onClick={resetWalkInCounter}>Next Customer</Button>
                </>
              ) : <div className="rounded-xl border p-5 text-sm text-muted-foreground">Could not load this counter sale. Refresh to try again.</div>}
            </div>
          ) : (
            <>
              <div><h2 className="text-xl font-bold">Walk-in Quick Checkout</h2><p className="mt-1 text-sm text-muted-foreground">Fast counter sales for accessories, printing and other services. Customer name is optional.</p></div>
              <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(360px,2fr)]">
                <div className="min-w-0 space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">Build sale</h3>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Walk-in sale type">
                <Button type="button" variant={walkInMode === "products" ? "default" : "outline"} onClick={() => setWalkInMode("products")}>Shop products</Button>
                <Button type="button" variant={walkInMode === "custom" ? "default" : "outline"} onClick={() => setWalkInMode("custom")}>Custom amount</Button>
              </div>
              {walkInMode === "products" ? (
                <div className="space-y-3 rounded-xl border bg-card p-4">
                  <div className="grid gap-1.5"><Label htmlFor="walkin-product">Add product from inventory</Label><select id="walkin-product" value={walkInProductId} onChange={(event) => setWalkInProductId(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm"><option value="">Choose an in-stock product</option>{(products.data ?? []).filter((product) => product.active && product.in_stock && product.price != null && Number(product.price) > 0).map((product) => <option key={product.id} value={product.id}>{product.name} · {formatKES(Number(product.price))}</option>)}</select></div>
                  <Button type="button" variant="outline" disabled={!walkInProductId} onClick={() => { setWalkInItems((current) => ({ ...current, [walkInProductId]: Math.min(50, (current[walkInProductId] ?? 0) + 1) })); setWalkInProductId(""); }}>Add to sale</Button>
                  <div className="divide-y rounded-lg border">
                    {Object.entries(walkInItems).map(([id, quantity]) => { const product = (products.data ?? []).find((item) => item.id === id); if (!product) return null; return <div key={id} className="flex flex-wrap items-center justify-between gap-3 p-3"><div className="min-w-0"><p className="text-sm font-semibold">{product.name}</p><p className="text-xs text-muted-foreground">{formatKES(Number(product.price ?? 0))} each</p></div><div className="flex items-center gap-2"><Button type="button" size="icon" variant="outline" aria-label={"Decrease " + product.name} onClick={() => setWalkInItems((current) => { const next = { ...current }; if ((next[id] ?? 0) <= 1) delete next[id]; else next[id] = (next[id] ?? 1) - 1; return next; })}>−</Button><span className="w-6 text-center text-sm font-semibold">{quantity}</span><Button type="button" size="icon" variant="outline" aria-label={"Increase " + product.name} disabled={quantity >= 50} onClick={() => setWalkInItems((current) => ({ ...current, [id]: Math.min(50, (current[id] ?? 0) + 1) }))}>+</Button><span className="w-24 text-right text-sm font-bold">{formatKES(Number(product.price ?? 0) * quantity)}</span></div></div>; })}
                    {Object.keys(walkInItems).length === 0 && <p className="p-4 text-sm text-muted-foreground">No products added yet.</p>}
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border bg-card p-4">
                  <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-muted-foreground">
                    <span className="col-span-5">Description</span><span className="col-span-2">Qty</span><span className="col-span-2">Unit price</span><span className="col-span-3 text-right">Row total</span>
                  </div>
                  {walkInCustomItems.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 items-end gap-2">
                      <div className="col-span-5 grid gap-1"><Label htmlFor={`walkin-custom-description-${index}`} className="sr-only">Description</Label><Input id={`walkin-custom-description-${index}`} value={item.description} onChange={(event) => setWalkInCustomItems((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, description: event.target.value } : row))} placeholder="e.g. A5 flyers" maxLength={160} /></div>
                      <div className="col-span-2 grid gap-1"><Label htmlFor={`walkin-custom-qty-${index}`} className="sr-only">Quantity</Label><Input id={`walkin-custom-qty-${index}`} type="number" min="1" max="10000" step="1" inputMode="numeric" value={item.quantity} onChange={(event) => setWalkInCustomItems((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, quantity: event.target.value } : row))} /></div>
                      <div className="col-span-2 grid gap-1"><Label htmlFor={`walkin-custom-price-${index}`} className="sr-only">Unit price</Label><Input id={`walkin-custom-price-${index}`} type="number" min="1" max="250000" step="1" inputMode="numeric" value={item.unitPrice} onChange={(event) => setWalkInCustomItems((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, unitPrice: event.target.value } : row))} placeholder="KES" /></div>
                      <div className="col-span-3 flex items-center justify-end gap-1 pb-2 text-right text-xs sm:text-sm font-bold tabular-nums">{formatKES(Math.max(0, Number(item.quantity || 0) * Number(item.unitPrice || 0)))}{walkInCustomItems.length > 1 && <Button type="button" size="icon" variant="ghost" aria-label="Remove item" onClick={() => setWalkInCustomItems((current) => current.filter((_, rowIndex) => rowIndex !== index))}>×</Button>}</div>
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={() => setWalkInCustomItems((current) => [...current, { description: "", quantity: "1", unitPrice: "" }])}>+ Add another item</Button>
                  <div className="flex justify-end border-t pt-3 text-sm font-bold">Custom subtotal: {formatKES(walkInCustomItems.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0))}</div>
                </div>
              )}
                </div>
                <aside className="min-w-0 space-y-4 xl:sticky xl:top-5">
                  <div className="rounded-xl border bg-card p-4">
                    <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted-foreground">Customer</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="grid gap-1.5"><Label htmlFor="walkin-customer-name">Customer name (optional)</Label><Input id="walkin-customer-name" value={walkInName} onChange={(event) => setWalkInName(event.target.value)} placeholder="Walk-in Customer" maxLength={100} /></div>
                      <div className="grid gap-1.5"><Label htmlFor="walkin-customer-phone">{walkInPaymentMethod === "mpesa" || walkInPaymentMethod === "split" ? "M-PESA phone number (required)" : "Customer WhatsApp / phone (optional)"}</Label><Input id="walkin-customer-phone" value={walkInPhone} onChange={(event) => setWalkInPhone(event.target.value)} placeholder="07XX XXX XXX" inputMode="tel" maxLength={16} /></div>
                      <div className="grid gap-1.5 sm:col-span-2"><Label htmlFor="walkin-billing-email">Customer email (optional)</Label><Input id="walkin-billing-email" type="email" autoComplete="email" value={walkInBillingEmail} onChange={(event) => setWalkInBillingEmail(event.target.value)} maxLength={254} placeholder="client@example.com" /></div>
                    </div>
                  </div>
              <div className="rounded-xl border bg-card p-4 space-y-3">
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" checked={walkInIssueInvoice} onChange={(event) => setWalkInIssueInvoice(event.target.checked)} />
                  Issue proforma invoice (payment pending)
                </label>
                <p className="text-xs text-muted-foreground">Creates an order and secure A4 invoice without charging the customer or marking the sale as paid.</p>
                {walkInIssueInvoice && <div className="grid gap-3 sm:grid-cols-2">
                  <div className="grid gap-1.5"><Label htmlFor="walkin-company">Company / Institution (optional)</Label><Input id="walkin-company" value={walkInCompanyName} onChange={(event) => setWalkInCompanyName(event.target.value)} maxLength={160} placeholder="Company, school or NGO" /></div>
                  <div className="grid gap-1.5"><Label htmlFor="walkin-kra">KRA PIN (optional)</Label><Input id="walkin-kra" value={walkInKraPin} onChange={(event) => setWalkInKraPin(event.target.value.toUpperCase())} maxLength={20} placeholder="PXXXXXXXXX" /></div>
                  <div className="grid gap-1.5"><Label htmlFor="walkin-contact">Contact person (optional)</Label><Input id="walkin-contact" value={walkInContactPerson} onChange={(event) => setWalkInContactPerson(event.target.value)} maxLength={100} /></div>
                  
                  <div className="grid gap-1.5 sm:col-span-2"><Label htmlFor="walkin-billing-address">Billing address (optional)</Label><Input id="walkin-billing-address" value={walkInBillingAddress} onChange={(event) => setWalkInBillingAddress(event.target.value)} maxLength={300} /></div>
                </div>}
              </div>
              <div className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2">
                <div className="grid gap-1.5"><Label htmlFor="walkin-discount">Discount (KES)</Label><Input id="walkin-discount" type="number" min="0" max="250000" step="1" inputMode="numeric" value={walkInDiscount} onChange={(event) => setWalkInDiscount(event.target.value)} /></div>
                <div className="flex flex-col justify-end text-sm"><span className="text-muted-foreground">Total to collect</span><strong className="text-2xl">{formatKES(Math.max(0, (walkInMode === "products" ? Object.entries(walkInItems).reduce((sum, [id, qty]) => sum + Number((products.data ?? []).find((p) => p.id === id)?.price ?? 0) * qty, 0) : walkInCustomItems.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0)) - Number(walkInDiscount || 0)))}</strong></div>
              </div>
              <div className="space-y-3 rounded-xl border bg-card p-4">
                <p className="font-semibold">Payment method</p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant={walkInPaymentMethod === "mpesa" ? "default" : "outline"} onClick={() => setWalkInPaymentMethod("mpesa")}>M-PESA STK Push</Button>
                  <Button type="button" variant={walkInPaymentMethod === "cash" ? "default" : "outline"} onClick={() => setWalkInPaymentMethod("cash")}>Cash</Button>
                  <Button type="button" variant={walkInPaymentMethod === "direct_till" ? "default" : "outline"} onClick={() => setWalkInPaymentMethod("direct_till")}>Direct Till · 3393370</Button>
                  <Button type="button" variant={walkInPaymentMethod === "split" ? "default" : "outline"} onClick={() => setWalkInPaymentMethod("split")}>Split · M-PESA + Cash</Button>
                </div>
                {walkInPaymentMethod === "split" && <div className="grid gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3"><div className="grid gap-1.5"><Label htmlFor="walkin-split-mpesa">M-PESA portion (KES)</Label><Input id="walkin-split-mpesa" type="number" min="1" max="249999" step="1" inputMode="numeric" value={walkInSplitMpesaAmount} onChange={(event) => setWalkInSplitMpesaAmount(event.target.value)} placeholder="Amount to request by STK Push" /></div><div className="flex justify-between text-sm"><span className="text-muted-foreground">Cash balance</span><strong>{formatKES(Math.max(0, (walkInMode === "products" ? Object.entries(walkInItems).reduce((sum, [id, qty]) => sum + Number((products.data ?? []).find((p) => p.id === id)?.price ?? 0) * qty, 0) : walkInCustomItems.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0)) - Number(walkInDiscount || 0) - Number(walkInSplitMpesaAmount || 0)))}</strong></div><p className="text-xs text-muted-foreground">Cash is recorded at the counter immediately. The sale becomes paid only after Safaricom confirms the M-PESA portion.</p></div>}
                {walkInPaymentMethod === "direct_till" && <div className="grid gap-1.5"><Label htmlFor="walkin-till-reference">M-PESA transaction code</Label><Input id="walkin-till-reference" value={walkInTillReference} onChange={(event) => setWalkInTillReference(event.target.value.toUpperCase())} placeholder="e.g. SHG5492KLA" maxLength={40} /><p className="text-xs text-muted-foreground">Confirm the payment in your M-PESA Till statement before recording this sale as paid.</p></div>}
                {(walkInPaymentMethod === "mpesa" || walkInPaymentMethod === "split") && <p className="text-xs text-muted-foreground">An STK Push will be sent to the customer's phone. The sale remains pending until Safaricom verifies payment.</p>}
                {walkInPaymentMethod === "cash" && <p className="text-xs text-muted-foreground">Record cash received at the counter. The sale will be marked paid immediately.</p>}
                <Button className="w-full sm:w-auto" disabled={walkInSending || (walkInMode === "products" ? Object.keys(walkInItems).length === 0 : walkInCustomItems.length === 0 || walkInCustomItems.some((item) => !item.description.trim() || !item.quantity || !item.unitPrice))} onClick={() => void sendWalkInPayment()}>{walkInSending ? "Processing…" : walkInIssueInvoice ? "Issue Proforma Invoice" : walkInPaymentMethod === "mpesa" ? "Send M-PESA Prompt" : walkInPaymentMethod === "split" ? "Send Split Payment Prompt" : "Record Paid Sale"}</Button>
              </div>
                </aside>
              </div>
            </>
          )}
        </section>
      ) : tab === "orders" ? (
        <div className="mt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div><h2 className="text-xl font-bold">Shop orders</h2><p className="text-sm text-muted-foreground">Customer details, payment and fulfilment progress.</p></div>
            <Button size="sm" variant="outline" onClick={() => qc.invalidateQueries({ queryKey: ["admin-orders"] })}>Refresh orders</Button>
          </div>
          <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-2" role="group" aria-label="Quick filter shop orders">
            {([
              ["all", "All", (orders.data ?? []).length],
              ["new", "Paid · To pack", newOrderCount],
              ["incomplete", "Incomplete checkouts", incompleteCheckoutCount],
              ["processing", "Processing", (orders.data ?? []).filter((o) => o.status === "processing").length],
              ["collection", "Ready for Pickup", (orders.data ?? []).filter((o) => o.status === "ready_for_collection").length],
              ["completed", "Completed", (orders.data ?? []).filter((o) => o.status === "completed").length],
            ] as const).map(([value, label, count]) => (
              <Button key={value} type="button" size="sm" className="shrink-0" variant={orderOverviewFilter === value ? "default" : "outline"} onClick={() => setOrderOverviewFilter(value)}>{label} ({count})</Button>
            ))}
          </div>
          <div className="mb-4"><Input value={orderSearch} onChange={(e) => setOrderSearch(e.target.value)} placeholder="Find by customer, phone, order ID or M-PESA code" aria-label="Search orders by customer, phone, order ID or M-PESA code" /></div>
          <div className="mb-5 grid gap-3 rounded-lg border bg-secondary/30 p-4 sm:grid-cols-2">
            <div><p className="font-semibold">Order fulfilment</p><p className="mt-1 text-sm text-muted-foreground">Once payment is confirmed, update pickup orders through Processing → Ready for collection. For deliveries, use Processing → Ready for dispatch → Shipped → Delivered.</p></div>
            <div><p className="font-semibold">WhatsApp contact</p><p className="mt-1 text-sm text-muted-foreground">Use the WhatsApp button on an order to contact the customer directly. You can contact customers even while payment is pending.</p></div>
          </div>
          {orderOverviewFilter !== "all" && <div className="mb-3 flex items-center justify-between rounded-lg border bg-primary/5 px-3 py-2 text-sm"><span>Showing: <strong>{({ new: "Paid orders to pack", incomplete: "Incomplete checkouts", completed: "Completed", cancelled: "Cancelled", refunds: "Refunds pending", processing: "Processing", collection: "Ready for collection", dispatch: "Ready for dispatch" } as const)[orderOverviewFilter]}</strong></span><button type="button" className="text-primary underline underline-offset-2" onClick={() => setOrderOverviewFilter("all")}>Clear filter</button></div>}
          <ul className="divide-y rounded-lg border">
            {(orders.data ?? []).filter((o) => { const payment = o as typeof o & { mpesa_receipt_number?: string; mpesa_receipt?: string; checkout_request_id?: string }; return JSON.stringify([o.customer_name, o.customer_phone, o.id, (o as any).company_name, (o as any).kra_pin, payment.mpesa_receipt_number, payment.mpesa_receipt, payment.checkout_request_id]).toLowerCase().includes(orderSearch.trim().toLowerCase()) && (orderOverviewFilter === "all" || (orderOverviewFilter === "new" && o.status === "paid") || (orderOverviewFilter === "incomplete" && o.status === "pending_payment") || (orderOverviewFilter === "completed" && o.status === "completed") || (orderOverviewFilter === "cancelled" && o.status === "cancelled") || (orderOverviewFilter === "refunds" && o.status === "cancelled" && o.refund_status === "pending") || (orderOverviewFilter === "processing" && o.status === "processing") || (orderOverviewFilter === "collection" && o.status === "ready_for_collection") || (orderOverviewFilter === "dispatch" && o.status === "ready_for_dispatch")); }).map((o) => {
              const paid = ["paid", "processing", "ready_for_collection", "ready_for_dispatch", "shipped", "delivered", "completed"].includes(o.status);
              const items = Array.isArray(o.items) ? o.items : [];
              const phone = String(o.customer_phone ?? "").replace(/\D/g, "").replace(/^0/, "254");
              return <li key={o.id} className={`p-4 transition-colors sm:p-5 ${["pending_payment", "paid"].includes(o.status) ? "bg-primary/[0.035]" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-3"><div>
                  <p className="font-semibold">{o.customer_name || "Customer"} <span className="text-xs font-normal text-muted-foreground">· {String(o.id).slice(0, 8).toUpperCase()}</span>{(o as any).etims_requested && <span className="ml-2 inline-flex rounded-full border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 align-middle text-[10px] font-bold uppercase text-sky-700 dark:text-sky-300">eTIMS Requested</span>}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{o.customer_phone || "No phone"}{o.customer_email ? " · " + o.customer_email : ""} · {o.created_at ? new Date(o.created_at).toLocaleString() : "Date unavailable"}</p>
                  {((o as any).mpesa_receipt_number || (o as any).mpesa_receipt) && <p className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">M-PESA receipt: {String((o as any).mpesa_receipt_number || (o as any).mpesa_receipt)}</p>}
                </div><div className="text-right"><p className="font-bold">{formatKES(o.amount_kes)}</p><span className="mt-1 inline-flex rounded-full bg-secondary px-2 py-1 text-xs font-semibold">{String(o.status ?? "unknown").replaceAll("_", " ")}</span></div></div>
                <div className="mt-3 text-sm"><p className="font-medium">Items</p><ul className="mt-1 list-inside list-disc text-muted-foreground">{items.map((item: any, index: number) => <li key={item.product_id ?? index}>{item.name ?? "Product"} × {item.quantity ?? 1} — {formatKES(item.unit_price_kes)}{item.phone_model && <span className="ml-1 font-medium text-foreground">· Model: {item.phone_model}</span>}{item.colour && <span className="ml-1 font-medium text-foreground">· Colour: {item.colour}</span>}{item.print_details?.selected && <span className="ml-1 block text-xs text-foreground">{Object.entries(item.print_details.selected).map(([key, value]) => `${key}: ${String(value)}`).join(" · ")}</span>}{item.print_details?.artwork === "design" && <span className="ml-1 block text-xs font-semibold text-brand">Design assistance requested</span>}{Array.isArray(item.print_details?.documents) && <span className="ml-1 block text-xs text-foreground">Documents: {item.print_details.documents.map((doc: any) => `${doc.pages} pages × ${doc.copies} copies`).join(", ")}</span>}</li>)}</ul>
                {items.some((item: any) => Array.isArray(item.print_details?.attachments) && item.print_details.attachments.length > 0) && <div className="mt-3 rounded-lg border bg-muted/30 p-3"><p className="text-xs font-semibold">Print artwork attached to this paid/pending order</p><div className="mt-2 flex flex-wrap gap-2">{items.flatMap((item: any) => (Array.isArray(item.print_details?.attachments) ? item.print_details.attachments.map((file: any) => ({ file, itemName: item.name })) : [])).map(({ file, itemName }: any) => <Button key={file.path} size="sm" variant="outline" onClick={async () => { const preview = window.open("about:blank", "_blank"); if (!preview) { toast.error("Allow pop-ups to open this attachment"); return; } try { const { data: sessionData } = await supabase.auth.getSession(); const accessToken = sessionData.session?.access_token; if (!accessToken) throw new Error("Your admin session has expired"); const response = await fetch("/api/admin/print-files?path=" + encodeURIComponent(file.path), { headers: { Authorization: "Bearer " + accessToken } }); if (!response.ok) throw new Error("Attachment access was denied"); const blob = await response.blob(); const objectUrl = URL.createObjectURL(blob); preview.location.href = objectUrl; window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000); } catch (cause) { preview.close(); toast.error(cause instanceof Error ? cause.message : "Could not open attachment"); } }}>{file.name || itemName || "Download print file"}</Button>)}</div></div>}
                {(o as any).etims_requested === true && (o as any).company_name && (o as any).kra_pin && <div className="mt-3 rounded-lg border border-sky-500/30 bg-sky-500/5 p-3 text-sm"><p className="font-semibold text-sky-800 dark:text-sky-200">eTIMS invoice requested — verify details and issue manually via KRA eTIMS.</p><p className="mt-1">Company: {(o as any).company_name}</p><p>KRA PIN: {(o as any).kra_pin}</p></div>}
                <p className="mt-2 text-xs text-muted-foreground">Fulfilment: {o.fulfilment_method === "delivery" ? (o.delivery_method === "matatu_parcel" ? "Matatu Stage Parcel · " + (o.parcel_destination ?? "Stage not recorded") + " · " + (o.parcel_service ?? "SACCO not recorded") : "Direct Doorstep Rider · " + (getDeliveryArea(o.delivery_zone ?? undefined)?.label ?? o.delivery_zone ?? "Zone not recorded") + " · " + (o.delivery_address ?? "Address not supplied")) + " · Fee: " + formatKES(Number(o.delivery_fee_kes ?? 0)) + (o.delivery_fee_waived ? " (waived)" : "") : "Store pickup"}</p>
                {o.status === "cancelled" && <div className="mt-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs"><p className="font-semibold text-destructive">Cancelled order · Payment remains recorded separately</p><p className="mt-1">Refund: {String(o.refund_status ?? "Not recorded").replaceAll("_", " ")}</p>{o.cancellation_reason && <p>Reason: {String(o.cancellation_reason).replaceAll("_", " ")}</p>}{o.refund_reference && <p>Refund reference: {o.refund_reference}</p>}{o.refunded_at && <p>Refund recorded: {new Date(o.refunded_at).toLocaleString()}</p>}</div>}{o.status === "completed" && <div className="mt-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs"><p className="font-semibold text-emerald-700">Order completed</p>{o.completed_at && <p className="mt-1">Completed: {new Date(o.completed_at).toLocaleString()}</p>}</div>}</div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {paid ? (o.status === "completed" ? <p className="text-xs font-medium text-emerald-700">Fulfilment complete — this order has been marked as completed.</p> : <><Label className="text-xs">Fulfilment status</Label>
                    <select value={o.status} onChange={(e) => { const nextStatus = e.target.value; if (nextStatus === "cancelled") { setCancellationTarget(o); setRefundChoice(paid ? "pending" : "not_required"); } else { void applyOrderStatus(o.id, nextStatus); } }} className="h-9 rounded-md border bg-background px-3 text-sm">
                      {(o.fulfilment_method === "delivery" ? ["paid", "processing", "ready_for_dispatch", "shipped", "delivered", ...(o.status === "delivered" ? ["completed"] : []), "cancelled"] : ["paid", "processing", "ready_for_collection", "delivered", ...(o.status === "delivered" ? ["completed"] : []), "cancelled"]).map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}
                    </select></>) : <p className="text-xs text-muted-foreground">Payment is not confirmed. Fulfilment status updates are available after payment confirmation.</p>}
                  {!paid && o.status === "pending_payment" && items.some((item: any) => String(item?.sale_type ?? "").startsWith("walk_in")) && (
                    <div className="mt-3 w-full rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                      {ordersInvoiceTarget === o.id ? (
                        <div className="grid gap-3 sm:grid-cols-[minmax(150px,0.8fr)_minmax(180px,1fr)_auto] sm:items-end">
                          <div className="grid gap-1">
                            <Label htmlFor={`orders-invoice-method-${o.id}`}>Payment received by</Label>
                            <select id={`orders-invoice-method-${o.id}`} value={ordersInvoiceMethod} onChange={(event) => setOrdersInvoiceMethod(event.target.value as "cash" | "direct_till")} className="h-9 rounded-md border bg-background px-3 text-sm">
                              <option value="direct_till">M-PESA Till 3393370</option>
                              <option value="cash">Cash</option>
                            </select>
                          </div>
                          {ordersInvoiceMethod === "direct_till" && <div className="grid gap-1">
                            <Label htmlFor={`orders-invoice-reference-${o.id}`}>M-PESA transaction code</Label>
                            <Input id={`orders-invoice-reference-${o.id}`} value={ordersInvoiceReference} onChange={(event) => setOrdersInvoiceReference(event.target.value.toUpperCase())} placeholder="e.g. QGH7..." maxLength={40} />
                          </div>}
                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" disabled={ordersInvoiceSaving} onClick={() => void recordPendingWalkInInvoice(o.id)}>{ordersInvoiceSaving ? "Recording…" : "Confirm payment"}</Button>
                            <Button size="sm" variant="outline" disabled={ordersInvoiceSaving} onClick={() => { setOrdersInvoiceTarget(null); setOrdersInvoiceReference(""); }}>Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs text-muted-foreground">Walk-in proforma invoice · payment pending</p>
                          <Button size="sm" onClick={() => { setOrdersInvoiceTarget(o.id); setOrdersInvoiceMethod("direct_till"); setOrdersInvoiceReference(""); }}>Record Invoice Payment</Button>
                        </div>
                      )}
                    </div>
                  )}
                  {paid && o.status !== "completed" && o.status !== "cancelled" && <div className="flex flex-wrap gap-2">
                    {o.fulfilment_method === "delivery" && ["paid", "processing"].includes(o.status) && <Button size="sm" onClick={() => void applyOrderStatus(o.id, "ready_for_dispatch")}>Ready for Dispatch</Button>}
                    {o.fulfilment_method !== "delivery" && ["paid", "processing"].includes(o.status) && <Button size="sm" onClick={() => void applyOrderStatus(o.id, "ready_for_collection")}>Ready for Collection</Button>}
                    {o.fulfilment_method === "delivery" && o.status === "ready_for_dispatch" && <Button size="sm" onClick={() => void applyOrderStatus(o.id, "shipped")}>Mark Dispatched</Button>}
                    {o.fulfilment_method === "delivery" && o.status === "shipped" && <Button size="sm" onClick={() => void applyOrderStatus(o.id, "delivered")}>Mark Delivered</Button>}
                    {o.fulfilment_method !== "delivery" && o.status === "ready_for_collection" && <Button size="sm" onClick={() => void applyOrderStatus(o.id, "delivered")}>Handed Over</Button>}
                    {o.status === "delivered" && <Button size="sm" onClick={() => void applyOrderStatus(o.id, "completed")}>Mark Completed</Button>}
                  </div>}
                  {o.status === "ready_for_collection" && o.customer_email && !o.collection_reminder_sent_at && <Button size="sm" variant="outline" onClick={async () => { try { const result = await sendShopReminder({ data: { orderId: o.id } }); if (result.sent) toast.success("Collection reminder email sent."); else toast.warning("Email was suppressed; use WhatsApp."); await qc.invalidateQueries({ queryKey: ["admin-orders"] }); } catch (error) { toast.error(error instanceof Error ? error.message : "Could not send reminder."); } }}>Send Pickup Reminder Email</Button>}
                  {phone && <a href={"https://wa.me/" + phone + "?text=" + encodeURIComponent(o.fulfilment_method === "delivery" ? "Hello " + (o.customer_name || "there") + ", this is Ngara Tech Hub regarding order " + String(o.id).slice(0, 8).toUpperCase() + ".\nItems: " + items.map((item: any) => (item.name ?? "Product") + " × " + (item.quantity ?? 1)).join(", ") + (o.delivery_method === "matatu_parcel" ? "\nMatatu parcel destination: " + (o.parcel_destination ?? o.delivery_address ?? "Not supplied") + "\nPreferred SACCO / service: " + (o.parcel_service ?? "Not supplied") + "\nParcel fee paid online: " + formatKES(Number(o.delivery_fee_kes ?? 200)) + "\nWe will message you when the parcel is ready for stage collection." : "\nDelivery zone: " + (getDeliveryArea(o.delivery_zone ?? undefined)?.label ?? o.delivery_zone ?? "Not recorded") + "\nDelivery address: " + (o.delivery_address ?? "Not supplied") + "\nOrder total: " + formatKES(o.amount_kes) + "\nPlease coordinate the doorstep handoff and estimated delivery time.") : "Hello " + (o.customer_name || "there") + ", " + (o.status === "ready_for_collection" ? "your order at Ngara Tech Hub is packed and ready for collection." : o.status === "ready_for_dispatch" || o.status === "shipped" ? "your order is being prepared for dispatch. We will coordinate delivery with you." : "this is Ngara Tech Hub regarding your order " + String(o.id).slice(0, 8).toUpperCase() + "."))} target="_blank" rel="noreferrer" className="inline-flex rounded-md bg-whatsapp px-3 py-2 text-xs font-semibold text-whatsapp-foreground">{o.fulfilment_method === "delivery" ? "Confirm Delivery on WhatsApp" : o.status === "ready_for_collection" ? "Notify Ready on WhatsApp" : o.status === "ready_for_dispatch" || o.status === "shipped" ? "Send Dispatch Update" : "Contact on WhatsApp"}</a>}
                </div>
              </li>;
            })}
            {cancellationTarget && <li className="list-none border-t bg-background p-4 sm:p-5">
              <div className="mx-auto max-w-xl rounded-xl border border-destructive/30 bg-card p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3"><div><p className="text-lg font-bold">Confirm order cancellation</p><p className="mt-1 text-sm text-muted-foreground">Order {String(cancellationTarget.id).slice(0, 8).toUpperCase()} · {formatKES(cancellationTarget.amount_kes)}</p></div><span className="rounded-full bg-destructive/10 px-2 py-1 text-xs font-semibold text-destructive">Cannot be undone here</span></div>
                <p className="mt-3 rounded-lg bg-secondary/60 p-3 text-sm">Cancelling stops fulfilment. It does <strong>not</strong> reverse the M-Pesa payment or automatically send money back to the customer.</p>
                <div className="mt-4 grid gap-3">
                  <div className="grid gap-1.5"><Label>Reason for cancellation</Label><select value={cancellationReason} onChange={(e) => setCancellationReason(e.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm"><option value="customer_request">Customer requested cancellation</option><option value="item_unavailable">Product unavailable</option><option value="payment_or_order_issue">Payment or order issue</option><option value="other">Other</option></select></div>
                  <div className="grid gap-1.5"><Label>Refund handling</Label><select value={refundChoice} onChange={(e) => setRefundChoice(e.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm"><option value="pending">Refund pending — money still owed</option><option value="completed">Refund completed — money already returned</option><option value="not_required">No refund agreed / required</option></select></div>
                  {refundChoice === "completed" && <div className="grid gap-1.5"><Label>Refund transaction reference (optional)</Label><Input value={refundReference} onChange={(e) => setRefundReference(e.target.value)} placeholder="Enter M-Pesa refund reference" maxLength={120} /></div>}
                  <p className="text-xs text-muted-foreground">Only select “Refund completed” after you have actually sent and verified the refund.</p>
                  <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" disabled={cancellationSaving} onClick={() => setCancellationTarget(null)}>Go back</Button><Button type="button" variant="destructive" disabled={cancellationSaving} onClick={() => void confirmCancellation()}>{cancellationSaving ? "Cancelling…" : "Confirm cancellation"}</Button></div>
                </div>
              </div>
            </li>}
            {orders.isError && <li className="p-6 text-sm text-destructive">Could not load shop orders: {orders.error instanceof Error ? orders.error.message : "Please refresh and try again."}</li>}
            {orders.data?.length === 0 && !orders.isError && <li className="p-6 text-sm text-muted-foreground">No shop orders yet.</li>}
            {orders.data && orders.data.length > 0 && !orders.data.some((o) => orderOverviewFilter === "all" || (orderOverviewFilter === "new" && ["pending_payment", "paid"].includes(o.status)) || (orderOverviewFilter === "completed" && o.status === "completed") || (orderOverviewFilter === "cancelled" && o.status === "cancelled") || (orderOverviewFilter === "refunds" && o.status === "cancelled" && o.refund_status === "pending") || (orderOverviewFilter === "processing" && o.status === "processing") || (orderOverviewFilter === "collection" && o.status === "ready_for_collection") || (orderOverviewFilter === "dispatch" && o.status === "ready_for_dispatch")) && <li className="p-6 text-sm text-muted-foreground">No orders match this overview filter.</li>}
          </ul>
        </div>
      ) : tab === "print" ? (
        <section className="mt-8 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="text-xl font-bold">Print orders</h2><p className="mt-1 text-sm text-muted-foreground">Review customer requirements and artwork, prepare quotations, record deposits and update production progress. These are separate from Shop checkout orders.</p></div>
            <Button size="sm" variant="outline" onClick={() => qc.invalidateQueries({ queryKey: ["admin-print-orders"] })}>Refresh print orders</Button>
          </div>
          {(printOrders.data ?? []).map((order: any) => {
            const edit = printEdits[order.id] ?? { quote: order.quote_kes == null ? "" : String(order.quote_kes), deposit: String(order.deposit_kes ?? 0), email: String(order.email ?? "") };
            const statuses = ["received","reviewing","quoted","awaiting_deposit","approved","in_production","tape_binding","ready_for_collection","completed","cancelled"];
            const phone = String(order.phone ?? "").replace(/\D/g, "").replace(/^0/, "254");
            return <article key={order.id} className={"rounded-xl border bg-card p-5 shadow-sm " + (order.print_status === "received" ? "border-l-4 border-l-primary" : "")}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="font-semibold">{order.name} <span className="ml-2 text-xs font-normal text-muted-foreground">· {order.print_reference}</span></p><p className="mt-1 text-xs text-muted-foreground">{order.phone} · {order.email} · {new Date(order.created_at).toLocaleString("en-KE")}</p><p className="mt-1 text-sm font-medium">{order.service}</p></div>
                <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold capitalize text-foreground">{String(order.print_status ?? "received").replaceAll("_", " ")}</span>
              </div>
              <p className="mt-4 whitespace-pre-wrap rounded-lg bg-muted/40 p-3 text-sm">{order.message}</p>
              {Array.isArray(order.attachments) && order.attachments.length > 0 && <div className="mt-3 flex flex-wrap gap-2"><p className="w-full text-xs font-semibold text-muted-foreground">Uploaded artwork & documents</p>{order.attachments.map((file: any, index: number) => <Button key={file.path ?? index} size="sm" variant="outline" onClick={async () => { const preview = window.open("about:blank", "_blank"); if (!preview) { toast.error("Allow pop-ups to open this attachment"); return; } try { const { data: sessionData } = await supabase.auth.getSession(); const accessToken = sessionData.session?.access_token; if (!accessToken) throw new Error("Your admin session has expired"); const response = await fetch("/api/admin/print-files?path=" + encodeURIComponent(file.path), { headers: { Authorization: "Bearer " + accessToken } }); if (!response.ok) throw new Error("Attachment access was denied"); const blob = await response.blob(); const objectUrl = URL.createObjectURL(blob); preview.location.href = objectUrl; window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000); } catch (cause) { preview.close(); toast.error(cause instanceof Error ? cause.message : "Could not open attachment"); } }}>{file.name || "Print attachment"}</Button>)}</div>}
              <div className="mt-5 grid gap-3 rounded-lg border bg-muted/40 p-4 md:grid-cols-3">
                <div className="grid gap-1.5"><Label htmlFor={"print-status-" + order.id}>Production status</Label><select id={"print-status-" + order.id} defaultValue={order.print_status ?? "received"} className="h-10 rounded-md border bg-background px-3 text-sm">{statuses.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select></div>
                <div className="grid gap-1.5"><Label htmlFor={"print-email-" + order.id}>Customer email for updates</Label><Input id={"print-email-" + order.id} type="email" maxLength={255} autoComplete="email" value={edit.email} onChange={(e) => setPrintEdits((old) => ({ ...old, [order.id]: { ...edit, email: e.target.value } }))} placeholder="client@example.com" /></div>
                <div className="grid gap-1.5"><Label htmlFor={"print-quote-" + order.id}>Quotation (KES)</Label><Input id={"print-quote-" + order.id} type="number" min="0" step="1" value={edit.quote} onChange={(e) => setPrintEdits((old) => ({ ...old, [order.id]: { ...edit, quote: e.target.value } }))} placeholder="Not quoted yet" /></div>
                <div className="grid gap-1.5"><Label htmlFor={"print-deposit-" + order.id}>Deposit recorded (KES)</Label><Input id={"print-deposit-" + order.id} type="number" min="0" step="1" value={edit.deposit} onChange={(e) => setPrintEdits((old) => ({ ...old, [order.id]: { ...edit, deposit: e.target.value } }))} /></div>
                <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">{order.quote_kes == null ? "No quotation sent" : "Balance: " + formatKES(Math.max(0, Number(order.quote_kes) - Number(order.deposit_kes ?? 0)))} · Last updated {new Date(order.print_updated_at || order.created_at).toLocaleString("en-KE")}</p>
                  <Button size="sm" onClick={async () => { const status = (document.getElementById("print-status-" + order.id) as HTMLSelectElement | null)?.value ?? "received"; const quoteKes = edit.quote.trim() === "" ? null : Number(edit.quote); const depositKes = Number(edit.deposit || 0); if ((quoteKes !== null && (!Number.isSafeInteger(quoteKes) || quoteKes < 0)) || !Number.isSafeInteger(depositKes) || depositKes < 0 || (quoteKes === null && depositKes > 0) || (quoteKes !== null && depositKes > quoteKes)) { toast.error("Enter a valid quotation and a deposit that does not exceed it."); return; } try { const email = edit.email.trim(); if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast.error("Enter a valid customer email address."); return; } const result = await savePrintOrder({ data: { id: order.id, status: status as "received" | "reviewing" | "quoted" | "awaiting_deposit" | "approved" | "in_production" | "tape_binding" | "ready_for_collection" | "completed" | "cancelled", quoteKes, depositKes, email: email || null } }); if (status === "ready_for_collection") { if (result.customerEmailSent) toast.success("Print order updated. Ready-for-collection email sent to the customer."); else if (!order.email) toast.success("Print order updated. No customer email was provided."); else toast.warning("Print order updated, but the customer email could not be sent. Check the email configuration/logs."); } else toast.success("Print order updated."); await qc.invalidateQueries({ queryKey: ["admin-print-orders"] }); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not update print order."); } }}>Save status & quotation</Button>
                </div>
              </div>
              {order.print_status === "ready_for_collection" && order.email && !order.collection_reminder_sent_at && <Button size="sm" variant="outline" onClick={async () => { try { const result = await sendPrintReminder({ data: { id: order.id } }); if (result.sent) toast.success("Collection reminder email sent."); else toast.warning("Email was suppressed; use WhatsApp."); await qc.invalidateQueries({ queryKey: ["admin-print-orders"] }); } catch (error) { toast.error(error instanceof Error ? error.message : "Could not send reminder."); } }}>Send Pickup Reminder Email</Button>}
              {phone && <div className="mt-3 flex flex-wrap gap-2"><a href={"https://wa.me/" + phone + "?text=" + encodeURIComponent("Hello " + order.name + ", this is Ngara Tech Hub regarding print order " + order.print_reference + ".")} target="_blank" rel="noreferrer" className="inline-flex rounded-md bg-whatsapp px-3 py-2 text-xs font-semibold text-whatsapp-foreground">Contact on WhatsApp</a>{order.print_status === "ready_for_collection" && <a href={"https://wa.me/" + phone + "?text=" + encodeURIComponent("Hello " + order.name + ", your print job is ready for collection!\n\nReference: " + order.print_reference + "\nService: " + order.service + "\n" + (order.quote_kes != null ? "Quoted total: " + formatKES(Number(order.quote_kes)) + "\nDeposit recorded: " + formatKES(Number(order.deposit_kes ?? 0)) + "\nBalance: " + formatKES(Math.max(0, Number(order.quote_kes) - Number(order.deposit_kes ?? 0))) + "\n" : "") + "\nPlease collect it from Ngara Tech Hub, Highlands Plaza, Ngara (opposite Qwetu Parklands). Kindly share your reference when you arrive. Thank you!")} target="_blank" rel="noreferrer" className="inline-flex rounded-md bg-whatsapp px-3 py-2 text-xs font-bold text-whatsapp-foreground">Notify Ready for Collection</a>}{edit.quote.trim() !== "" && Number.isSafeInteger(Number(edit.quote)) && Number(edit.quote) >= 0 && <a href={"https://wa.me/" + phone + "?text=" + encodeURIComponent("Hello " + order.name + ", thank you for choosing Ngara Tech Hub.\n\nQuotation for " + order.service + " (Ref: " + order.print_reference + ")\nTotal: " + formatKES(Number(edit.quote)) + "\nDeposit: " + formatKES(Number(edit.deposit || 0)) + "\nBalance: " + formatKES(Math.max(0, Number(edit.quote) - Number(edit.deposit || 0))) + "\nTurnaround: to be confirmed after final artwork and production review.\n\nPlease confirm if you would like us to proceed.")} target="_blank" rel="noreferrer" className="inline-flex rounded-md border border-primary px-3 py-2 text-xs font-semibold text-primary">Send WhatsApp Quotation</a>}</div>}
            </article>;
          })}
          {printOrders.isLoading && <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Loading print orders…</p>}
          {printOrders.isError && <p className="rounded-xl border bg-card p-6 text-sm text-destructive">Could not load print orders. Please refresh.</p>}
          {printOrders.data?.length === 0 && !printOrders.isError && <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">No online print orders yet.</p>}
        </section>
      ) : tab === "privacy" ? (
        <AdminPrivacyRequestsPanel />
      ) : tab === "analytics" ? (
        <section className="mt-8 space-y-6">
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold text-foreground">Business overview</h2><p className="text-xs text-muted-foreground">Auto-refreshes every 30 seconds</p></div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-3">
        {[
          ["New orders", newOrderCount, () => { setOrderOverviewFilter("new"); setTab("orders"); }],
          ["Completed", (orders.data ?? []).filter((o) => o.status === "completed").length, () => { setOrderOverviewFilter("completed"); setTab("orders"); }],
          ["Cancelled", (orders.data ?? []).filter((o) => o.status === "cancelled").length, () => { setOrderOverviewFilter("cancelled"); setTab("orders"); }],
          ["Refunds pending", (orders.data ?? []).filter((o) => o.status === "cancelled" && o.refund_status === "pending").length, () => { setOrderOverviewFilter("refunds"); setTab("orders"); }],
          ["New enquiries", newEnquiryCount, () => { setTab("enquiries"); setEFilter("new"); }],
          ["Processing", (orders.data ?? []).filter((o) => o.status === "processing").length, () => { setOrderOverviewFilter("processing"); setTab("orders"); }],
          ["Ready for collection", (orders.data ?? []).filter((o) => o.status === "ready_for_collection").length, () => { setOrderOverviewFilter("collection"); setTab("orders"); }],
          ["Ready for dispatch", (orders.data ?? []).filter((o) => o.status === "ready_for_dispatch").length, () => { setOrderOverviewFilter("dispatch"); setTab("orders"); }],
          ["Out of stock", (products.data ?? []).filter((p) => !p.in_stock).length, () => { setTab("products"); setPFilter("out"); }],
        ].map(([label, n, go]) => (
          <button key={label as string} onClick={go as () => void} className="rounded-xl border border-border bg-background p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#4AB1EC]/50 hover:bg-[#eef9ff] hover:shadow-sm">
            <p className="text-2xl font-extrabold tabular-nums text-foreground">{n as number}</p>
            <p className="mt-1 text-xs font-medium text-muted-foreground">{label as string}</p>
          </button>
        ))}
        </div>
      </div>
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><h2 className="text-xl font-bold">Sales analytics</h2><p className="mt-1 text-sm text-muted-foreground">Shop orders plus admin-recorded print deposits. Only paid shop orders and recorded deposits are counted.</p></div>
              <div className="flex rounded-lg border bg-card p-1" aria-label="Sales chart date range">
                {([{ value: "7d", label: "7 days" }, { value: "30d", label: "30 days" }, { value: "month", label: "This month" }] as const).map((option) => <button key={option.value} onClick={() => setSalesRange(option.value)} className={"rounded-md px-3 py-2 text-xs font-semibold transition-colors " + (salesRange === option.value ? "bg-[#4AB1EC] text-[#000000]" : "text-muted-foreground hover:bg-muted")}>{option.label}</button>)}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <article className="rounded-xl border bg-card p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Total recorded sales</p><p className="mt-2 text-2xl font-black">{formatKES(allRecordedRevenue)}</p></article>
              <article className="rounded-xl border bg-card p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Accessories paid</p><p className="mt-2 text-2xl font-black">{formatKES(shopRevenue)}</p></article>
              <article className="rounded-xl border bg-card p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Printing deposits recorded</p><p className="mt-2 text-2xl font-black">{formatKES(printDepositRevenue)}</p></article>
            </div>
            <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
              <article className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">
                <h3 className="font-bold">Revenue and paid orders</h3><p className="mt-1 text-xs text-muted-foreground">Daily totals for the selected period.</p>
                <div className="mt-4 h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%"><LineChart data={chartDays} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" /><YAxis yAxisId="left" tick={{ fontSize: 11 }} width={54} tickFormatter={(value) => "KSh " + Number(value).toLocaleString("en-KE")} /><YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} allowDecimals={false} /><Tooltip formatter={(value: number, name: string) => [name === "orders" ? value : formatKES(Number(value)), name === "orders" ? "Paid orders" : "Recorded revenue"]} /><Line yAxisId="left" type="monotone" dataKey="revenue" name="revenue" stroke="#4AB1EC" strokeWidth={3} dot={false} activeDot={{ r: 5 }} /><Line yAxisId="right" type="monotone" dataKey="orders" name="orders" stroke="#FF6F61" strokeWidth={2} dot={false} activeDot={{ r: 4 }} /></LineChart></ResponsiveContainer>
                </div>
              </article>
              <article className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">
                <h3 className="font-bold">Sales by category</h3><p className="mt-1 text-xs text-muted-foreground">Collected shop value versus recorded print deposits.</p>
                <div className="mt-4 h-[260px] w-full">
                  {allRecordedRevenue > 0 ? <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={salesCategoryData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={3}>{salesCategoryData.map((entry, index) => <Cell key={entry.name} fill={index === 0 ? "#4AB1EC" : "#FF6F61"} />)}</Pie><Tooltip formatter={(value: number) => formatKES(Number(value))} /></PieChart></ResponsiveContainer> : <div className="grid h-full place-items-center text-sm text-muted-foreground">Sales will appear when payments are recorded.</div>}
                </div>
                <div className="flex flex-wrap justify-center gap-4 text-xs"><span><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-[#4AB1EC]" />Phone accessories</span><span><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-[#FF6F61]" />Printing deposits</span></div>
              </article>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <article className="min-w-0 rounded-xl border bg-card p-4 sm:p-5"><h3 className="font-bold">Peak sales days</h3><p className="mt-1 text-xs text-muted-foreground">Recorded revenue by weekday.</p><div className="mt-4 h-[230px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={weekdayTotals}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} width={54} tickFormatter={(value) => "KSh " + Number(value).toLocaleString("en-KE")} /><Tooltip formatter={(value: number) => formatKES(Number(value))} /><Bar dataKey="revenue" name="Revenue" fill="#4AB1EC" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div></article>
              <article className="min-w-0 rounded-xl border bg-card p-4 sm:p-5"><h3 className="font-bold">Peak sales hours</h3><p className="mt-1 text-xs text-muted-foreground">Recorded revenue by hour of day.</p><div className="mt-4 h-[230px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={peakHours}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="hour" tick={{ fontSize: 10 }} interval={2} /><YAxis tick={{ fontSize: 11 }} width={54} tickFormatter={(value) => "KSh " + Number(value).toLocaleString("en-KE")} /><Tooltip formatter={(value: number) => formatKES(Number(value))} /><Bar dataKey="revenue" name="Revenue" fill="#FF6F61" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div>{!peakHours.length && <p className="text-xs text-muted-foreground">No confirmed sales yet.</p>}</article>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">Note: Printing revenue includes only deposits manually recorded by an admin, not the full quotation. Printing activity is dated using the order's last update timestamp because the current print-order records do not store a separate deposit-paid timestamp. Shop revenue uses orders in paid or subsequent fulfilment states. Charts refresh with the dashboard data every 30 seconds.</p>
          </section>
          <div>
            <h2 className="text-xl font-bold">Sales performance</h2>
            <p className="mt-1 text-sm text-muted-foreground">Calculated from successfully paid and fulfilled orders. Pending payments and cancelled orders are excluded.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Collected order value", formatKES(salesRevenue), "Paid and fulfilled orders"],
              ["Paid orders", String(paidOrders.length), "Excludes pending and cancelled"],
              ["Average order value", formatKES(averageOrderValue), "Revenue divided by paid orders"],
              ["Repeat customers", String(repeatCustomerCount), "Customers with 2+ paid orders"],
            ].map(([label, value, hint]) => (
              <article key={label} className="rounded-xl border border-border bg-card p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
                <p className="mt-3 text-2xl font-black tracking-tight">{value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
              </article>
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <article className="rounded-xl border border-border bg-card p-5">
              <h3 className="font-bold">Best-selling products</h3>
              <p className="mt-1 text-xs text-muted-foreground">Ranked by units in paid orders.</p>
              {topProducts.length ? <ol className="mt-4 space-y-4">
                {topProducts.map(([name, stats], index) => {
                  const max = topProducts[0]?.[1].quantity ?? 1;
                  return <li key={name}>
                    <div className="flex items-center justify-between gap-3 text-sm"><span className="min-w-0 truncate font-medium">{index + 1}. {name}</span><span className="shrink-0 text-muted-foreground">{stats.quantity} sold</span></div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#eef2f6]"><div className="h-full rounded-full bg-[#FF6F61]" style={{ width: Math.max(4, stats.quantity / max * 100) + "%" }} /></div>
                    <p className="mt-1 text-xs text-muted-foreground">{formatKES(stats.revenue)} item revenue</p>
                  </li>;
                })}
              </ol> : <p className="mt-4 rounded-lg bg-muted/40 p-4 text-sm text-muted-foreground">Product sales will appear here after paid orders are recorded.</p>}
            </article>
            <article className="rounded-xl border border-border bg-card p-5">
              <h3 className="font-bold">Customer retention</h3>
              <p className="mt-1 text-xs text-muted-foreground">Based on email or phone details recorded on successful orders.</p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-muted/40 p-4"><p className="text-xs text-muted-foreground">Identified customers</p><p className="mt-2 text-2xl font-black">{customerOrderCounts.size}</p></div>
                <div className="rounded-lg bg-muted/40 p-4"><p className="text-xs text-muted-foreground">Repeat customers</p><p className="mt-2 text-2xl font-black">{repeatCustomerCount}</p></div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">These figures are based on paid orders currently loaded in the admin dashboard. They do not include WhatsApp orders that were never entered into online checkout.</p>
            </article>
          </div>
        </section>
      ) : tab === "loyalty" ? (
        <section className="mt-8 space-y-5">
          <div><h2 className="text-xl font-bold">Ngara Rewards</h2><p className="mt-1 text-sm text-muted-foreground">Customer loyalty balances from the private points ledger. 10 points = KES 1 redemption value; customers earn 1 point for every KES 100 spent on paid orders.</p></div>
          <AdminPhoneVerificationsPanel />
          <AdminReferralPanel />
          <AdminWhatsAppFollowupPanel />
          {(() => {
            const rows = loyaltyCustomers.data ?? [];
            const totalPoints = rows.reduce((sum, customer) => sum + customer.balance, 0);
            const totalEarned = rows.reduce((sum, customer) => sum + customer.earned, 0);
            const totalRedeemed = rows.reduce((sum, customer) => sum + customer.redeemed, 0);
            return <>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Rewards members</p><p className="mt-1 text-2xl font-black">{rows.length}</p></div>
                <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Outstanding points</p><p className="mt-1 text-2xl font-black">{totalPoints.toLocaleString("en-KE")}</p><p className="text-xs text-muted-foreground">KES {(totalPoints / 10).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} potential value</p></div>
                <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Lifetime redeemed</p><p className="mt-1 text-2xl font-black">{totalRedeemed.toLocaleString("en-KE")}</p><p className="text-xs text-muted-foreground">{totalEarned.toLocaleString("en-KE")} points earned in total</p></div>
              </div>
              <div className="overflow-hidden rounded-xl border bg-card">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3"><h3 className="font-bold">Customer rewards balances</h3><Button size="sm" variant="outline" disabled={loyaltyCustomers.isFetching} onClick={() => void loyaltyCustomers.refetch()}>{loyaltyCustomers.isFetching ? "Refreshing…" : "Refresh balances"}</Button></div>
                {loyaltyCustomers.isLoading ? <p className="p-5 text-sm text-muted-foreground">Loading rewards…</p> : loyaltyCustomers.isError ? <div className="flex flex-wrap items-center justify-between gap-3 p-5"><div><p className="text-sm font-semibold text-destructive">Rewards could not be loaded.</p><p className="mt-1 text-xs text-muted-foreground">{loyaltyCustomers.error instanceof Error ? loyaltyCustomers.error.message : "An unexpected error occurred while loading the points ledger."}</p></div><Button size="sm" variant="outline" onClick={() => void loyaltyCustomers.refetch()}>Retry loading rewards</Button></div> : rows.length ? <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-muted/50 text-xs text-muted-foreground"><tr><th className="px-4 py-3">Customer email</th><th className="px-4 py-3 text-right">Available</th><th className="px-4 py-3 text-right">KES value</th><th className="px-4 py-3 text-right">Earned</th><th className="px-4 py-3 text-right">Redeemed</th><th className="px-4 py-3">Last activity</th></tr></thead><tbody className="divide-y">{rows.map((customer) => <tr key={customer.email}><td className="px-4 py-3 font-medium">{customer.email}</td><td className="px-4 py-3 text-right font-bold text-primary">{customer.balance.toLocaleString("en-KE")} pts</td><td className="px-4 py-3 text-right">KES {customer.balanceKes.toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td><td className="px-4 py-3 text-right">{customer.earned.toLocaleString("en-KE")}</td><td className="px-4 py-3 text-right">{customer.redeemed.toLocaleString("en-KE")}</td><td className="px-4 py-3 text-muted-foreground">{new Date(customer.lastActivity).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</td></tr>)}</tbody></table></div> : <p className="p-5 text-sm text-muted-foreground">No loyalty activity yet. Customers will appear after earning or redeeming points.</p>}
              </div>
            </>;
          })()}
        </section>
      ) : tab === "bundles" ? (
        <ProductBundlesAdmin />
      ) : tab === "reviews" ? (
        <section className="mt-8 space-y-4">
          <div><h2 className="text-xl font-bold">Customer product reviews</h2><p className="mt-1 text-sm text-muted-foreground">New reviews stay private until approved. Verified buyer labels are matched against paid orders.</p></div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter product reviews">
            {(["pending", "approved", "rejected"] as const).map((status) => {
              const count = (reviews.data ?? []).filter((review) => review.status === status).length;
              return <Button key={status} size="sm" variant={reviewFilter === status ? "default" : "outline"} onClick={() => setReviewFilter(status)}>{status === "pending" ? "Pending approval" : status.charAt(0).toUpperCase() + status.slice(1)} ({count})</Button>;
            })}
          </div>
          {visibleReviews.length ? visibleReviews.map((review: any) => {
            const matchedPaidOrder = (orders.data ?? []).some((order) => {
              const orderPhone = String(order.customer_phone ?? "").replace(/\D/g, "").slice(-9);
              const reviewPhone = String(review.customer_phone ?? "").replace(/\D/g, "").slice(-9);
              const matchesEmail = String(order.customer_email ?? "").trim().toLowerCase() === String(review.customer_email ?? "").trim().toLowerCase();
              const matchesPhone = Boolean(orderPhone) && orderPhone === reviewPhone;
              return ["paid", "processing", "ready_for_collection", "ready_for_dispatch", "shipped", "delivered", "completed"].includes(order.status) && (matchesEmail || matchesPhone);
            });
            const productName = review.products?.name ?? "Product";
            const productHref = "/shop/" + productName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + String(review.product_id).slice(0, 8).toLowerCase();
            return <article key={review.id} className={"rounded-xl border bg-card p-5 " + (review.status === "pending" ? "border-l-4 border-l-[#FF6F61]" : "")}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="font-semibold">{review.customer_name} <span className="ml-2 text-xs font-normal text-muted-foreground">· <a href={productHref} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2">{productName}</a></span></p><p className="mt-1 text-xs text-muted-foreground">{review.customer_email}{review.customer_phone ? " · " + review.customer_phone : ""} · {new Date(review.created_at).toLocaleString("en-KE")}</p>{matchedPaidOrder && <span className="mt-1 inline-flex rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">✓ Verified buyer · paid order matched</span>}<p className="mt-2 text-sm text-amber-600">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)} <span className="ml-1 text-xs text-muted-foreground">{review.rating}/5</span></p></div>
                <span className="rounded-full bg-[#f1f5f9] px-2.5 py-1 text-xs font-semibold capitalize">{review.status}</span>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm">{review.review_text}</p>
              {review.status === "pending" && <div className="mt-4 flex gap-2"><Button size="sm" onClick={() => void moderateReview(review.id, "approved")}>Approve & publish</Button><Button size="sm" variant="outline" onClick={() => void moderateReview(review.id, "rejected")}>Reject</Button></div>}
            </article>;
          }) : <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">No {reviewFilter} reviews.</p>}
        </section>
      ) : tab === "products" ? (
        <div className="mt-8">
          {editing ? (
            <form onSubmit={save} className="grid max-w-3xl gap-4 rounded-lg border p-6">
              <div className="grid gap-1.5"><Label>Name</Label><Input name="name" defaultValue={editing.name ?? ""} required maxLength={150} /></div>
              <div className="grid gap-1.5"><Label>Description</Label><Textarea name="description" defaultValue={editing.description ?? ""} maxLength={1000} /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5"><Label>Category</Label>
                  <select name="category" defaultValue={editing.category ?? "Other"} className="h-10 rounded-md border bg-background px-3 text-sm">
                    {PRODUCT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="grid gap-1.5"><Label>Price (KES)</Label><Input name="price" type="number" min="0" step="1" defaultValue={editing.price ?? ""} placeholder="Leave empty for 'on request'" /></div>
              </div>
              <div className="grid gap-1.5"><Label>Compatible phone models</Label><Textarea name="compatible_models" value={(editing.compatible_models ?? []).join("\n")} onChange={(e) => setEditing({ ...editing, compatible_models: e.target.value.split(/[\n,]/).map((value) => value.trim()).filter(Boolean) })} placeholder={"iPhone 16\niPhone 16 Pro\niPhone 16 Pro Max"} rows={4} /><p className="text-xs text-muted-foreground">One model per line (commas also work). Leave empty for products without model selection.</p></div>
              {(editing.compatible_models ?? []).length > 0 ? (
                <div className="grid gap-3 rounded-lg border p-4">
                  <div><Label>Colours available for each phone model</Label><p className="mt-1 text-xs text-muted-foreground">Set colours separately for every model. For example, Samsung A06 can have Red, Blue and Green, while Samsung A56 can have only Red and Blue. Enter one colour per line.</p></div>
                  {(editing.compatible_models ?? []).map((model) => (
                    <div key={model} className="grid gap-1.5 rounded-md bg-secondary/30 p-3">
                      <Label>{model} — available colours</Label>
                      <Textarea value={(editing.model_colours?.[model] ?? editing.available_colours ?? []).join("\n")} onChange={(e) => setEditing((current) => current ? ({ ...current, model_colours: { ...(current.model_colours ?? {}), [model]: e.target.value.split(/[\n,]/).map((value) => value.trim()).filter(Boolean) } }) : current)} placeholder={"Red\nBlue\nGreen"} rows={3} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid gap-1.5"><Label>Available colours</Label><Textarea name="available_colours" value={(editing.available_colours ?? []).join("\n")} onChange={(e) => setEditing({ ...editing, available_colours: e.target.value.split(/[\n,]/).map((value) => value.trim()).filter(Boolean) })} placeholder={"Black\nClear\nBlue"} rows={3} /><p className="text-xs text-muted-foreground">One colour per line.</p></div>
              )}
              <div className="grid gap-2 rounded-lg border p-4">
                <div><Label>Model & colour photos</Label><p className="mt-1 text-xs text-muted-foreground">Upload the actual photo for every colour offered for each phone model. Models can have different colours and different photos.</p></div>
                {(editing.compatible_models ?? []).length > 0 ? (
                  <div className="grid gap-4">
                    {(editing.compatible_models ?? []).map((model) => (
                      <section key={model} className="rounded-lg bg-secondary/30 p-3">
                        <h3 className="mb-3 font-semibold">{model}</h3>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {(editing.model_colours?.[model] ?? editing.available_colours ?? []).map((colour) => {
                            const key = JSON.stringify([model, colour]);
                            const currentImage = editing.variant_images?.[model]?.[colour];
                            const selectedFile = variantImageFiles[key];
                            return <div key={key} className="flex min-w-0 items-center gap-3 rounded-md border bg-background p-2">
                              <div className="h-16 w-16 shrink-0 overflow-hidden rounded bg-muted">
                                {currentImage && adminImageUrls[currentImage] ? <img src={adminImageUrls[currentImage]} alt={`${model} ${colour} cover`} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-[10px] text-muted-foreground">{currentImage ? "Photo saved" : "No photo"}</div>}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium">{colour}</p>
                                <Input type="file" accept="image/*" className="mt-1 h-9 text-xs" onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) setVariantImageFiles((current) => ({ ...current, [key]: file }));
                                }} />
                                <p className="mt-1 truncate text-[11px] text-muted-foreground">{selectedFile ? selectedFile.name : currentImage ? "Photo uploaded" : "No photo uploaded yet"}</p>
                              </div>
                            </div>;
                          })}
                        </div>
                      </section>
                    ))}
                  </div>
                ) : <p className="rounded-md bg-secondary/40 p-3 text-xs text-muted-foreground">Add at least one compatible phone model and one available colour above to see the photo upload fields.</p>}
              </div>
              <div className="grid gap-1.5"><Label>Image</Label><Input name="image" type="file" accept="image/*" /></div>
              <div className="flex gap-6 text-sm">
                <label className="flex items-center gap-2"><input type="checkbox" name="in_stock" defaultChecked={editing.in_stock ?? true} /> In stock</label>
                <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={editing.active ?? true} /> Visible in shop</label>
              </div>
              <div className="flex gap-2"><Button type="submit">Save</Button><Button type="button" variant="ghost" onClick={() => { setEditing(null); setVariantImageFiles({}); }}>Cancel</Button></div>
            </form>
          ) : (
            <Button onClick={() => { setVariantImageFiles({}); setEditing({}); }}>Add product</Button>
          )}
          <div className="mt-8 flex flex-col gap-3 rounded-xl bg-muted/40 p-4 sm:flex-row">
            <Input value={pq} onChange={(e) => setPq(e.target.value)} placeholder="Search products" aria-label="Search products" className="sm:max-w-xs" />
            <select value={pFilter} onChange={(e) => setPFilter(e.target.value as typeof pFilter)} aria-label="Filter products" className="h-10 rounded-md border bg-background px-3 text-sm">
              <option value="all">All products</option><option value="out">Out of stock ({(products.data ?? []).filter((p) => !p.in_stock).length})</option><option value="hidden">Hidden from shop</option>
            </select>
          </div>
          <ul className="mt-4 divide-y rounded-xl border border-border bg-card">
            {(products.data ?? []).filter((p) => (pFilter === "all" || (pFilter === "out" ? !p.in_stock : !p.active)) && `${p.name} ${p.category} ${p.description ?? ""}`.toLowerCase().includes(pq.trim().toLowerCase())).map((p) => (
              <li key={p.id} className="flex items-center gap-4 p-4">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded bg-surface">{p.image_url && adminImageUrls[p.image_url] && <img src={adminImageUrls[p.image_url]} alt="" className="h-full w-full object-cover" />}</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.category} · {formatKES(p.price)}{p.compatible_models?.length ? ` · ${p.compatible_models.length} models` : ""}{p.available_colours?.length ? ` · ${p.available_colours.length} colours` : ""}{!p.active && " · hidden"}{!p.in_stock && " · out of stock"}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Button size="sm" variant={p.in_stock ? "outline" : "secondary"} disabled={stockSaving === p.id} onClick={() => void toggleProductStock(p)}>{stockSaving === p.id ? "Updating…" : p.in_stock ? "● In Stock" : "○ Out of Stock"}</Button>
                    <div className="flex items-center gap-1"><span className="text-xs text-muted-foreground">KES</span><Input aria-label={`Price for ${p.name}`} type="number" min="0" step="1" className="h-8 w-24" value={priceDrafts[p.id] ?? String(p.price ?? "")} onChange={(e) => setPriceDrafts((current) => ({ ...current, [p.id]: e.target.value }))} /><Button size="sm" variant="outline" disabled={priceDrafts[p.id] === undefined} onClick={() => void saveInlinePrice(p)}>Save price</Button></div>
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => { setVariantImageFiles({}); setEditing(p); }}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => del(p.id)}>Delete</Button>
              </li>
            ))}
            {products.data?.length === 0 && <li className="p-6 text-sm text-muted-foreground">No products yet.</li>}
          </ul>
        </div>
      ) : (
        <>
        <div className="mt-8 flex flex-col gap-3 rounded-xl bg-muted/40 p-4 sm:flex-row">
          <Input value={eq} onChange={(e) => setEq(e.target.value)} placeholder="Search name, phone or message" aria-label="Search enquiries" className="sm:max-w-xs" />
          <select value={eFilter} onChange={(e) => setEFilter(e.target.value as typeof eFilter)} aria-label="Filter enquiries" className="h-10 rounded-md border bg-background px-3 text-sm">
            <option value="all">All enquiries</option><option value="new">New</option><option value="contacted">Contacted</option><option value="done">Done</option>
          </select>
        </div>
        <ul className="mt-4 divide-y rounded-xl border border-border bg-card">
          {(enquiries.data ?? []).filter((q) => q.kind !== "print_order" && (eFilter === "all" || q.status === eFilter) && `${q.name} ${q.phone} ${q.email ?? ""} ${q.message} ${q.service ?? ""} ${(q as any).company_name ?? ""} ${(q as any).kra_pin ?? ""}`.toLowerCase().includes(eq.trim().toLowerCase())).map((q) => (
            <li key={q.id} className={`p-5 transition-colors ${q.status === "new" ? "border-l-4 border-l-primary bg-primary/[0.035]" : ""}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{q.name} <span className="text-xs font-normal text-muted-foreground">· {q.kind}{q.service ? ` · ${q.service}` : ""}</span>{(q as any).etims_requested && <span className="ml-2 inline-flex rounded-full border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 align-middle text-[10px] font-bold uppercase text-sky-700 dark:text-sky-300">eTIMS Requested</span>}{q.status === "new" && <span className="ml-2 inline-flex rounded-full bg-primary px-2 py-0.5 align-middle text-[10px] font-bold uppercase text-primary-foreground">New</span>}</p>
                <select value={q.status} onChange={(e) => setStatus(q.id, e.target.value)} className="h-8 rounded-md border bg-background px-2 text-xs">
                  {["new", "contacted", "done"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{q.phone}{q.email ? ` · ${q.email}` : ""} · {new Date(q.created_at).toLocaleString()}</p>
              <p className="mt-2 whitespace-pre-wrap text-sm">{q.message}</p>{(q as any).etims_requested && <div className="mt-3 rounded-lg border border-sky-500/30 bg-sky-500/5 p-3 text-sm"><p className="font-semibold text-sky-800 dark:text-sky-200">eTIMS invoice requested — confirm availability and issue manually via KRA eTIMS.</p><p className="mt-1">Company: {(q as any).company_name}</p><p>KRA PIN: {(q as any).kra_pin}</p></div>}
              {Array.isArray((q as any).attachments) && (q as any).attachments.length > 0 && <div className="mt-3 flex flex-wrap gap-2">
                {((q as any).attachments as { path: string; name: string }[]).map((file, index: number) => <Button key={file.path ?? index} size="sm" variant="outline" onClick={async () => { const preview = window.open("about:blank", "_blank"); if (!preview) { toast.error("Allow pop-ups to open this attachment"); return; } try { const { data: sessionData } = await supabase.auth.getSession(); const accessToken = sessionData.session?.access_token; if (!accessToken) throw new Error("Your admin session has expired"); const response = await fetch(`/api/admin/enquiry-files?path=${encodeURIComponent(file.path)}`, { headers: { Authorization: `Bearer ${accessToken}` } }); if (!response.ok) throw new Error("Attachment access was denied"); const blob = await response.blob(); const objectUrl = URL.createObjectURL(blob); preview.location.href = objectUrl; window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000); } catch (error) { preview.close(); toast.error(error instanceof Error ? error.message : "Could not open attachment"); } }}>{file.name || "Project attachment"}</Button>)}
              </div>}
              {customerWaLink(q.phone) && (
                <a href={customerWaLink(q.phone, `Hello ${q.name}, this is Ngara Tech Hub replying to your enquiry.`)!} target="_blank" rel="noreferrer" onClick={() => q.status === "new" && setStatus(q.id, "contacted")} className="mt-3 inline-flex items-center rounded-md bg-whatsapp px-3 py-1.5 text-xs font-semibold text-whatsapp-foreground">Reply on WhatsApp</a>
              )}
              {isPrintingEnquiry(q.service) && (
                <ReplyDraft enquiry={q} onSent={() => q.status === "new" && setStatus(q.id, "contacted")} />
              )}
            </li>
          ))}
          {enquiries.data?.length === 0 && <li className="p-6 text-sm text-muted-foreground">No enquiries yet.</li>}
        </ul>
        </>
      )}
        </main>
      </div>
    </section>
  );
}

function ReplyDraft({ enquiry, onSent }: { enquiry: { id: string; name: string; phone: string; email: string | null; service: string | null }; onSent: () => void }) {
  const draftFn = useServerFn(draftEnquiryReply);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [approved, setApproved] = useState(false);
  const hasPrice = containsPrice(draft);

  async function generate() {
    setLoading(true); setApproved(false);
    try {
      const res = await draftFn({ data: { id: enquiry.id } });
      if (res.draft) setDraft(res.draft);
      if (res.error) toast.error(res.error);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't create a draft");
    } finally { setLoading(false); }
  }

  const phone = enquiry.phone.replace(/\D/g, "").replace(/^0/, "254");
  return (
    <div className="mt-4 rounded-md border bg-surface p-4">
      {!draft ? (
        <Button size="sm" variant="outline" onClick={generate} disabled={loading}>{loading ? "Drafting…" : "Draft reply"}</Button>
      ) : (
        <div className="grid gap-3">
          <Label className="text-xs">Draft reply — review and edit before sending</Label>
          <Textarea value={draft} onChange={(e) => { setDraft(e.target.value); setApproved(false); }} rows={6} />
          {hasPrice && <p className="text-xs text-destructive">This draft mentions a price. Remove it, or make sure it's your real price.</p>}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={approved} onChange={(e) => setApproved(e.target.checked)} /> I've checked this reply and approve sending it</label>
          <div className="flex flex-wrap gap-2">
            {approved ? (
              <Button size="sm" asChild><a href={`https://wa.me/${phone}?text=${encodeURIComponent(draft)}`} target="_blank" rel="noreferrer" onClick={onSent}>Send on WhatsApp</a></Button>
            ) : (
              <Button size="sm" disabled>Send on WhatsApp</Button>
            )}
            {enquiry.email && (approved ? (
              <Button size="sm" variant="outline" asChild><a href={`mailto:${enquiry.email}?subject=${encodeURIComponent(`Re: ${enquiry.service ?? "your enquiry"}`)}&body=${encodeURIComponent(draft)}`} onClick={onSent}>Send by email</a></Button>
            ) : (
              <Button size="sm" variant="outline" disabled>Send by email</Button>
            ))}
            <Button size="sm" variant="ghost" onClick={generate} disabled={loading}>{loading ? "Drafting…" : "Redraft"}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
