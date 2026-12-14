export const CONSENT_KEY = "nth-cookie-consent";
export const CONSENT_EVENT = "nth-consent-change";
export const OPEN_COOKIE_SETTINGS_EVENT = "nth-open-cookie-settings";
export const COOKIE_POLICY_VERSION = "2026-12-14";

export type CookiePreferences = {
  essential: true;
  analytics: boolean;
  marketing: boolean;
  policyVersion: string;
  updatedAt: string;
};

const defaults = (): CookiePreferences => ({
  essential: true,
  analytics: false,
  marketing: false,
  policyVersion: COOKIE_POLICY_VERSION,
  updatedAt: new Date().toISOString(),
});

/** Read the current preference record. Legacy choices are migrated in memory. */
export function readConsent(): CookiePreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    if (raw === "accepted") return { ...defaults(), analytics: true, marketing: true };
    if (raw === "declined") return defaults();
    const parsed = JSON.parse(raw) as Partial<CookiePreferences>;
    if (
      parsed.essential !== true ||
      typeof parsed.analytics !== "boolean" ||
      typeof parsed.marketing !== "boolean" ||
      typeof parsed.policyVersion !== "string"
    ) return null;
    return {
      essential: true,
      analytics: parsed.analytics,
      marketing: parsed.marketing,
      policyVersion: parsed.policyVersion,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
    };
  } catch {
    return null;
  }
}

/** Save only the optional categories selected by the visitor. */
export function writeConsent(
  preferences: Pick<CookiePreferences, "analytics" | "marketing">,
) {
  if (typeof window === "undefined") return;
  const value: CookiePreferences = {
    essential: true,
    analytics: preferences.analytics,
    marketing: preferences.marketing,
    policyVersion: COOKIE_POLICY_VERSION,
    updatedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(value));
  } catch {
    // If storage is unavailable, keep the current page usable without optional tags.
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: value }));
}
