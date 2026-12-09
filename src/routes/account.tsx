import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowDownToLine, FileText, LogOut, Mail, Package, Printer, RefreshCw, ShieldCheck, Eye, EyeOff } from "lucide-react";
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

function OrderProgress({ status, delivery }: { status: string; delivery: boolean }) {
  const steps = delivery
    ? ["paid", "processing", "ready_for_dispatch", "shipped", "delivered"]
    : ["paid", "processing", "ready_for_collection", "completed"];
  const labels = delivery
    ? ["Paid", "Preparing", "Dispatch ready", "Shipped", "Delivered"]
    : ["Paid", "Preparing", "Ready for pickup", "Collected"];
  const current = steps.indexOf(status);
  if (status === "cancelled") return <p className="mt-3 text-xs font-semibold text-destructive">This order was cancelled.</p>;
  const activeIndex = current >= 0 ? current : status === "completed" ? steps.length - 1 : -1;
  return <ol aria-label="Order progress" className="mt-4 grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
    {labels.map((label, index) => <li key={label} className="min-w-0">
      <div className={`h-1.5 rounded-full ${index <= activeIndex ? "bg-primary" : "bg-muted"}`} />
      <p className={`mt-1 text-[10px] leading-tight ${index <= activeIndex ? "font-bold text-foreground" : "text-muted-foreground"}`}>{label}</p>
    </li>)}
  </ol>;
}

