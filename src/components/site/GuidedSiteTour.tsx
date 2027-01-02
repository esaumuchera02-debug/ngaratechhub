import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { ArrowRight, Compass, X } from "lucide-react";
import { readConsent, CONSENT_EVENT } from "@/lib/consent";

type TourStep = { selector: string; title: string; body: string };
const BULK_STEPS: TourStep[] = [
  { selector: "#bulk-artwork-upload", title: "Upload your PDFs", body: "Add up to five PDFs. We detect each document’s page count automatically; pages per copy lock to that count while copies stay editable." },
  { selector: '[data-tour="bulk-print-options"]', title: "Choose print options", body: "Set the paper size, colour, paper stock, binding and turnaround together. Scroll within this step to review every option." },
  { selector: '[data-tour="bulk-live-price"]', title: "Check your live price", body: "Your estimate updates as you change pages, copies and print options." },
  { selector: '[data-tour="bulk-order-action"]', title: "Place your order", body: "For A4, choose single- or double-sided printing and add the job to your cart or order on WhatsApp. For A3, request a custom quote from this same area." },
];
const SECTION_TOURS: Array<{ match: (path: string) => boolean; key: string; steps: TourStep[] }> = [
  { match: p => p === "/services" || p === "/services/", key: "services", steps: [
    { selector: "h1", title: "Explore printing services", body: "Browse our printing and photocopying services, or use the search to find the job you need." },
    { selector: '[data-tour="services-search"]', title: "Find the right service", body: "Search by job type, such as documents, stickers, cards or flyers, to narrow the service list." },
    { selector: '[data-tour="services-bulk-entry"]', title: "Need a large print run?", body: "Open the Bulk Printing calculator from this main-page shortcut to upload PDFs and get an estimate." },
  ] },
  { match: p => p.includes("photocopying"), key: "photocopy", steps: [
    { selector: "h1", title: "Photocopying in Nairobi", body: "See the types of documents and photocopying jobs we handle." },
    { selector: "#bulk-artwork-upload", title: "Set up a bulk job", body: "Enter document pages and copies, or upload PDFs where available to calculate your job." },
    { selector: 'a[href="/services"]', title: "Explore other print services", body: "Return to the full services directory to find another printing solution." },
  ] },
  { match: p => p.includes("/services/") || p.includes("/construction-printing"), key: "print-service", steps: [
    { selector: "h1", title: "Your printing service", body: "Start here for service details, suitable uses and available options." },
    { selector: '[data-tour="service-bulk-entry"]', title: "Configure larger jobs", body: "For multi-document or high-volume work, use the Bulk Printing calculator." },
    { selector: 'main a[href="/services"]', title: "Find another service", body: "Browse the complete printing services directory whenever you need something else." },
  ] },
  { match: p => p === "/shop" || p.startsWith("/shop/"), key: "shop", steps: [
    { selector: "h1", title: "Browse phone accessories", body: "Explore available accessories and open a product to see its details." },
    { selector: 'a[href^="/shop/"]', title: "Choose a product", body: "Check product information and available options before adding it to your cart." },
    { selector: '[data-tour="cart-trigger"]', title: "Open your cart", body: "Your cart opens in a slide-out drawer, where you can review items and continue to secure checkout." },
  ] },
  { match: p => p === "/cart", key: "cart", steps: [
    { selector: "h1", title: "Checkout", body: "Your cart is reviewed in the slide-out drawer. This screen is where you confirm contact details, delivery or collection, and payment." },
    { selector: '[data-tour="checkout-summary"]', title: "Check your order summary", body: "See the item count, subtotal, delivery note and estimated Ngara Rewards points before continuing." },
    { selector: '[data-tour="cart-checkout"]', title: "Complete checkout", body: "Follow Contact, Delivery and Pay. You can return to earlier steps whenever you need to make a change." },
  ] },
  { match: p => p === "/account" || p === "/auth", key: "account", steps: [
    { selector: "h1", title: "Your Ngara Tech Hub account", body: "Sign in or create an account to access your customer services." },
    { selector: 'a[href="/track-order"]', title: "Track an order", body: "You can also look up a guest order using its reference and checkout contact details." },
    { selector: 'a[href="/shop"]', title: "Keep shopping", body: "Browse accessories or return to printing services whenever you're ready." },
  ] },
  { match: p => p.startsWith("/track"), key: "tracking", steps: [
    { selector: "form", title: "Find your order", body: "Choose whether it was a shop or print order, then enter the order reference." },
    { selector: 'input[autocomplete="email"]', title: "Verify your details", body: "Enter the email or phone number used at checkout. Both details must match the order." },
    { selector: 'a[href="/account"]', title: "View your account", body: "Sign in to your account to see your order history and available customer information." },
  ] },
  { match: p => p === "/contact" || p === "/about", key: "help-about", steps: [
    { selector: "h1", title: "Get to know Ngara Tech Hub", body: "Find information about our services and how we support customers." },
    { selector: 'a[href^="https://wa.me/254769705399"]', title: "Talk to our team", body: "Use WhatsApp for enquiries and help with a specific job." },
    { selector: 'a[href="/services"]', title: "Explore our services", body: "See printing, photocopying and other services available from Ngara Tech Hub." },
  ] },
];
const DEFAULT_STEPS: TourStep[] = [
  { selector: "h1", title: "Welcome to this page", body: "Start with the page heading and the information provided here." },
  { selector: 'a[href="/services"]', title: "Explore printing", body: "Browse our printing and photocopying services." },
  { selector: 'a[href="/shop"]', title: "Shop accessories", body: "Visit the shop to browse phone accessories." },
];

