// Google Ads tag with Consent Mode v2. The tag is on every page (so Google can
// detect it), but ad storage stays "denied" until the visitor taps Accept.
import { CONSENT_EVENT, CONSENT_KEY, readConsent } from "./consent";

export const GOOGLE_TAG_ID = "AW-18465702854";

/** Inline <head> bootstrap: consent defaults first, then the tag. */
export const GOOGLE_TAG_HEAD_SCRIPT = `(function(){window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;var c=null;try{c=localStorage.getItem(${JSON.stringify(CONSENT_KEY)})}catch(e){}var g=c==="accepted"?"granted":"denied";gtag("consent","default",{ad_storage:g,ad_user_data:g,ad_personalization:g,analytics_storage:g,wait_for_update:500});gtag("js",new Date());gtag("config",${JSON.stringify(GOOGLE_TAG_ID)});})();`;

export const GOOGLE_TAG_SRC = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG_ID}`;

type GtagWindow = Window & { gtag?: (...args: unknown[]) => void };

function update(choice: "accepted" | "declined") {
  const g = choice === "accepted" ? "granted" : "denied";
  (window as GtagWindow).gtag?.("consent", "update", {
    ad_storage: g,
    ad_user_data: g,
    ad_personalization: g,
    analytics_storage: g,
  });
}

/** Send the visitor's saved choice, and any later change, to Google. */
export function initGoogleTag(): () => void {
  if (typeof window === "undefined") return () => {};
  const saved = readConsent();
  if (saved) update(saved);
  const onChange = (e: Event) => {
    const d = (e as CustomEvent).detail;
    if (d === "accepted" || d === "declined") update(d);
  };
  window.addEventListener(CONSENT_EVENT, onChange);
  return () => window.removeEventListener(CONSENT_EVENT, onChange);
}