function CustomerAccountPage() {
  const [email, setEmail] = useState("");
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [portal, setPortal] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [authMode, setAuthMode] = useState<"password" | "signup" | "otp" | "magic">("password");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);\n  const [recoveryMode, setRecoveryMode] = useState(false);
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
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {\n      if (event === "PASSWORD_RECOVERY") setRecoveryMode(true);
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

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = email.trim().toLowerCase();
    if (!normalized) return;
    setSending(true);
    try {
      if (authMode === "signup") {
        const { error: authError } = await supabase.auth.signUp({
          email: normalized,
          password,
          options: { emailRedirectTo: `${window.location.origin}/account` },
        });
        if (authError) throw authError;
        toast.success("Account created. Check your email to verify your address before signing in.");
        setAuthMode("password");
      } else if (authMode === "password") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: normalized, password });
        if (authError) throw authError;
      } else if (authMode === "magic") {\n        const { error: authError } = await supabase.auth.signInWithOtp({ email: normalized, options: { emailRedirectTo: `${window.location.origin}/account` } });\n        if (authError) throw authError;\n        toast.success("Secure sign-in link sent. Check your email.");\n      } else if (!otpSent) {
        const { error: authError } = await supabase.auth.signInWithOtp({
          email: normalized,
          options: { shouldCreateUser: true },
        });
        if (authError) throw authError;
        setOtpSent(true);
        toast.success("A one-time code has been requested. Check your email.");
      } else {
        const { error: authError } = await supabase.auth.verifyOtp({
          email: normalized,
          token: otp.trim(),
          type: "email",
        });
        if (authError) throw authError;
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't complete sign-in. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const signInWithGoogle = async () => {
    setSending(true);
    try {
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/account` },
      });
      if (authError) throw authError;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Google sign-in is not available yet.");
      setSending(false);
    }
  };

  const resetPassword = async () => {
    const normalized = email.trim().toLowerCase();
    if (!normalized) {
      toast.error("Enter your email address first.");
      return;
    }
    setSending(true);
    try {
      const { error: authError } = await supabase.auth.resetPasswordForEmail(normalized, {
        redirectTo: `${window.location.origin}/account`,
      });
      if (authError) throw authError;
      toast.success("Password reset instructions sent. Check your email.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't send the reset email.");
    } finally {
      setSending(false);
    }
  };

  const saveNewPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password.length < 8) {
      toast.error("Use a password with at least 8 characters.");
      return;
    }
    setSending(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setRecoveryMode(false);
      setPassword("");
      toast.success("Your password has been updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't update your password.");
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
            <h2 className="mt-4 text-xl font-bold">Access your orders & prints</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Sign in with the same email used for your shop orders or print requests. Your account is optional — guest checkout remains available.</p>
            <button type="button" onClick={() => void signInWithGoogle()} disabled={sending} className="mt-5 inline-flex h-12 w-full items-center justify-center gap-3 rounded-lg border bg-background px-5 text-sm font-bold hover:bg-muted disabled:opacity-60"><span className="text-base font-extrabold">G</span> Continue with Google</button>
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" /> OR USE EMAIL <span className="h-px flex-1 bg-border" /></div>
            <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1">
              <button type="button" onClick={() => { setAuthMode("password"); setOtpSent(false); }} className={`rounded-md px-2 py-2 text-xs font-semibold ${authMode === "password" ? "bg-background shadow-sm" : "text-muted-foreground"}`}>Password</button>
              <button type="button" onClick={() => { setAuthMode("signup"); setOtpSent(false); }} className={`rounded-md px-2 py-2 text-xs font-semibold ${authMode === "signup" ? "bg-background shadow-sm" : "text-muted-foreground"}`}>Create account</button>
              <button type="button" onClick={() => { setAuthMode("otp"); setOtpSent(false); setOtp(""); }} className={`rounded-md px-2 py-2 text-xs font-semibold ${authMode === "otp" ? "bg-background shadow-sm" : "text-muted-foreground"}`}>Email code</button>\n              <button type="button" onClick={() => { setAuthMode("magic"); setOtpSent(false); }} className={`rounded-md px-2 py-2 text-xs font-semibold ${authMode === "magic" ? "bg-background shadow-sm" : "text-muted-foreground"}`}>Email link</button>
            </div>
            <form onSubmit={handleAuth} className="mt-4 space-y-3">
              <label htmlFor="account-email" className="block text-sm font-semibold">Email address</label>
              <input id="account-email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="h-12 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
              {(authMode === "password" || authMode === "signup") && <div><label htmlFor="account-password" className="mb-1 block text-sm font-semibold">Password</label><div className="relative"><input id="account-password" type={showPassword ? "text" : "password"} required minLength={8} autoComplete={authMode === "signup" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className="h-12 w-full rounded-lg border bg-background px-3 pr-11 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></div>}
              {authMode === "otp" && otpSent && <div><label htmlFor="account-otp" className="mb-1 block text-sm font-semibold">6-digit email code</label><input id="account-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={otp} onChange={(event) => setOtp(event.target.value.replace(/\\D/g, "").slice(0, 6))} placeholder="Enter code" className="h-12 w-full rounded-lg border bg-background px-3 text-sm tracking-[0.3em] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" /></div>}
              <button type="submit" disabled={sending} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60">{sending ? "Please wait…" : authMode === "signup" ? "Create customer account" : authMode === "otp" ? (otpSent ? "Verify code & sign in" : "Send one-time code") : authMode === "magic" ? "Email me a sign-in link" : "Sign in to account"} <ShieldCheck className="h-4 w-4" /></button>
            </form>
            {authMode === "password" && <button type="button" onClick={() => void resetPassword()} disabled={sending} className="mt-3 text-xs font-semibold text-primary hover:underline">Forgot password?</button>}
            {authMode === "otp" && otpSent && <button type="button" onClick={() => setOtpSent(false)} className="mt-3 block text-xs font-semibold text-primary hover:underline">Send a new code</button>}
            <p className="mt-3 text-xs text-muted-foreground">Secure access is linked to your verified email. Existing customers can continue using the Email link option. The 6-digit code requires the Supabase email template to be configured for OTP delivery.</p>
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

      {recoveryMode && (
        <form onSubmit={saveNewPassword} className="mt-8 max-w-lg rounded-2xl border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-bold">Choose a new password</h2>
          <p className="mt-2 text-sm text-muted-foreground">Use at least 8 characters. Your password will replace the old one.</p>
          <label htmlFor="recovery-password" className="mt-4 block text-sm font-semibold">New password</label>
          <input id="recovery-password" type="password" minLength={8} required autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 h-12 w-full rounded-lg border bg-background px-3 text-sm" />
          <button type="submit" disabled={sending} className="mt-4 h-11 w-full rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-60">{sending ? "Saving…" : "Update password"}</button>
        </form>
      )}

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
    <p className="mt-2 text-xs text-muted-foreground">{date(order.createdAt)} · {order.fulfilmentMethod === "delivery" ? "Delivery" : "Shop collection"}</p>\n    <OrderProgress status={order.status} delivery={order.fulfilmentMethod === "delivery"} />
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
    <div className="mt-3 rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">Job progress: <strong className="text-foreground">{printStatusLabel[job.status] || job.status}</strong></div>
    {job.details && <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{job.details}</p>}
    {job.quoteKes !== null && job.quoteKes !== undefined && <div className="mt-3 rounded-lg bg-muted/50 p-3 text-sm"><div className="flex justify-between"><span className="text-muted-foreground">Quote</span><strong>{money(job.quoteKes)}</strong></div><div className="mt-1 flex justify-between"><span className="text-muted-foreground">Deposit recorded</span><strong>{money(job.depositKes)}</strong></div><div className="mt-1 flex justify-between"><span className="text-muted-foreground">Balance</span><strong>{money(Math.max(0, job.quoteKes - (job.depositKes || 0)))}</strong></div></div>}
    {job.attachments.length > 0 && <div className="mt-3 border-t pt-3"><p className="mb-2 text-xs font-bold">Your artwork</p><div className="space-y-2">{job.attachments.map((file, index) => <a key={index} href={file.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 text-xs font-medium text-primary hover:underline"><span className="truncate">{file.name}</span><ArrowDownToLine className="h-4 w-4 shrink-0" /></a>)}</div><p className="mt-2 text-[11px] text-muted-foreground">Private download links expire after five minutes.</p></div>}
    <div className="mt-4 flex flex-wrap gap-2 border-t pt-3"><Link to="/contact" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted">Ask about this job</Link><a href={waLink(`Hello Ngara Tech Hub, I would like to repeat print job ${job.reference} (${job.service}). Please confirm the current price and timeline. I can re-send the artwork if needed.`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90">Repeat this print job</a></div>
  </article>;
}
