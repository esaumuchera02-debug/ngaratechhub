import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Circle, Clock3, PackageCheck, RefreshCw, Truck } from "lucide-react";
import { getGuestShopOrderStatus } from "@/lib/order-tracking.functions";

export const Route = createFileRoute("/track/$token")({
  loader: ({ params }) => getGuestShopOrderStatus({ data: { token: params.token } }),
  head: () => ({ meta: [
    { title: "Track your order | Ngara Tech Hub" },
    { name: "description", content: "Securely check your Ngara Tech Hub shop order progress." },
    { name: "robots", content: "noindex,nofollow" },
    { name: "referrer", content: "no-referrer" },
  ] }),
  component: ShopOrderTrackingPage,
});

const PICKUP_STEPS = [
  { id: "paid", label: "Payment confirmed", detail: "Your payment has been confirmed." },
  { id: "processing", label: "Being prepared", detail: "Our team is preparing your order." },
  { id: "ready_for_collection", label: "Ready for collection", detail: "Your order is ready at Ngara Tech Hub." },
  { id: "delivered", label: "Collected", detail: "Your order has been collected." },
  { id: "completed", label: "Completed", detail: "Your order is complete." },
];
const DELIVERY_STEPS = [
  { id: "paid", label: "Payment confirmed", detail: "Your payment has been confirmed." },
  { id: "processing", label: "Being prepared", detail: "Our team is preparing your order." },
  { id: "ready_for_dispatch", label: "Ready for dispatch", detail: "Your order is ready to leave the shop." },
  { id: "shipped", label: "Dispatched", detail: "Your order is on its way." },
  { id: "delivered", label: "Delivered", detail: "Your order has been delivered." },
  { id: "completed", label: "Completed", detail: "Your order is complete." },
];

function ShopOrderTrackingPage() {
  const initialOrder = Route.useLoaderData();
  const { token } = Route.useParams();
  const { data: order, isFetching, isError, refetch } = useQuery({
    queryKey: ["guest-shop-order-tracking", token],
    queryFn: () => getGuestShopOrderStatus({ data: { token } }),
    initialData: initialOrder,
    refetchInterval: 30_000,
  });

  if (!order) return <section className="container-site max-w-2xl py-20 text-center">
    <PackageCheck className="mx-auto h-10 w-10 text-muted-foreground" />
    <h1 className="display mt-5 text-3xl">Tracking link unavailable</h1>
    <p className="mt-3 text-sm text-muted-foreground">This private link may be incorrect or expired. Contact Ngara Tech Hub for help.</p>
    <Link to="/shop" className="mt-6 inline-block font-semibold text-primary hover:underline">Continue shopping</Link>
  </section>;

  const cancelled = order.status === "cancelled";
  const steps = order.fulfilmentMethod === "delivery" ? DELIVERY_STEPS : PICKUP_STEPS;
  const currentIndex = steps.findIndex((step) => step.id === order.status);
  const paid = order.paymentStatus === "success" || Boolean(order.paidAt);
  return <section className="container-site max-w-3xl py-12 md:py-20">
    <div className="rounded-2xl border bg-card p-5 shadow-sm md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary"><PackageCheck className="h-6 w-6" /></span>
          <div><p className="eyebrow">Ngara Tech Hub · Order tracking</p><h1 className="display mt-1 text-2xl md:text-3xl">Your shop order</h1></div>
        </div>
        <button type="button" onClick={() => void refetch()} disabled={isFetching} className="inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted disabled:opacity-60">
          <RefreshCw className={isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />{isFetching ? "Refreshing…" : "Refresh status"}
        </button>
      </div>
      {isError && <p role="status" className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs">We could not retrieve the latest update. Showing the last status received.</p>}
      <div className="mt-7 grid gap-4 rounded-xl bg-muted/50 p-4 sm:grid-cols-2">
        <div><p className="text-xs text-muted-foreground">Order reference</p><p className="mt-1 font-bold">{order.reference}</p></div>
        <div><p className="text-xs text-muted-foreground">Order total</p><p className="mt-1 font-bold">KES {Number(order.amountKes).toLocaleString("en-KE")}</p></div>
        <div><p className="text-xs text-muted-foreground">Payment</p><p className="mt-1 font-semibold">{paid ? "Confirmed" : order.paymentStatus === "failed" ? "Not completed" : "Awaiting confirmation"}</p>{order.receiptNumber && <p className="text-xs text-muted-foreground">Receipt: {order.receiptNumber}</p>}</div>
        <div><p className="text-xs text-muted-foreground">Fulfilment</p><p className="mt-1 font-semibold">{order.fulfilmentMethod === "delivery" ? "Delivery" : "Shop collection"}</p>{order.deliveryZone && <p className="text-xs text-muted-foreground">{order.deliveryZone}</p>}</div>
      </div>
      <div className="mt-8">
        <h2 className="text-lg font-bold">Order progress</h2>
        {cancelled ? <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">This order has been cancelled. If a refund is due, our team will contact you with the update.</p> : currentIndex < 0 ? <p className="mt-4 rounded-lg border bg-muted/40 p-4 text-sm">Your order is awaiting confirmed payment. Keep this page open or return using this link later.</p> : <ol className="mt-5 space-y-0">
          {steps.map((step, index) => {
            const active = index === currentIndex;
            const done = index <= currentIndex;
            return <li key={step.id} className="relative flex gap-4 pb-6 last:pb-0">
              {index < steps.length - 1 && <span className={`absolute left-[15px] top-8 h-[calc(100%-8px)] w-px ${done && !active ? "bg-primary" : "bg-border"}`} />}
              <span className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border ${done ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground"}`}>{done ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}</span>
              <span className="min-w-0 pt-0.5"><span className={`block text-sm font-semibold ${active ? "text-primary" : done ? "text-foreground" : "text-muted-foreground"}`}>{step.label}{active ? " · Current" : ""}</span><span className="mt-1 block text-xs text-muted-foreground">{step.detail}</span></span>
            </li>;
          })}
        </ol>}
      </div>
      <div className="mt-8 flex items-center gap-2 border-t pt-5 text-xs text-muted-foreground"><Clock3 className="h-4 w-4" />Last updated: {new Date(order.updatedAt || order.createdAt).toLocaleString()}</div>
      <p className="mt-3 text-xs text-muted-foreground">This private link gives access to limited order progress only. Keep it secure and do not share it publicly. Status refreshes automatically.</p>
      <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground"><Truck className="h-4 w-4" />Need help? Contact Ngara Tech Hub on +254 769 705 399.</div>
    </div>
  </section>;
}
