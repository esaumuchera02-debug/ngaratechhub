import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { ArrowRight, Compass, X } from "lucide-react";
import { readConsent, CONSENT_EVENT } from "@/lib/consent";

type TourStep = { selector: string; title: string; body: string };
const HOME_STEPS: TourStep[] = [
  { selector: '[data-tour="home-services"]', title: "Printing made simple", body: "Explore printing and photocopying services, compare options and start an order online." },
  { selector: 'a[href="/shop"]', title: "Shop everyday tech", body: "Browse phone accessories and add what you need to your cart." },
  { selector: 'a[href="/cart"]', title: "Cart, account & tracking", body: "Review your cart, sign in to your account or track an order from the site navigation." },
  { selector: 'a[href^="https://wa.me/254769705399"]', title: "Need a hand?", body: "Chat with Ngara Tech Hub on WhatsApp, or use Lulu for quick help." },
];
const BULK_STEPS: TourStep[] = [
  { selector: "#bulk-artwork-upload", title: "Upload your PDFs", body: "Add up to five PDFs. We detect each document’s page count automatically; pages per copy lock to that count while copies stay editable." },
  { selector: '[data-tour="bulk-print-options"]', title: "Choose print options", body: "Choose paper size, colour, paper, binding and turnaround to match your job." },
  { selector: '[data-tour="bulk-live-price"]', title: "Check your live price", body: "Your estimate updates as you change pages, copies and print options." },
  { selector: "#bulk-quote-options", title: "Place your order", body: "Choose single- or double-sided printing, then add the job to your cart for online payment or continue on WhatsApp." },
];

export function GuidedSiteTour() {
  const pathname = useRouterState({ select: state => state.location.pathname });
  const isBulk = pathname.includes("/bulk-printing");
  const steps = useMemo(() => isBulk ? BULK_STEPS : HOME_STEPS, [isBulk]);
  const tourKey = isBulk ? "nth-tour-bulk-v1" : "nth-tour-home-v1";
  const [stepIndex, setStepIndex] = useState<number | null>(null);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [consentReady, setConsentReady] = useState(() => Boolean(readConsent()));
  const close = useCallback((complete: boolean) => {
    if (complete) {
      try { window.localStorage.setItem(tourKey, "seen"); } catch { /* storage may be unavailable */ }
    }
    setStepIndex(null);
    setTarget(null);
  }, [tourKey]);

  useEffect(() => {
    const update = () => setConsentReady(Boolean(readConsent()));
    window.addEventListener(CONSENT_EVENT, update);
    return () => window.removeEventListener(CONSENT_EVENT, update);
  }, []);

  useEffect(() => {
    setStepIndex(null);
    setTarget(null);
    if (!consentReady) return;
    try { if (window.localStorage.getItem(tourKey) === "seen") return; } catch { return; }
    const timer = window.setTimeout(() => setStepIndex(0), 1300);
    return () => window.clearTimeout(timer);
  }, [consentReady, tourKey, pathname]);

  useEffect(() => {
    if (stepIndex === null) return;
    let attempts = 0;
    let timer = 0;
    const locate = () => {
      const found = document.querySelector<HTMLElement>(steps[stepIndex]?.selector);
      if (found) {
        setTarget(found);
        found.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
      } else if (attempts++ < 8) {
        timer = window.setTimeout(locate, 250);
      }
    };
    locate();
    return () => window.clearTimeout(timer);
  }, [stepIndex, steps]);

  useEffect(() => {
    if (!target || stepIndex === null) return;
    const previous = target.style.getPropertyValue("outline");
    const previousOffset = target.style.getPropertyValue("outline-offset");
    const previousPosition = target.style.getPropertyValue("position");
    target.style.setProperty("outline", "3px solid var(--brand)");
    target.style.setProperty("outline-offset", "5px");
    target.style.setProperty("position", target.style.position || "relative");
    target.style.setProperty("z-index", "80");
    return () => {
      target.style.setProperty("outline", previous);
      target.style.setProperty("outline-offset", previousOffset);
      target.style.removeProperty("z-index");
      target.style.setProperty("position", previousPosition);
    };
  }, [target, stepIndex]);

  const start = () => {
    setStepIndex(0);
    setTarget(null);
  };
  const next = () => {
    if (stepIndex === null) return;
    if (stepIndex >= steps.length - 1) close(true);
    else setStepIndex(stepIndex + 1);
  };
  const active = stepIndex === null ? null : steps[stepIndex];
  return (
    <>
      {stepIndex === null && (
        <button type="button" onClick={start} aria-label="Take a quick site tour" className="fixed bottom-24 left-3 z-[45] inline-flex items-center gap-2 rounded-full border border-brand/30 bg-card/95 px-3 py-2 text-xs font-semibold text-foreground shadow-lg backdrop-blur transition hover:border-brand hover:text-brand md:bottom-5 md:left-5">
          <Compass className="h-4 w-4 text-brand" /> Take a quick tour
        </button>
      )}
      {active && (
        <div className="fixed inset-0 z-[70] pointer-events-none" aria-live="polite">
          <div className="absolute inset-0 bg-black/35" />
          <section role="dialog" aria-modal="false" aria-labelledby="site-tour-title" className="pointer-events-auto absolute inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] mx-auto w-auto max-w-md rounded-2xl border border-brand/30 bg-card p-4 text-card-foreground shadow-2xl md:bottom-6 md:left-6 md:right-auto md:mx-0">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-brand">Quick tour · {stepIndex! + 1} of {steps.length}</p><h2 id="site-tour-title" className="mt-1 text-base font-bold">{active.title}</h2></div>
              <button type="button" onClick={() => close(true)} aria-label="Skip tour" className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"><X className="h-4 w-4" /></button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{active.body}</p>
            <div className="mt-4 flex items-center justify-between gap-3">
              <button type="button" onClick={() => close(true)} className="text-xs font-semibold text-muted-foreground underline underline-offset-4">Skip tour</button>
              <button type="button" onClick={next} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-brand px-4 text-xs font-bold text-brand-foreground shadow-sm">{stepIndex === steps.length - 1 ? "Done" : "Next"} <ArrowRight className="h-4 w-4" /></button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
