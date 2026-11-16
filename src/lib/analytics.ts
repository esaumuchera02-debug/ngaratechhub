// Google Ads tag (gtag.js) wiring.
//
// The tag id comes from the shop's Google Ads account and is public in page
// source. It is a tracker, so it is loaded only after the visitor accepts the
// cookie notice (see src/lib/consent.ts) — the same rule the Cookie and
// Privacy policies state.

import { CONSENT_KEY, readConsent } from "@/lib/consent";

export const GOOGLE_ADS_TAG_ID = "AW-18465702854";

const GTAG_SRC = "https://www.googletagmanager.com/gtag/js";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __nthGtagLoaded?: boolean;
  }
}

/**
 * Inline script placed high in <head> so the tag is installed before hydration
 * for returning visitors who already accepted cookies. It stays silent for
 * everyone else; GoogleAdsTag loads it the moment they accept.
 */
export const GTAG_HEAD_SCRIPT = `(function(){try{var c=null;try{c=localStorage.getItem(${JSON.stringify(
  CONSENT_KEY,
)})}catch(e){}if(c!=="accepted")return;window.__nthGtagLoaded=true;window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag("js",new Date());gtag("config",${JSON.stringify(
  GOOGLE_ADS_TAG_ID,
)});var s=document.createElement("script");s.async=true;s.src=${JSON.stringify(
  GTAG_SRC,
)}+"?id="+${JSON.stringify(GOOGLE_ADS_TAG_ID)};document.head.appendChild(s)}catch(e){}})();`;

/** Push onto the Google tag queue, creating it if the head bootstrap has not run. */
export function gtag(...args: unknown[]) {
  if (typeof window === "undefined") return;
  const layer = (window.dataLayer = window.dataLayer || []);
  if (!window.gtag) {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params -- gtag.js needs the Arguments object
      layer.push(arguments);
    };
  }
  window.gtag(...args);
}

/** Load gtag.js now. Safe to call repeatedly: the script is injected once. */
export function loadGoogleAdsTag() {
  if (typeof window === "undefined") return;
  if (window.__nthGtagLoaded) return;
  window.__nthGtagLoaded = true;
  gtag("js", new Date());
  gtag("config", GOOGLE_ADS_TAG_ID);
  const script = document.createElement("script");
  script.async = true;
  script.src = `${GTAG_SRC}?id=${GOOGLE_ADS_TAG_ID}`;
  document.head.appendChild(script);
}

/** Load the tag only when the visitor has accepted cookies. */
export function loadGoogleAdsTagIfConsented() {
  if (readConsent() === "accepted") loadGoogleAdsTag();
}

/** Report an interaction to Google Ads (page views, conversion actions). */
export function gtagEvent(name: string, params: Record<string, unknown> = {}) {
  gtag("event", name, params);
}
