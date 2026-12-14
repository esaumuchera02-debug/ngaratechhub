import { CONSENT_EVENT, readConsent, type CookiePreferences } from "./consent";

export const GOOGLE_TAG_ID = "AW-18465702854";
export const GOOGLE_TAG_SRC = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG_ID}`;

type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

function ensureGoogleTag() {
  const w = window as GtagWindow;
  if (!w.gtag) {
    w.dataLayer = w.dataLayer || [];
    w.gtag = (...args: unknown[]) => { w.dataLayer?.push(args); };
    w.gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
      wait_for_update: 500,
    });
    w.gtag("js", new Date());
    w.gtag("config", GOOGLE_TAG_ID);
  }
  if (!document.querySelector('script[data-ngara-google-ads="true"]')) {
    const script = document.createElement("script");
    script.async = true;
    script.src = GOOGLE_TAG_SRC;
    script.dataset["ngaraGoogleAds"] = "true";
    document.head.appendChild(script);
  }
}

function applyPreferences(preferences: CookiePreferences) {
  const w = window as GtagWindow;
  if (preferences.marketing) {
    ensureGoogleTag();
    w.gtag?.("consent", "update", {
      ad_storage: "granted",
      ad_user_data: "granted",
      ad_personalization: "granted",
      analytics_storage: "denied",
    });
  } else {
    // If the tag was previously loaded, revoke optional storage going forward.
    w.gtag?.("consent", "update", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
    });
  }
}

/** Load the advertising tag only after marketing consent, and react to changes. */
export function initGoogleTag(): () => void {
  if (typeof window === "undefined") return () => {};
  const saved = readConsent();
  if (saved?.marketing) applyPreferences(saved);
  const onChange = (event: Event) => {
    const preferences = (event as CustomEvent<CookiePreferences>).detail;
    if (preferences) applyPreferences(preferences);
  };
  window.addEventListener(CONSENT_EVENT, onChange);
  return () => window.removeEventListener(CONSENT_EVENT, onChange);
}
