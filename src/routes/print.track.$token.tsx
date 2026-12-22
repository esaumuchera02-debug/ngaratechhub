import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Circle, Clock3, Printer, RefreshCw, AlertCircle } from "lucide-react";
import { getPrintOrderStatus } from "@/lib/print-orders.functions";

export const Route = createFileRoute("/print/track/$token")({
  loader: ({ params }) => getPrintOrderStatus({ data: { token: params.token } }),
  head: () => ({ meta: [{ title: "Track your print order | Ngara Tech Hub" }, { name: "description", content: "Check the status of your Ngara Tech Hub print order." }, { property: "og:title", content: "Track your print order | Ngara Tech Hub" }, { property: "og:description", content: "Check the status of your Ngara Tech Hub print order." }, { name: "robots", content: "noindex,nofollow" }, { name: "referrer", content: "no-referrer" }] }),
  component: PrintTrackingPage,
});

const STEPS = [
  { id: "received", label: "Order received", detail: "Your request has reached our team." },
  { id: "reviewing", label: "Reviewing your job", detail: "We are checking the requirements and artwork." },
  { id: "quoted", label: "Quotation ready", detail: "Your print quotation has been prepared." },
  { id: "awaiting_deposit", label: "Awaiting deposit", detail: "Your job is waiting for the agreed deposit." },
  { id: "approved", label: "Approved", detail: "Your job has been approved for production." },
  { id: "in_production", label: "In print", detail: "We are printing your job." },
  { id: "tape_binding", label: "Tape binding", detail: "Your pages are being bound and finished." },
  { id: "ready_for_collection", label: "Ready for collection", detail: "Your order is ready at Ngara Tech Hub." },
  { id: "completed", label: "Completed", detail: "Your print order has been completed." },
];

function money(value: number) {
  return `KSh ${Number(value).toLocaleString("en-KE")}`;
}

function PrintTrackingPage() {
  const initialOrder = Route.useLoaderData();
  const { token } = Route.useParams();
  const { data: order, isFetching, isError, refetch } = useQuery({
    queryKey: ["print-order-tracking", token],
    queryFn: () => getPrintOrderStatus({ data: { token } }),
    initialData: initialOrder,
    refetchInterval: 30_000,
  });
  if (!order) return (
    <section className="container-site py-20 text-center">
      <h1 className="display text-3xl">Tracking link unavailable</h1>
      <p className="mt-3 text-sm text-muted-foreground">This link may be incorrect or the tracking details may no longer be available. Please contact Ngara Tech Hub for help.</p>
      <Link to="/services" className="mt-6 inline-block font-semibold text-brand hover:underline">Back to print services</Link>
    </section>
  );
  const currentIndex = STEPS.findIndex((step) => step.id === order.print_status);
  const cancelled = order.print_status === "cancelled";
  return (
    <section className="container-site max-w-3xl py-12 md:py-20">
      <div className="rounded-2xl border bg-card p-5 shadow-sm md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary"><Printer className="h-6 w-6" /></div>
          <div className="min-w-0"><p className="eyebrow">Ngara Tech Hub · Print tracking</p><h1 className="display mt-1 text-2xl md:text-3xl">Your print order</h1></div></div><button type="button" onClick={() => void refetch()} disabled={isFetching} aria-label="Refresh order status" className="inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><RefreshCw className={isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />{isFetching ? "Refreshing..." : "Refresh status"}</button></div>{isError && <p role="status" className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs">We could not retrieve the latest update. The details below show the last status received; try refreshing shortly.</p>}
        <div className="mt-7 grid gap-4 rounded-xl bg-muted/50 p-4 sm:grid-cols-2">
          <div><p className="text-xs text-muted-foreground">Order reference</p><p className="mt-1 font-bold">{order.print_reference}</p></div>
          <div><p className="text-xs text-muted-foreground">Service</p><p className="mt-1 font-semibold">{order.service}</p></div>
          <div><p className="text-xs text-muted-foreground">Submitted</p><p className="mt-1 text-sm">{new Date(order.created_at).toLocaleString()}</p></div>
          {order.quote_kes !== null && <div><p className="text-xs text-muted-foreground">Quotation</p><p className="mt-1 font-semibold">{money(order.quote_kes)}</p><p className="text-xs text-muted-foreground">Deposit recorded: {money(order.deposit_kes)} · Balance: {money(Math.max(0, order.quote_kes - order.deposit_kes))}</p></div>}
        </div>
        <div className="mt-8">
          <h2 className="text-lg font-bold">Order progress</h2>
          {cancelled ? <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">This print order has been cancelled. Please contact us if you need clarification.</p> : currentIndex < 0 ? <p role="status" className="mt-4 rounded-lg border bg-muted/40 p-4 text-sm">Your order is on record. We are waiting for the next production status update. Refresh this page later to check progress.</p> : (
            <ol className="mt-5 space-y-0">
              {STEPS.map((step, index) => {
                const done = currentIndex >= index;
                const active = currentIndex === index;
                return <li key={step.id} className="relative flex gap-4 pb-6 last:pb-0">
                  {index < STEPS.length - 1 && <span className={`absolute left-[15px] top-8 h-[calc(100%-8px)] w-px ${done && currentIndex > index ? "bg-primary" : "bg-border"}`} />}
                  <span className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border ${done ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground"}`}>
                    {done ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0 pt-0.5"><span className={`block text-sm font-semibold ${active ? "text-primary" : done ? "text-foreground" : "text-muted-foreground"}`}>{step.label}{active ? " · Current" : ""}</span><span className="mt-1 block text-xs text-muted-foreground">{step.detail}</span></span>
                </li>;
              })}
            </ol>
          )}
        </div>
        <div className="mt-8 flex items-center gap-2 border-t pt-5 text-xs text-muted-foreground"><Clock3 className="h-4 w-4" />Last updated: {new Date(order.print_updated_at || order.created_at).toLocaleString()}</div>
        <p className="mt-3 text-xs text-muted-foreground">This private tracking link is intended for you. Keep it secure and do not share it publicly.</p>
      </div>
    </section>
  );
}
