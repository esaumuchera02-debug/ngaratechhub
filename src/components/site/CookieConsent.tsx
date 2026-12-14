import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  readConsent,
  writeConsent,
  OPEN_COOKIE_SETTINGS_EVENT,
  type CookiePreferences,
} from "@/lib/consent";
import { initGoogleTag } from "@/lib/google-tag";
import { isOrderPage } from "./MobileActionBar";

export function CookieConsent() {
  const [open, setOpen] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => initGoogleTag(), []);

  useEffect(() => {
    const saved = readConsent();
    if (!saved) setOpen(true);
    else {
      setAnalytics(saved.analytics);
      setMarketing(saved.marketing);
    }
    const reopen = () => {
      const current = readConsent();
      setAnalytics(current?.analytics ?? false);
      setMarketing(current?.marketing ?? false);
      setCustomizing(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, reopen);
  }, []);

  const save = (preferences: Pick<CookiePreferences, "analytics" | "marketing">) => {
    writeConsent(preferences);
    setAnalytics(preferences.analytics);
    setMarketing(preferences.marketing);
    setOpen(false);
    setCustomizing(false);
  };

  if (!open) return null;

  const isAuthPage = path === "/account" || path === "/auth";
  const position = isOrderPage(path) || path.startsWith("/shop/")
    ? "top-3 md:top-auto md:right-24"
    : isAuthPage
      ? "bottom-4 md:left-6 md:right-auto"
      : "bottom-24 md:right-24";

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-title"
      className={`fixed inset-x-3 z-[60] max-h-[85vh] overflow-y-auto rounded-xl border bg-card p-4 shadow-xl md:inset-x-auto md:bottom-6 md:w-[min(28rem,calc(100vw-2rem))] ${position}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="cookie-title" className="text-sm font-bold">Your privacy choices</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Essential browser storage keeps the shop working. Optional advertising is off unless you choose to allow it.
            Read our <Link to="/privacy" className="font-semibold underline">Privacy Policy</Link> and <Link to="/cookies" className="font-semibold underline">Cookie Policy</Link>.
          </p>
        </div>
        <button type="button" aria-label="Close cookie settings" onClick={() => setOpen(false)} className="rounded-md px-2 py-1 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">×</button>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => save({ analytics: false, marketing: false })} className="min-h-10 rounded-md border bg-card px-3 py-2 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Reject non-essential</button>
        <button type="button" onClick={() => save({ analytics: true, marketing: true })} className="min-h-10 rounded-md border bg-card px-3 py-2 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Accept all</button>
      </div>

      <button type="button" onClick={() => setCustomizing((value) => !value)} aria-expanded={customizing} className="mt-3 text-xs font-semibold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {customizing ? "Hide preferences" : "Customize preferences"}
      </button>

      {customizing && (
        <div className="mt-3 space-y-3 border-t pt-3">
          <div className="flex items-start justify-between gap-4">
            <div><p className="text-xs font-semibold">Essential storage</p><p className="text-xs text-muted-foreground">Required for cart, security and core site functions.</p></div>
            <span className="text-xs font-semibold">Always on</span>
          </div>
          <label className="flex cursor-pointer items-start justify-between gap-4">
            <span><span className="block text-xs font-semibold">Analytics</span><span className="block text-xs text-muted-foreground">Optional measurement tools, if enabled on this site.</span></span>
            <input type="checkbox" checked={analytics} onChange={(event) => setAnalytics(event.target.checked)} className="mt-0.5 h-4 w-4 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
          <label className="flex cursor-pointer items-start justify-between gap-4">
            <span><span className="block text-xs font-semibold">Marketing</span><span className="block text-xs text-muted-foreground">Google Ads measurement and advertising storage.</span></span>
            <input type="checkbox" checked={marketing} onChange={(event) => setMarketing(event.target.checked)} className="mt-0.5 h-4 w-4 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
          <button type="button" onClick={() => save({ analytics, marketing })} className="min-h-10 w-full rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Save my choices</button>
        </div>
      )}
    </div>
  );
}
