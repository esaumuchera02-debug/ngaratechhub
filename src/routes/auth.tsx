import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { privatePageHead } from "@/lib/seo";
import { Logo } from "@/components/site/Logo";

export const Route = createFileRoute("/auth")({
  head: () => privatePageHead("/auth", "Admin sign in — Ngara Tech Hub", "Sign in to manage Ngara Tech Hub products and customer enquiries."),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email")).trim();
    const password = String(fd.get("password"));
    setLoading(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) { toast.error(error.message); return; }
        toast.success("Signed in successfully.");
        await navigate({ to: "/admin" });
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/admin` },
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
    <section className="relative isolate flex min-h-[calc(100svh-7rem)] items-center justify-center overflow-hidden bg-surface px-4 py-12 sm:py-16">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top, hsl(var(--primary)/.13), transparent_58%)]" />
      <div className="w-full max-w-md">
        <div className="rounded-3xl border border-border/70 bg-card/90 p-6 shadow-2xl shadow-primary/5 backdrop-blur-xl sm:p-9">
          <div className="flex justify-center"><Logo /></div>
          <div className="mt-8 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary"><LockKeyhole className="h-6 w-6" /></span>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">{mode === "in" ? "Welcome back" : "Create your account"}</h1>
            <p className="mt-2 text-sm text-muted-foreground">Admin &amp; Staff Workspace</p>
          </div>

          <div className="mt-7 grid grid-cols-2 rounded-xl bg-muted p-1" role="tablist" aria-label="Account access">
            <button type="button" role="tab" aria-selected={mode === "in"} onClick={() => setMode("in")} className={`min-h-10 rounded-lg px-3 text-sm font-semibold transition-colors ${mode === "in" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>Admin Sign In</button>
            <button type="button" role="tab" aria-selected={mode === "up"} onClick={() => setMode("up")} className={`min-h-10 rounded-lg px-3 text-sm font-semibold transition-colors ${mode === "up" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>Create Account</button>
          </div>

          <form onSubmit={submit} className="mt-6 grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email address</Label>
              <div className="relative">
                <Mail aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="email" name="email" type="email" autoComplete="email" placeholder="name@company.com" required className="h-12 pl-10" />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <LockKeyhole aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete={mode === "in" ? "current-password" : "new-password"} minLength={8} required placeholder="At least 8 characters" className="h-12 pl-10 pr-12" />
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" size="lg" disabled={loading} className="mt-1 h-12 w-full font-bold">
              {loading ? "Please wait…" : mode === "in" ? "Sign in to workspace" : "Create account"}
            </Button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-2 border-t pt-5 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span>Secure account access · Ngara Tech Hub</span>
          </div>
        </div>
        <p className="mt-5 text-center text-xs text-muted-foreground">Authorised team access only. Contact your workspace administrator if you need help.</p>
      </div>
    </section>
  );
}
