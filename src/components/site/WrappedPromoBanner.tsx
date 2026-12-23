import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowRight, X } from "lucide-react";

const CAMPAIGN_START = "2026-12-20";
const CAMPAIGN_END = "2027-01-31";
const DISMISS_KEY = "ngara-wrapped-banner-dismissed-2026";

function nairobiDateKey() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Wrapped is promoted in the page chrome, never added as a primary-nav link. */
export function WrappedPromoBanner() {
  const pathname = useRouterState({ select: state => state.location.pathname });
  const [dismissed, setDismissed] = useState(false);
  const today = nairobiDateKey();
  const active = today >= CAMPAIGN_START && today <= CAMPAIGN_END;

  useEffect(() => {
    try {
      setDismissed(window.sessionStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      // Storage can be unavailable; leave the announcement visible.
    }
  }, []);

  if (!active || dismissed || pathname === "/wrapped") return null;

  return (
    <aside aria-label="Ngara Tech Hub Wrapped 2026 announcement" className="relative isolate overflow-hidden border-y border-primary/25 bg-[#123b20] text-white shadow-[0_8px_28px_rgba(16,92,40,.2)]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-80" style={{ background: "radial-gradient(circle at 0% 100%, rgba(239,68,68,.35), transparent 27%), radial-gradient(circle at 100% 0%, rgba(34,197,94,.25), transparent 32%)" }} />
      <div className="relative mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 sm:px-6 md:gap-6 md:py-5">
        <span className="absolute left-4 top-0 -translate-y-1/2 rounded-md bg-white px-3 py-1 text-xs font-extrabold text-[#23833d] shadow-sm">New</span>
        <div className="min-w-0 flex-1 py-1">
          <p className="text-base font-extrabold leading-tight sm:text-lg">Your Ngara Tech Hub Wrapped 2026 is here</p>
          <p className="mt-1.5 text-sm font-medium text-white/80 sm:text-base">Your year with us, told in stories.</p>
          <Link to="/wrapped" className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-extrabold text-[#23833d] shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            Replay my Wrapped <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div aria-hidden="true" className="hidden shrink-0 select-none font-black leading-none tracking-[-.08em] text-white/20 sm:block sm:text-6xl md:text-7xl">2026</div>
        <button type="button" aria-label="Dismiss Ngara Tech Hub Wrapped announcement" onClick={() => { setDismissed(true); try { window.sessionStorage.setItem(DISMISS_KEY, "1"); } catch { /* no-op */ } }} className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#123b20] shadow-md transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:static sm:shrink-0">
          <X className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}
