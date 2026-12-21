import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { privatePageHead } from "@/lib/seo";
import { Logo } from "@/components/site/Logo";

export const Route = createFileRoute("/auth")({
  head: () => privatePageHead("/auth", "Admin sign in — Ngara Tech Hub", "Sign in to manage Ngara Tech Hub products and customer enquiries."),
  component: AuthPage,
});

type AuthMode = "in" | "up" | "forgot";

function AuthPage() {
  const [mode, setMode] = useState<AuthMode>("in");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [ageGuardianConfirmed, setAgeGuardianConfirmed] = useState(false);
  const navigate = useNavigate();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email")).trim().toLowerCase();
    const password = String(fd.get("password") || "");
    if (mode === "up" && !ageGuardianConfirmed) {
      toast.error("Please confirm you are 18 or older, or that you are a parent/guardian submitting this account request.");
      return;
    }
    setLoading(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/account`,
        });
        if (error) { toast.error(error.message); return; }
        toast.success("Password reset instructions sent. Check your email.");
        setMode("in");
        return;
      }
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) { toast.error(error.message); return; }
        toast.success("Signed in successfully.");
        await navigate({ to: "/admin" });
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/admin`,
            data: { age_guardian_confirmed_at: new Date().toISOString() },
          },
        });
        if (error) { toast.error(error.message); return; }
        if (data.session) await navigate({ to: "/admin" });
        else toast.success("Check your email to confirm your account.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="relative isolate min-h-[calc(100svh-7rem)] overflow-hidden bg-[#F4F7F9] px-4 py-8 sm:py-12 dark:bg-background">
      <div className="mx-auto grid min-h-[min(760px,calc(100svh-10rem))] w-full max-w-7xl items-stretch gap-6 md:grid-cols-[1.04fr_0.96fr] md:gap-8">
        <div className="relative flex min-h-[190px] flex-col justify-between overflow-hidden rounded-[1.5rem] bg-black p-5 shadow-[0_24px_80px_-32px_rgba(15,23,42,0.24)] md:min-h-[650px] md:rounded-[2rem] md:p-8 lg:p-10">
          <img src="/images/ngara-welcome-photo.jpg" alt="Ngara Tech Hub" className="absolute inset-0 h-full w-full object-cover opacity-70" loading="eager" fetchPriority="high" decoding="async" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/20 to-black/85" />
          <div className="relative z-10 flex items-center justify-between text-white">
            <Logo />
            <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] font-bold tracking-wide text-white backdrop-blur">TEAM WORKSPACE</span>
          </div>
          <div className="relative z-10 hidden max-w-xl text-white md:block">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.22em] text-white/75">NGARA TECH HUB · STAFF ACCESS</p>
            <h1 className="text-4xl font-black leading-tight tracking-tight lg:text-5xl">Your workspace, all in one place.</h1>
            <p className="mt-5 max-w-md text-base leading-7 text-white/85">Manage products, orders, printing requests and customer support from your secure team dashboard.</p>
            <div className="mt-7 flex flex-wrap gap-2">
              <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm">Shop management</span>
              <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm">Print orders</span>
              <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm">Customer care</span>
            </div>
          </div>
        </div>

        <div className="flex min-w-0 items-center justify-center rounded-[2rem] border border-black/5 bg-[#F7F9FB] px-5 py-8 shadow-[0_24px_80px_-32px_rgba(15,23,42,0.16)] sm:px-10 lg:px-12 dark:bg-card">
          <div className="w-full max-w-md">
            <div className="mb-8 flex items-center justify-between md:hidden">
              <Logo />
              <span className="rounded-full bg-[#4AB1EC]/15 px-3 py-1.5 text-[11px] font-bold text-[#168AC5]">TEAM ACCESS</span>
            </div>
            {mode === "forgot" && (
              <button type="button" onClick={() => setMode("in")} className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-[#168AC5] hover:underline">
                <ArrowLeft className="h-4 w-4" /> Back to login
              </button>
            )}
            <div className="text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#4AB1EC]/15 text-[#168AC5]"><LockKeyhole className="h-6 w-6" /></span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#101820] dark:text-foreground">
                {mode === "in" ? "Log in" : mode === "up" ? "Create Account" : "Forgot Password"}
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                {mode === "in" ? "Enter your email and password to securely access your workspace." : mode === "up" ? "Create a team account to get started with your workspace." : "Enter your email address to receive a secure password reset link."}
              </p>
            </div>

            {mode !== "forgot" && (
              <div className="mt-7 grid grid-cols-2 rounded-full bg-[#E9EEF2] p-1 dark:bg-muted" role="tablist" aria-label="Account access">
                <button type="button" role="tab" aria-selected={mode === "in"} onClick={() => setMode("in")} className={`min-h-10 rounded-full px-3 text-sm font-semibold transition-colors ${mode === "in" ? "bg-white text-black shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>Log in</button>
                <button type="button" role="tab" aria-selected={mode === "up"} onClick={() => setMode("up")} className={`min-h-10 rounded-full px-3 text-sm font-semibold transition-colors ${mode === "up" ? "bg-white text-black shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>Create Account</button>
              </div>
            )}

            <form onSubmit={submit} className="mt-7 grid gap-4">
              <div className="relative">
                <Mail aria-hidden className="pointer-events-none absolute left-5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#68727C]" />
                <input id="email" name="email" type="email" autoComplete="email" placeholder="Email address" required className="h-14 w-full rounded-full border border-transparent bg-white pl-12 pr-5 text-sm text-[#20262D] shadow-[0_5px_18px_rgba(16,24,40,0.06)] outline-none transition placeholder:text-[#69727C] focus:border-[#4AB1EC] focus:ring-4 focus:ring-[#4AB1EC]/20" />
              </div>
              {mode !== "forgot" && (
                <div className="relative">
                  <LockKeyhole aria-hidden className="pointer-events-none absolute left-5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#68727C]" />
                  <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete={mode === "in" ? "current-password" : "new-password"} minLength={8} required placeholder="Password" className="h-14 w-full rounded-full border border-transparent bg-white pl-12 pr-14 text-sm text-[#20262D] shadow-[0_5px_18px_rgba(16,24,40,0.06)] outline-none transition placeholder:text-[#69727C] focus:border-[#4AB1EC] focus:ring-4 focus:ring-[#4AB1EC]/20" />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-[#68727C] hover:bg-[#EEF3F6] hover:text-black">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              )}
              {mode === "up" && <label className="flex cursor-pointer items-start gap-2 rounded-2xl border border-black/10 bg-white px-4 py-3 text-xs leading-relaxed text-[#34404A] dark:border-border dark:bg-background dark:text-muted-foreground"><input type="checkbox" required checked={ageGuardianConfirmed} onChange={(event) => setAgeGuardianConfirmed(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" /><span>I confirm I am 18 or older, or I am the parent/guardian submitting this team account request and consenting to the processing needed to create and manage it.</span></label>}
              {mode === "in" && <div className="flex justify-end px-2"><button type="button" onClick={() => setMode("forgot")} className="text-xs font-semibold text-[#168AC5] hover:underline">Forgot Password?</button></div>}
              <button type="submit" disabled={loading} className="mt-1 inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#4AB1EC] px-6 text-sm font-extrabold text-black shadow-[0_10px_22px_rgba(74,177,236,0.24)] transition hover:-translate-y-0.5 hover:bg-[#35A5E4] hover:shadow-md disabled:translate-y-0 disabled:opacity-60">
                {loading ? "Please wait…" : mode === "in" ? "Login" : mode === "up" ? "Create Account" : "Continue"}
                {!loading && <ShieldCheck className="h-4 w-4" />}
              </button>
            </form>

            {mode === "in" && <p className="mt-7 text-center text-sm text-muted-foreground">Need a team account? <button type="button" onClick={() => setMode("up")} className="font-extrabold text-[#168AC5] hover:underline">Create Account</button></p>}
            {mode === "up" && <p className="mt-7 text-center text-sm text-muted-foreground">Already have an account? <button type="button" onClick={() => setMode("in")} className="font-extrabold text-[#168AC5] hover:underline">Log in</button></p>}
            <div className="mt-8 flex items-center justify-center gap-2 border-t border-black/10 pt-5 text-xs text-muted-foreground dark:border-border">
              <ShieldCheck className="h-4 w-4 text-[#168AC5]" />
              <span>Secure account access · Ngara Tech Hub</span>
            </div>
          </div>
        </div>
      </div>
      <p className="mx-auto mt-5 max-w-7xl text-center text-xs text-muted-foreground">Authorised team access only. Contact your workspace administrator if you need help.</p>
    </section>
  );
}
