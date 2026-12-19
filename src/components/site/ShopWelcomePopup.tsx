import { useEffect, useRef, useState } from "react";
import { X, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { submitWelcomeOfferSignup } from "@/lib/welcome-offer.functions";

const STORAGE_KEY = "ngara_welcome_popup_state_v1";
const CONTACT_KEY = "ngara_welcome_contact_v1";
const DISMISS_DAYS = 30;
const BRAND_BLUE = "#3AB7FF";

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
  const [ageGuardianConfirmed, setAgeGuardianConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const popupPhoto = "https://github.com/user-attachments/assets/857af4da-3a79-45bf-ae8f-0f442c5eb9bf";
  const openedRef = useRef(false);
  const saveSignup = useServerFn(submitWelcomeOfferSignup);

  useEffect(() => {
    const current = readPopupState();
    if (current.claimed || current.dismissedUntil > Date.now()) return;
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
    const timer = window.setTimeout(show, 5000);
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
    if (!ageGuardianConfirmed) { toast.error("Please confirm the adult or parent/guardian declaration."); return; }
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
      await saveSignup({ data: {
        firstName: firstName.trim().slice(0, 80),
        email: normalizedEmail,
        phone: normalizedPhone,
        marketingOptIn,
        ageGuardianConfirmed: true,
      } });
      const contact: SavedContact = { firstName: firstName.trim(), email: normalizedEmail, phone: normalizedPhone, marketingOptIn };
      try { window.localStorage.setItem(CONTACT_KEY, JSON.stringify(contact)); } catch { /* Contact capture is already saved server-side. */ }
      savePopupState({ dismissedUntil: 0, claimed: true });
      setOpen(false);
      toast.success("You're on the list! Your 5% welcome offer can be claimed at checkout after email verification.");
    } catch (error) {
      console.error("[ShopWelcomePopup] Could not save welcome offer signup", error);
      const message = error instanceof Error ? error.message : "Unknown signup error";
      toast.error(message.includes("welcome_offer_signups")
        ? "The welcome offer is temporarily unavailable. Please try again shortly."
        : "We couldn't save your details. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="welcome-offer-title" className="relative grid max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-border bg-card text-card-foreground shadow-2xl md:grid-cols-[0.9fr_1.1fr]">
        <button type="button" onClick={dismiss} aria-label="Close welcome offer" className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full border border-border bg-secondary text-secondary-foreground shadow-sm transition hover:bg-secondary/80"><X className="h-4 w-4" /></button>

        <div className="relative hidden min-h-44 flex-col justify-between overflow-hidden bg-card p-6 sm:min-h-[30rem] sm:p-8 md:flex">
          <div className="relative flex items-center gap-2 text-xs font-black tracking-[0.16em]">
            <span className="grid h-8 w-8 place-items-center rounded-lg text-black" style={{ backgroundColor: BRAND_BLUE }}>N</span>
            NGARA TECH HUB
          </div>
          <div className="relative mt-6 min-h-[10rem] flex-1 overflow-hidden rounded-2xl bg-[#f5f5f5] sm:min-h-0">
            <img src={popupPhoto} alt="Ngara Tech Hub customer smiling while using a smartphone" onLoad={() => setImageLoaded(true)} className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ease-out ${imageLoaded ? "opacity-100" : "opacity-0"}`} />
          </div>
          <p className="relative mt-4 text-xs font-medium text-muted-foreground">Accessories &amp; Prints<span style={{ color: BRAND_BLUE }}>.</span></p>
        </div>

        <div className="bg-card p-5 sm:p-8">
          <div className="relative -mx-5 -mt-5 mb-4 h-28 overflow-hidden bg-muted sm:-mx-8 sm:-mt-8 md:hidden">
            <img src={popupPhoto} alt="Ngara Tech Hub customer smiling while using a smartphone" onLoad={() => setImageLoaded(true)} className="h-full w-full object-cover object-[center_32%]" />
          </div>
          <p className="text-[11px] font-extrabold tracking-[0.2em]" style={{ color: "#168ACB" }}>WELCOME TO NGARA TECH HUB</p>
          <h2 id="welcome-offer-title" className="mt-2 text-2xl font-extrabold leading-tight text-foreground sm:text-3xl">Get 5% off your first online order</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Sign up for your welcome offer on phone accessories and everyday tech.</p>
          <form onSubmit={submit} className="mt-5 space-y-3">
            <label className="block text-xs font-semibold text-foreground">First name <span style={{ color: "#168ACB" }}>*</span><input required maxLength={80} autoComplete="given-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder="e.g. Amina" className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-[#3AB7FF] focus:ring-2 focus:ring-[#3AB7FF]/20" /></label>
            <label className="block text-xs font-semibold text-foreground">Email address <span style={{ color: "#168ACB" }}>*</span><input required type="email" maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-[#3AB7FF] focus:ring-2 focus:ring-[#3AB7FF]/20" /></label>
            <label className="block text-xs font-semibold text-foreground">WhatsApp number <span className="font-normal text-muted-foreground">(optional)</span><input type="tel" maxLength={20} autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="07XX XXX XXX" className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-[#3AB7FF] focus:ring-2 focus:ring-[#3AB7FF]/20" /></label>
            <label className="flex items-start gap-2 text-[11px] leading-4 text-muted-foreground"><input type="checkbox" checked={marketingOptIn} onChange={(event) => setMarketingOptIn(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0" style={{ accentColor: BRAND_BLUE }} /><span>I'd like to receive occasional offers and updates on WhatsApp. Optional; I can opt out any time.</span></label>
            <label className="flex items-start gap-2 text-[11px] leading-4 text-muted-foreground"><input type="checkbox" required checked={ageGuardianConfirmed} onChange={(event) => setAgeGuardianConfirmed(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0" style={{ accentColor: BRAND_BLUE }} /><span>I confirm I am 18 or older, or I am the parent/guardian submitting this welcome-offer request and consenting to the processing needed to manage it.</span></label>
            <button type="submit" disabled={submitting} className="flex h-12 w-full items-center justify-center rounded-xl px-4 text-sm font-extrabold text-black shadow-lg transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60" style={{ backgroundColor: BRAND_BLUE }}>{submitting ? "Saving your details…" : "Claim my 5% discount"}</button>
          </form>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[10px] text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5 shrink-0" /> One welcome offer per eligible first-time customer. Email verification is required at checkout.</p>
          <p className="mt-2 text-center text-[10px] leading-4 text-muted-foreground">Your details are used to manage the welcome offer and verify eligibility. WhatsApp marketing is optional. Read our <a href="/privacy" className="font-semibold underline">Privacy Policy</a>.</p>
          <button type="button" onClick={dismiss} className="mt-3 w-full text-center text-xs text-muted-foreground underline underline-offset-4">No thanks</button>
        </div>
      </section>
    </div>
  );
}
