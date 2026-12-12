// Google Ads tag. Loads only after the visitor accepts cookies (see consent.ts).
import { CONSENT_EVENT, readConsent } from "./consent";

export const GOOGLE_TAG_ID = "AW-18465702854";

type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

function loadGoogleTag() {
  const w = window as GtagWindow;
  if (w.gtag) return;
  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  w.gtag("js", new Date());
  w.gtag("config", GOOGLE_TAG_ID);
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG_ID}`;
  document.head.appendChild(s);
}

/** Start the tag now if consent was given, or as soon as it is. Returns a cleanup. */
export function initGoogleTag(): () => void {
  if (typeof window === "undefined") return () => {};
  if (readConsent() === "accepted") loadGoogleTag();
  const onChange = (e: Event) => {
    if ((e as CustomEvent).detail === "accepted") loadGoogleTag();
  };
  window.addEventListener(CONSENT_EVENT, onChange);
  return () => window.removeEventListener(CONSENT_EVENT, onChange);
}
