import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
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
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [portal, setPortal] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [authMode, setAuthMode] = useState<"password" | "signup" | "otp" | "magic" | "forgot">("password");
  const [fullName, setFullName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [error, setError] = useState("");

  const loadPortal = async (accessToken: string) => {
    setLoading(true);
    setError("");
    try {
      // The shared login portal serves customers and staff. Route admins to their dashboard
      // using the database role, never a user-selected role or email-address check.
      const { data: authData } = await supabase.auth.getUser();
      if (authData.user) {
        const { data: isAdmin, error: roleError } = await supabase.rpc("has_role", {
          _user_id: authData.user.id,
          _role: "admin",
        });
        if (!roleError && isAdmin) {
          setPortal(null);
          setSessionEmail(authData.user.email ?? null);
          await navigate({ to: "/admin" });
          return;
        }
      }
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
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setRecoveryMode(true);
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
      if (authMode === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(normalized, {
          redirectTo: `${window.location.origin}/account`,
        });
        if (authError) throw authError;
        toast.success("Password reset instructions sent. Check your email.");
        setAuthMode("password");
        return;
      } else if (authMode === "signup") {
        if (password !== confirmPassword) {
          toast.error("Your passwords do not match.");
          return;
        }
        const { error: authError } = await supabase.auth.signUp({
          email: normalized,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/account`,
            data: { full_name: fullName.trim() },
          },
        });
        if (authError) throw authError;
        setVerificationPending(true);
        setAuthMode("password");
        setPassword("");
        setConfirmPassword("");
        toast.success("Account created. Check your inbox for the verification link.");
      } else if (authMode === "password") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: normalized, password });
        if (authError) throw authError;
      } else if (authMode === "magic") {
        const { error: authError } = await supabase.auth.signInWithOtp({ email: normalized, options: { emailRedirectTo: `${window.location.origin}/account` } });
        if (authError) throw authError;
        toast.success("Secure sign-in link sent. Check your email.");
      } else if (!otpSent) {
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


  const handleGoogleSignIn = async () => {
    setSending(true);
    try {
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/account`,
          queryParams: { prompt: "select_account" },
        },
      });
      if (authError) throw authError;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Google sign-in is unavailable. Please try email and password.");
      setSending(false);
    }
  };

  const resendVerification = async () => {
    const normalized = email.trim().toLowerCase();
    if (!normalized) {
      toast.error("Enter the email address you used to create your account.");
      return;
    }
    setSending(true);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: normalized,
        options: { emailRedirectTo: `${window.location.origin}/account` },
      });
      if (resendError) throw resendError;
      toast.success("If this account is awaiting verification, a new email has been requested. Check your inbox and spam folder.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't request another verification email.");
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
      {(sessionEmail || loading) && (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="eyebrow">CUSTOMER SELF-SERVICE</p><h1 className="display mt-2 text-3xl md:text-4xl">My Orders & Files</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Track print jobs, view shop orders and access your documents in one place.</p></div>
          {sessionEmail && <button type="button" onClick={() => void signOut()} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-muted"><LogOut className="h-4 w-4" /> Sign out</button>}
        </div>
      )}

      {!sessionEmail && !loading && (
        <div className="mx-auto mt-8 grid w-full max-w-5xl items-stretch gap-5 md:grid-cols-[0.92fr_1.08fr]">
          <div className="relative flex min-h-[560px] flex-col overflow-hidden rounded-[2rem] border border-border/70 bg-gradient-to-br from-[#eef8f3] via-[#f8fbf9] to-[#e6f4ed] p-6 shadow-[0_24px_80px_-32px_rgba(15,23,42,0.20)] dark:from-[#142a22] dark:via-[#17251f] dark:to-[#1b382b] sm:p-8">
            <div className="flex items-center gap-3"><img src="/icon-512.png" alt="" className="h-11 w-11 rounded-xl object-cover" /><span className="text-sm font-extrabold tracking-tight text-foreground">NGARA TECH HUB</span></div>
            <div className="relative mx-auto mt-8 flex w-full max-w-[390px] flex-1 items-center justify-center">
              <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#35b779]/10 blur-2xl" />
              <svg viewBox="0 0 420 390" role="img" aria-label="Friendly character waving while using a laptop" className="relative z-10 h-auto w-full max-w-[390px] drop-shadow-xl">
                <ellipse cx="210" cy="352" rx="158" ry="18" fill="#183b2c" opacity=".10"/>
                <path d="M83 303c-3-26 20-44 48-43l75 4 82-5c34-2 59 19 54 48l-8 35H91z" fill="#8fbca6"/>
                <path d="M117 303c20-24 55-31 88-24 29 7 56 6 82-1 24-6 48 2 59 20l-12 28H112z" fill="#b6d2c3"/>
                <path d="M130 314c-18 16-27 31-20 43 7 11 27 12 45 4l40-18-17-26zM254 315c18 16 28 31 21 43-7 11-27 12-45 4l-40-18 17-26z" fill="#26343a"/>
                <path d="M116 350l42 9 20-12-17-13-45 5zM241 347l19 12 42-9-1-11-45-5z" fill="#f7f7f2"/>
                <path d="M155 189c-26 9-42 39-39 72l7 62h82l-1-88c-1-32-21-54-49-46zM248 185c27 0 47 20 49 48l6 90h-91l-2-90c-1-28 12-48 38-48z" fill="#f4eee3"/>
                <path d="M147 198c-14 8-22 24-21 43l5 53 28-2-2-50 14-34zM251 193c16 4 27 19 29 39l5 55-27 4-8-56-16-27z" fill="#e7dfd2"/>
                <path d="M158 118c-1-38 22-65 57-65 35 0 59 25 58 62l-4 37c-3 29-23 48-54 48-30 0-51-20-54-48z" fill="#a96743"/>
                <path d="M157 117c-2-42 20-71 59-71 28 0 48 15 55 42-15-10-30-12-43-8-18 5-31 18-47 17-8 0-16 8-24 20z" fill="#382a27"/>
                <path d="M165 101c6-24 24-41 48-43 25-2 44 11 54 33-22-9-37-4-50 7-14 11-32 8-52 3z" fill="#49332d"/>
                <ellipse cx="187" cy="128" rx="5" ry="7" fill="#2a2523"/><ellipse cx="235" cy="128" rx="5" ry="7" fill="#2a2523"/>
                <path d="M197 154c9 8 20 8 29 0" fill="none" stroke="#743c32" strokeWidth="4" strokeLinecap="round"/>
                <path d="M183 112c7-5 14-5 21-1M226 111c7-5 14-4 20 1" fill="none" stroke="#382a27" strokeWidth="4" strokeLinecap="round"/>
                <path d="M275 207c10-20 12-44 9-65-2-11 3-18 10-17 8 1 9 11 9 21l-1 19c6-15 12-22 19-18 7 4 2 15-3 26 8-11 16-14 21-7 5 7-4 18-12 27-8 10-19 21-34 26z" fill="#a96743"/>
                <path d="M275 211c-8 12-14 28-16 42l30 9c9-21 14-36 15-54z" fill="#f4eee3"/>
                <path d="M114 250c-13 9-19 26-18 43l3 28 30-2-1-41z" fill="#a96743"/>
                <rect x="145" y="245" width="158" height="91" rx="10" fill="#b9c5c7" transform="rotate(-5 145 245)"/>
                <path d="M135 327l165-15 35 15c3 2 2 6-2 7l-168 16c-4 0-7-1-10-4z" fill="#dce4e3"/>
                <path d="M173 338l111-10" stroke="#8b9a9b" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </div>
            <div className="relative z-10 mt-4 text-center">
              <h2 className="text-4xl font-black tracking-tight text-[#173d2d] dark:text-[#e5f6ec] sm:text-5xl">Hello!</h2>
              <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#536d60] dark:text-[#c0d8ca]">Welcome to Ngara Tech Hub. Your place for printing, phone accessories and keeping track of every order.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-2"><span className="rounded-full bg-white/80 px-4 py-2 text-xs font-semibold text-[#2c654b] shadow-sm dark:bg-white/10 dark:text-[#d8f0e1]">Print services</span><span className="rounded-full bg-white/80 px-4 py-2 text-xs font-semibold text-[#2c654b] shadow-sm dark:bg-white/10 dark:text-[#d8f0e1]">Phone accessories</span></div>
            </div>
          </div>
          <div className="min-w-0 overflow-hidden rounded-[2rem] border border-border/70 bg-card shadow-[0_24px_80px_-32px_rgba(15,23,42,0.24)]">
            <div className="px-6 pb-8 pt-8 sm:px-10 sm:pt-10">
            <div className="px-6 pb-8 pt-8 sm:px-10 sm:pt-10">
              <div className="mb-7 flex items-center justify-between">
                <Link to="/" aria-label="Ngara Tech Hub home" className="inline-flex items-center gap-3">
                  <img src="/icon-512.png" alt="" className="h-11 w-11 rounded-xl object-cover" />
                  <span className="text-sm font-extrabold tracking-tight">NGARA TECH HUB</span>
                </Link>
                <span className="rounded-full bg-[#35b779]/10 px-3 py-1.5 text-[11px] font-bold text-[#269d68]">ACCOUNT PORTAL</span>
              </div>
              <div className="mx-auto mb-7 max-w-md text-center">
                <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                  {authMode === "signup" ? <Package className="h-6 w-6" /> : authMode === "forgot" ? <Mail className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}
                </div>
                <h2 className="text-3xl font-extrabold tracking-tight sm:text-[2.1rem]">
                  {authMode === "signup" ? "Create Account" : authMode === "forgot" ? "Forgot Password?" : "Log in"}
                </h2>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                  {authMode === "signup" ? "Create an account to track your orders, print jobs and invoices." : authMode === "forgot" ? "Enter your email address and we'll send you a secure password reset link." : "Customers can view orders and print jobs here. Staff accounts are securely directed to the admin dashboard after sign-in."}
                </p>
              </div>
              <form onSubmit={handleAuth} className="mx-auto max-w-md space-y-4">
                {authMode === "signup" && (
                  <label className="relative block">
                    <span className="sr-only">Full name</span>
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"><Package className="h-[18px] w-[18px]" /></span>
                    <input type="text" required autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Full name" className="h-14 w-full rounded-full border border-transparent bg-muted/70 pl-12 pr-5 text-sm outline-none transition focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/10" />
                  </label>
                )}
                <label className="relative block">
                  <span className="sr-only">Email address</span>
                  <Mail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                  <input id="account-email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email address" className="h-14 w-full rounded-full border border-transparent bg-muted/70 pl-12 pr-5 text-sm outline-none transition focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/10" />
                </label>
                {(authMode === "password" || authMode === "signup") && (
                  <>
                    <label className="relative block">
                      <span className="sr-only">Password</span>
                      <ShieldCheck className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                      <input id="account-password" type={showPassword ? "text" : "password"} required minLength={8} autoComplete={authMode === "signup" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password (at least 8 characters)" className="h-14 w-full rounded-full border border-transparent bg-muted/70 pl-12 pr-12 text-sm outline-none transition focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/10" />
                      <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button>
                    </label>
                    {authMode === "signup" && (
                      <label className="relative block">
                        <span className="sr-only">Confirm password</span>
                        <ShieldCheck className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                        <input type={showPassword ? "text" : "password"} required minLength={8} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Confirm password" className="h-14 w-full rounded-full border border-transparent bg-muted/70 pl-12 pr-5 text-sm outline-none transition focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/10" />
                      </label>
                    )}
                  </>
                )}
                {authMode === "otp" && otpSent && (
                  <input id="account-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit email code" className="h-14 w-full rounded-full border border-transparent bg-muted/70 px-5 text-center text-sm tracking-[0.3em] outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10" />
                )}
                {verificationPending && authMode === "password" && (
                  <div className="mx-auto mt-5 max-w-md rounded-xl border border-primary/20 bg-primary/5 p-4 text-center">
                    <p className="text-sm font-semibold">Verify your email address</p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">We requested a verification email for {email}. Check your inbox, spam and promotions folders. You must verify before signing in.</p>
                    <button type="button" disabled={sending} onClick={() => void resendVerification()} className="mt-3 text-sm font-bold text-primary underline-offset-4 hover:underline disabled:opacity-50">{sending ? "Requesting…" : "Resend verification email"}</button>
                  </div>
                )}
                {authMode === "password" && (
                  <div className="flex items-center justify-end px-1">
                    <button type="button" onClick={() => setAuthMode("forgot")} className="text-xs font-bold text-[#269d68] hover:underline">Forgot password?</button>
                  </div>
                )}
                <button type="submit" disabled={sending} className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#35b779] px-6 text-sm font-bold text-white shadow-lg shadow-[#35b779]/20 transition hover:-translate-y-0.5 hover:bg-[#279e68] hover:shadow-xl disabled:translate-y-0 disabled:opacity-60">
                  {sending ? "Please wait…" : authMode === "signup" ? "Create Account" : authMode === "forgot" ? "Send Reset Link" : authMode === "otp" ? (otpSent ? "Verify Code & Sign In" : "Send One-Time Code") : authMode === "magic" ? "Email Me a Sign-in Link" : "Login"}
                  {!sending && <ShieldCheck size={17} />}
                </button>
              </form>
              {authMode === "password" && (
                <div className="mx-auto mt-5 max-w-md">
                  <div className="relative my-5 flex items-center">
                    <div className="flex-1 border-t border-border" />
                    <span className="px-3 text-xs font-medium text-muted-foreground">OR CONTINUE WITH</span>
                    <div className="flex-1 border-t border-border" />
                  </div>
                  <button type="button" onClick={() => void handleGoogleSignIn()} disabled={sending} className="inline-flex h-14 w-full items-center justify-center gap-3 rounded-full border border-border bg-background px-6 text-sm font-semibold text-foreground shadow-sm transition hover:-translate-y-0.5 hover:bg-muted disabled:opacity-60">
                    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.05 13.22l7.98 6.19C11.96 13.72 17.45 9.5 24 9.5Z" transform="translate(0 4)"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.9c-.58 2.96-2.26 5.48-4.77 7.18l7.73 6C44.37 38.05 46.98 31.94 46.98 24.55Z"/><path fill="#FBBC05" d="M10.03 28.59A14.4 14.4 0 0 1 9.25 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.54 2.58 10.78l7.45-6.19Z" transform="translate(1 0)"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6c-2.14 1.44-4.88 2.3-8.17 2.3-6.55 0-12.04-4.22-14.02-10.09l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" transform="translate(0 -1)"/></svg>
                    Continue with Google
                  </button>
                </div>
              )}
              {authMode === "password" && (
                <>
                  <p className="mt-6 text-center text-sm text-muted-foreground">Don't have an account?{" "}
                    <button type="button" onClick={() => { setAuthMode("signup"); setPassword(""); setConfirmPassword(""); setVerificationPending(false); }} className="font-extrabold text-[#269d68] hover:underline">Sign up here</button>
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
                    <button type="button" onClick={() => setAuthMode("magic")} className="font-semibold hover:text-primary">Email sign-in link</button>
                    <button type="button" onClick={() => { setAuthMode("otp"); setOtpSent(false); setOtp(""); }} className="font-semibold hover:text-primary">One-time code</button>
                  </div>
                </>
              )}
              {authMode === "signup" && (
                <p className="mt-6 text-center text-sm text-muted-foreground">Already have an account?{" "}
                  <button type="button" onClick={() => { setAuthMode("password"); setPassword(""); setConfirmPassword(""); setVerificationPending(false); }} className="font-extrabold text-primary hover:underline">Sign in here</button>
                </p>
              )}
              {authMode === "forgot" && <button type="button" onClick={() => setAuthMode("password")} className="mt-6 block w-full text-center text-sm font-bold text-primary hover:underline">Back to Login</button>}
              {(authMode === "magic" || authMode === "otp") && <button type="button" onClick={() => setAuthMode("password")} className="mt-6 block w-full text-center text-sm font-bold text-primary hover:underline">Back to Login</button>}
            </div>
            <div className="border-t bg-muted/35 px-6 py-4 text-center sm:px-10">
              <p className="text-xs leading-5 text-muted-foreground">Your account gives you access to shop orders, print job updates and invoices. Guest checkout is always available.</p>
            </div>
          </div>
          <p className="mt-5 text-center text-xs text-muted-foreground md:col-span-2">Secure customer and staff access · Ngara Tech Hub, Nairobi</p>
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
    <p className="mt-2 text-xs text-muted-foreground">{date(order.createdAt)} · {order.fulfilmentMethod === "delivery" ? "Delivery" : "Shop collection"}</p>
    <OrderProgress status={order.status} delivery={order.fulfilmentMethod === "delivery"} />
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
