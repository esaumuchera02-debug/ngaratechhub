// Cookie / storage consent choice, kept in the visitor's browser only.
export const CONSENT_KEY = "nth-cookie-consent";

/** Fired on the window when the visitor answers the notice, so trackers can react. */
export const CONSENT_EVENT = "nth-consent-change";

export type ConsentChoice = "accepted" | "declined";

/** The saved choice, or null when the visitor hasn't decided yet. */
export function readConsent(): ConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === "accepted" || value === "declined" ? value : null;
  } catch {
    return null;
  }
}

/** Save the visitor's choice so the notice doesn't come back. */
export function writeConsent(choice: ConsentChoice) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONSENT_KEY, choice);
  } catch {
    // Storage blocked (private mode): the notice simply shows again next visit.
  }
  try {
    window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: choice }));
  } catch {
    // No trackers load without the saved answer, so this is a bonus signal only.
  }
}
