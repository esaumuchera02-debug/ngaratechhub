import { useEffect, useRef, useState } from "react";
import { X, Sparkles, ShieldCheck, Smartphone, Headphones, Cable } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";

const STORAGE_KEY = "ngara_welcome_popup_state_v1";
const CONTACT_KEY = "ngara_welcome_contact_v1";
const DISMISS_DAYS = 30;

type PopupState = { dismissedUntil: number; claimed: boolean };
type SavedContact = { firstName: string; email: string; phone: string; marketingOptIn: boolean };

function readPopupState(): PopupState {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}") as Partial<PopupState>;
    return { dismissedUntil: Number(value.dismissedUntil) || 0, claimed: value.claimed === true };
  } catch {
    return { dismissedUntil: 0, claimed: false };
  }
}

function savePopupState(value: PopupState) {
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value)); } catch { /* Storage may be disabled. */ }
}

export function ShopWelcomePopup() {
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const openedRef = useRef(false);

  useEffect(() => {
    const current = readPopupState();
    if (current.claimed || current.dismissedUntil > Date.now()) return;
    let timer: number | undefined;
    let disposed = false;
    const show = () => {
      if (disposed || openedRef.current) return;
      openedRef.current = true;
      setOpen(true);
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable > 0 && window.scrollY / scrollable >= 0.2) show();
    };
    timer = window.setTimeout(show, 5000);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      disposed = true;
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const dismiss = () => {
    savePopupState({ ...readPopupState(), dismissedUntil: Date.now() + DISMISS_DAYS * 24 * 60 * 60 * 1000 });
    setOpen(false);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.trim().replace(/[\s()-]/g, "");
    if (!firstName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      toast.error("Enter your first name and a valid email address.");
      return;
    }
    if (normalizedPhone && !/^(?:\+254|254|0)?7\d{8}$/.test(normalizedPhone)) {
      toast.error("Enter a valid Kenyan mobile number, or leave it blank.");
      return;
    }
    setSubmitting(true);
    try {
      const client = supabase as unknown as SupabaseClient;
      const { error } = await client.from("welcome_offer_signups").insert({
        first_name: firstName.trim().slice(0, 80),
        email: normalizedEmail,
        phone: normalizedPhone || null,
        whatsapp_marketing_opt_in: marketingOptIn,
        source: "shop_welcome_popup",
      });
      if (error) throw error;
      const contact: SavedContact = { firstName: firstName.trim(), email: normalizedEmail, phone: normalizedPhone, marketingOptIn };
      try { window.localStorage.setItem(CONTACT_KEY, JSON.stringify(contact)); } catch { /* Contact capture is already saved server-side. */ }
      savePopupState({ dismissedUntil: 0, claimed: true });
      setOpen(false);
      toast.success("You're on the list! Your 5% welcome offer can be claimed at checkout after email verification.");
    } catch (error) {
      console.error("[ShopWelcomePopup] Could not save welcome offer signup", error);
      toast.error("We couldn't save your details. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="welcome-offer-title" className="relative grid max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-background shadow-2xl md:grid-cols-[0.9fr_1.1fr]">
        <button type="button" onClick={dismiss} aria-label="Close welcome offer" className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full border border-white/30 bg-background/90 text-foreground shadow-sm"><X className="h-4 w-4" /></button>
        <div className="relative flex min-h-36 flex-col justify-between overflow-hidden bg-[#172b43] p-5 text-white sm:min-h-64 sm:p-7">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full border-[28px] border-[#ff6f61]/25" />
          <div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#ff6f61]/20 blur-2xl" />
          <div className="relative flex items-center gap-2 text-xs font-extrabold tracking-[0.18em]"><span className="grid h-8 w-8 place-items-center rounded-xl bg-[#ff6f61]"><Sparkles className="h-4 w-4" /></span> NGARA TECH HUB</div>
          <div className="relative mt-5 flex items-end justify-center gap-3 sm:mt-10">
            <div className="grid h-20 w-20 place-items-center rounded-2xl border border-white/20 bg-white/10 shadow-xl sm:h-28 sm:w-28"><Smartphone className="h-10 w-10 text-[#ffb0a7] sm:h-14 sm:w-14" /></div>
            <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl border border-white/20 bg-white/10 sm:h-20 sm:w-20"><Headphones className="h-7 w-7 text-[#f9e79f] sm:h-9 sm:w-9" /></div>
            <div className="grid h-16 w-16 place-items-center rounded-2xl border border-white/20 bg-white/10 sm:h-24 sm:w-24"><Cable className="h-8 w-8 text-[#ffb0a7] sm:h-11 sm:w-11" /></div>
          </div>
          <p className="relative mt-4 text-xs font-medium text-white/75">Phone cases · Chargers · Audio · Everyday tech</p>
        </div>
        <div className="p-5 sm:p-8">
          <p className="text-[11px] font-extrabold tracking-[0.2em] text-[#e65f53]">A LITTLE WELCOME GIFT</p>
          <h2 id="welcome-offer-title" className="mt-2 text-2xl font-extrabold leading-tight text-[#172b43] dark:text-white sm:text-3xl">Get 5% off your first order</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Sign up for your welcome offer on phone cases, chargers and tech accessories.</p>
          <form onSubmit={submit} className="mt-5 space-y-3">
            <label className="block text-xs font-semibold">First name <span className="text-[#e65f53]">*</span><input required maxLength={80} autoComplete="given-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder="e.g. Amina" className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm outline-none transition focus:border-[#ff6f61] focus:ring-2 focus:ring-[#ff6f61]/20" /></label>
            <label className="block text-xs font-semibold">Email address <span className="text-[#e65f53]">*</span><input required type="email" maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm outline-none transition focus:border-[#ff6f61] focus:ring-2 focus:ring-[#ff6f61]/20" /></label>
            <label className="block text-xs font-semibold">WhatsApp number <span className="font-normal text-muted-foreground">(optional)</span><input type="tel" maxLength={20} autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="07XX XXX XXX" className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm outline-none transition focus:border-[#ff6f61] focus:ring-2 focus:ring-[#ff6f61]/20" /></label>
            <label className="flex items-start gap-2 text-[11px] leading-4 text-muted-foreground"><input type="checkbox" checked={marketingOptIn} onChange={(event) => setMarketingOptIn(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#ff6f61]" /><span>I'd like to receive occasional offers and updates on WhatsApp. Optional; I can opt out any time.</span></label>
            <button type="submit" disabled={submitting} className="flex h-12 w-full items-center justify-center rounded-xl bg-[#ff6f61] px-4 text-sm font-extrabold text-[#172b43] shadow-lg shadow-[#ff6f61]/20 transition hover:bg-[#ff8175] disabled:cursor-not-allowed disabled:opacity-60">{submitting ? "Saving your details…" : "Claim my 5% discount"}</button>
          </form>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5" /> One welcome offer per eligible first-time customer. Email verification is required at checkout.</p>
          <button type="button" onClick={dismiss} className="mt-3 w-full text-center text-xs text-muted-foreground underline underline-offset-4">No thanks</button>
        </div>
      </section>
    </div>
  );
}
