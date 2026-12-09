import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowDownToLine, FileText, LogOut, Mail, Package, Printer, RefreshCw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getCustomerPortalData } from "@/lib/customer-portal.functions";
import { useCart } from "@/lib/cart";
import { waLink } from "@/lib/business";

type PortalData = Awaited<ReturnType<typeof getCustomerPortalData>>;
type PortalOrder = PortalData["orders"][number];
type PrintJob = PortalData["printJobs"][number];

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "My Orders & Files | Ngara Tech Hub" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: CustomerAccountPage,
});

const statusLabel: Record<string, string> = {
  paid: "Payment confirmed", processing: "Being prepared", ready_for_collection: "Ready for collection",
  ready_for_dispatch: "Ready for dispatch", shipped: "Shipped", delivered: "Delivered",
  completed: "Completed", cancelled: "Cancelled",
};
const printStatusLabel: Record<string, string> = {
  received: "Order received", reviewing: "Reviewing", quoted: "Quote ready",
  awaiting_deposit: "Awaiting deposit", approved: "Approved", in_production: "In print", tape_binding: "Tape binding",
  ready_for_collection: "Ready for collection", completed: "Completed", cancelled: "Cancelled",
};
const money = (value: number | null | undefined) => `KSh ${Number(value || 0).toLocaleString("en-KE")}`;
const date = (value: string | null | undefined) => value ? new Date(value).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" }) : "—";