export function GuidedSiteTour() {
  const pathname = useRouterState({ select: state => state.location.pathname });
  const tour = useMemo(() => {
    if (pathname.includes("/bulk-printing")) return { key: "bulk", steps: BULK_STEPS };
    const section = SECTION_TOURS.find(item => item.match(pathname));
    return section ? { key: section.key, steps: section.steps } : { key: "general", steps: DEFAULT_STEPS };
  }, [pathname]);
  const tourKey = "nth-site-tour-v3";
  const steps = tour.steps;
  const [stepIndex, setStepIndex] = useState<number | null>(null);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState<{ top: number; left: number; width: number } | null>(null);
  const [consentReady, setConsentReady] = useState(() => Boolean(readConsent()));
  const close = useCallback((complete: boolean) => {
    if (complete) {
      try { window.localStorage.setItem(tourKey, "seen"); } catch { /* storage may be unavailable */ }
    }
    setStepIndex(null);
    setTarget(null);
    setTooltipPosition(null);
  }, [tourKey]);

  useEffect(() => {
    const update = () => setConsentReady(Boolean(readConsent()));
    window.addEventListener(CONSENT_EVENT, update);
    return () => window.removeEventListener(CONSENT_EVENT, update);
  }, []);

  useEffect(() => {
    setStepIndex(null);
    setTarget(null);
    setTooltipPosition(null);
    const excluded = pathname === "/wrapped" || pathname.startsWith("/staff") || pathname.startsWith("/admin") || pathname.startsWith("/track") || pathname.startsWith("/checkout");
    if (!consentReady || excluded) return;
    try { if (window.localStorage.getItem(tourKey) === "seen") return; } catch { return; }
    const timer = window.setTimeout(() => setStepIndex(0), 1300);
    return () => window.clearTimeout(timer);
  }, [consentReady, tourKey, pathname]);

  useEffect(() => {
    if (stepIndex === null) return;
    let attempts = 0;
    let timer = 0;
    const locate = () => {
      const selector = steps[stepIndex]?.selector;
      const found = selector ? document.querySelector<HTMLElement>(selector) : null;
      if (found) {
        setTarget(found);
        found.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center", inline: "nearest" });
      } else if (attempts++ < 2) {
        timer = window.setTimeout(locate, 180);
      } else {
        // Skip unavailable optional targets quickly; completing the final missing step still records the tour as seen.
        if (stepIndex >= steps.length - 1) close(true);
        else setStepIndex(current => current === null ? null : current + 1);
      }
    };
    locate();
    return () => window.clearTimeout(timer);
  }, [stepIndex, steps, close]);

  useEffect(() => {
    if (!target || stepIndex === null) return;
    const properties = ["outline", "outline-offset", "position", "z-index", "pointer-events", "box-shadow"] as const;
    const previous = Object.fromEntries(properties.map(property => [property, target.style.getPropertyValue(property)]));
    target.style.setProperty("outline", "3px solid var(--brand)");
    target.style.setProperty("outline-offset", "5px");
    target.style.setProperty("position", target.style.position || "relative");
    target.style.setProperty("z-index", "95");
    target.style.setProperty("pointer-events", "none");
    target.style.setProperty("box-shadow", "0 0 0 3px var(--brand)");
    return () => {
      properties.forEach(property => {
        if (previous[property]) target.style.setProperty(property, previous[property]);
        else target.style.removeProperty(property);
      });
    };
  }, [target, stepIndex]);

  // Keep the tour card beside the highlighted element as the page scrolls or resizes.
  useEffect(() => {
    if (!target || stepIndex === null) { setTooltipPosition(null); return; }
    let frame = 0;
    const place = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = target.getBoundingClientRect();
        const margin = 12;
        const width = Math.min(380, window.innerWidth - margin * 2);
        const estimatedHeight = 190;
        const below = rect.bottom + estimatedHeight + 16 <= window.innerHeight;
        const top = below
          ? Math.min(window.innerHeight - estimatedHeight - margin, rect.bottom + 16)
          : Math.max(margin, rect.top - estimatedHeight - 16);
        const left = Math.max(margin, Math.min(window.innerWidth - width - margin, rect.left + rect.width / 2 - width / 2));
        setTooltipPosition({ top, left, width });
      });
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(place) : null;
    observer?.observe(target);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      observer?.disconnect();
    };
  }, [target, stepIndex]);

  useEffect(() => {
    if (stepIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") close(true); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepIndex, close]);

  const start = () => { setStepIndex(0); setTarget(null); setTooltipPosition(null); };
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
        <>
        <div className="fixed inset-0 z-[90]" aria-live="polite">
          <button type="button" aria-label="Close tour" onClick={() => close(true)} className="absolute inset-0 h-full w-full cursor-default bg-foreground/45" />
        </div>
        <section role="dialog" aria-modal="true" aria-labelledby="site-tour-title" style={tooltipPosition ? { top: tooltipPosition.top, left: tooltipPosition.left, width: tooltipPosition.width, maxHeight: "min(42vh, 260px)", overflowY: "auto" } : undefined} className={`fixed z-[110] ${tooltipPosition ? "" : "inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] mx-auto w-auto max-w-md md:bottom-6 md:left-6 md:right-auto md:mx-0"} rounded-2xl border border-brand/30 bg-card p-4 text-card-foreground shadow-2xl`}>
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
        </>
      )}
    </>
  );
}