function CustomerAccountPage() {
  const [email, setEmail] = useState("");
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [portal, setPortal] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const loadPortal = async (accessToken: string) => {
    setLoading(true);
    setError("");
    try {
      const result = await getCustomerPortalData({
        data: {},
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      setPortal(result);
      setSessionEmail(result.email);
    } catch (err) {
      setPortal(null);
      setError(err instanceof Error ? err.message : "We couldn't load your account.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) void loadPortal(data.session.access_token);
      else setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session) {
        void loadPortal(session.access_token);
      } else {
        setPortal(null);
        setSessionEmail(null);
        setLoading(false);
      }
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  const requestLink = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = email.trim().toLowerCase();
    if (!normalized) return;
    setSending(true);
    try {
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: normalized,
        options: { emailRedirectTo: `${window.location.origin}/account` },
      });
      if (authError) throw authError;
      toast.success("Sign-in link sent. Check your email.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't send the sign-in link.");
    } finally {
      setSending(false);
    }
  };

  const signOut = async () => {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) toast.error("Unable to sign out. Please try again.");
    else { setPortal(null); setSessionEmail(null); }
  };

  return (
    <section className="container-site max-w-5xl py-10 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">CUSTOMER SELF-SERVICE</p><h1 className="display mt-2 text-3xl md:text-4xl">My Orders & Files</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Track print jobs, view shop orders and access your documents in one place.</p></div>
        {sessionEmail && <button type="button" onClick={() => void signOut()} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-muted"><LogOut className="h-4 w-4" /> Sign out</button>}
      </div>

      {!sessionEmail && !loading && (
        <div className="mt-8 grid gap-6 rounded-2xl border bg-card p-6 shadow-sm md:grid-cols-[1fr_0.8fr] md:p-8">
          <div>
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary"><Mail className="h-6 w-6" /></div>
            <h2 className="mt-4 text-xl font-bold">Sign in with your email</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">We’ll send you a secure sign-in link. Use the same email address you entered when placing your shop order or print request. No password needed.</p>
            <form onSubmit={requestLink} className="mt-5 space-y-3">
              <label htmlFor="account-email" className="block text-sm font-semibold">Email address</label>
              <input id="account-email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="h-12 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
              <button type="submit" disabled={sending} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60">{sending ? "Sending link…" : "Email me a sign-in link"} <Mail className="h-4 w-4" /></button>
            </form>
            <p className="mt-3 text-xs text-muted-foreground">If this is your first time, a customer account is created when you verify the link.</p>
          </div>
          <div className="rounded-xl bg-muted/50 p-5">
            <h3 className="font-bold">Your account keeps checkout optional</h3>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li className="flex gap-2"><Package className="h-4 w-4 shrink-0 text-primary" /> Shop order history and fulfilment status</li>
              <li className="flex gap-2"><Printer className="h-4 w-4 shrink-0 text-primary" /> Print job progress and uploaded artwork</li>
              <li className="flex gap-2"><FileText className="h-4 w-4 shrink-0 text-primary" /> Invoice PDF access for shop orders</li>
              <li className="flex gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /> Private access after email verification</li>
            </ul>
          </div>
        </div>
      )}

      {loading && <div className="mt-8 rounded-xl border p-8 text-center text-sm text-muted-foreground"><RefreshCw className="mx-auto mb-3 h-5 w-5 animate-spin" />Loading your account…</div>}
      {error && <div className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">{error}<button type="button" onClick={() => void supabase.auth.getSession().then(({data}) => data.session && loadPortal(data.session.access_token))} className="ml-2 font-bold underline">Try again</button></div>}

      {sessionEmail && portal && !loading && (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-primary/5 px-4 py-3 text-sm"><span className="font-semibold">{sessionEmail}</span><span className="text-xs text-muted-foreground">Verified customer access</span></div>
          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <section>
              <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-bold">Shop orders</h2><span className="text-xs text-muted-foreground">{portal.orders.length} found</span></div>
              {portal.orders.length === 0 ? <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">No paid shop orders were found for this email yet.</div> : <div className="space-y-4">{portal.orders.map((order: PortalOrder) => <ShopOrderCard key={order.id} order={order} />)}</div>}
            </section>
            <section>
              <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-bold">Print jobs</h2><span className="text-xs text-muted-foreground">{portal.printJobs.length} found</span></div>
              {portal.printJobs.length === 0 ? <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">No print jobs were found for this email yet.</div> : <div className="space-y-4">{portal.printJobs.map((job: PrintJob) => <PrintJobCard key={job.id} job={job} />)}</div>}
            </section>
          </div>
        </>
      )}

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-6 text-sm">
        <p className="text-muted-foreground">Prefer to order as a guest? You can still shop and check out without signing in.</p>
        <Link to="/shop" className="font-bold text-primary hover:underline">Continue shopping</Link>
      </div>
    </section>
  );
}

function ShopOrderCard({ order }: { order: PortalOrder }) {
  const { add, setOpen } = useCart();
  const items = Array.isArray(order.items) ? order.items : [];
  return <article className="rounded-xl border bg-card p-4">
    <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs text-muted-foreground">Order {order.reference}</p><p className="mt-1 font-bold">{money(order.amountKes)}</p></div><span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">{statusLabel[order.status] || order.status}</span></div>
    <p className="mt-2 text-xs text-muted-foreground">{date(order.createdAt)} · {order.fulfilmentMethod === "delivery" ? "Delivery" : "Shop collection"}</p>
    <ul className="mt-3 space-y-1 text-sm">{items.slice(0, 4).map((item: {name?: string;quantity?: number}, index: number) => <li key={index} className="text-muted-foreground">{item.name || "Item"} × {item.quantity || 1}</li>)}</ul>
    <div className="mt-4 flex flex-wrap gap-2 border-t pt-3">
      <a href={order.invoiceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted"><ArrowDownToLine className="h-3.5 w-3.5" /> Invoice PDF</a>
      {order.receiptUrls.map((receipt, index) => <a key={receipt.receipt || index} href={receipt.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted"><ArrowDownToLine className="h-3.5 w-3.5" /> M-PESA receipt</a>)}
      <Link to="/contact" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted">Warranty / order help</Link>
      {order.reorderItems.length > 0 ? <button type="button" onClick={() => { order.reorderItems.forEach(({ qty, ...item }) => add(item, qty)); setOpen(true); toast.success("Available items added to your cart."); }} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90">Add again ({order.reorderItems.length})</button> : <Link to="/shop" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90">Browse shop</Link>}
    </div>
  </article>;
}

function PrintJobCard({ job }: { job: PrintJob }) {
  return <article className="rounded-xl border bg-card p-4">
    <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs text-muted-foreground">Print reference {job.reference}</p><p className="mt-1 font-bold">{job.service}</p></div><span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">{printStatusLabel[job.status] || job.status}</span></div>
    <p className="mt-2 text-xs text-muted-foreground">Submitted {date(job.createdAt)} · Updated {date(job.updatedAt || job.createdAt)}</p>
    {job.details && <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{job.details}</p>}
    {job.quoteKes !== null && job.quoteKes !== undefined && <div className="mt-3 rounded-lg bg-muted/50 p-3 text-sm"><div className="flex justify-between"><span className="text-muted-foreground">Quote</span><strong>{money(job.quoteKes)}</strong></div><div className="mt-1 flex justify-between"><span className="text-muted-foreground">Deposit recorded</span><strong>{money(job.depositKes)}</strong></div><div className="mt-1 flex justify-between"><span className="text-muted-foreground">Balance</span><strong>{money(Math.max(0, job.quoteKes - (job.depositKes || 0)))}</strong></div></div>}
    {job.attachments.length > 0 && <div className="mt-3 border-t pt-3"><p className="mb-2 text-xs font-bold">Your artwork</p><div className="space-y-2">{job.attachments.map((file, index) => <a key={index} href={file.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 text-xs font-medium text-primary hover:underline"><span className="truncate">{file.name}</span><ArrowDownToLine className="h-4 w-4 shrink-0" /></a>)}</div><p className="mt-2 text-[11px] text-muted-foreground">Private download links expire after five minutes.</p></div>}
    <div className="mt-4 flex flex-wrap gap-2 border-t pt-3"><Link to="/contact" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted">Ask about this job</Link><a href={waLink(`Hello Ngara Tech Hub, I would like to repeat print job ${job.reference} (${job.service}). Please confirm the current price and timeline. I can re-send the artwork if needed.`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90">Repeat this print job</a></div>
  </article>;
}
