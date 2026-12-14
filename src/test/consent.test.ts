import { beforeEach, describe, expect, it } from "vitest";
import { CONSENT_KEY, readConsent, writeConsent } from "@/lib/consent";

describe("cookie preferences", () => {
  beforeEach(() => localStorage.clear());

  it("asks again when no preference has been saved", () => {
    expect(readConsent()).toBeNull();
  });

  it("stores essential-only preferences when optional categories are rejected", () => {
    writeConsent({ analytics: false, marketing: false });
    expect(readConsent()).toMatchObject({ essential: true, analytics: false, marketing: false });
    expect(JSON.parse(localStorage.getItem(CONSENT_KEY) ?? "{}").policyVersion).toBe("2026-12-14");
  });

  it("stores separately selected optional categories", () => {
    writeConsent({ analytics: true, marketing: false });
    expect(readConsent()).toMatchObject({ essential: true, analytics: true, marketing: false });
  });

  it("supports accepting all optional categories", () => {
    writeConsent({ analytics: true, marketing: true });
    expect(readConsent()).toMatchObject({ analytics: true, marketing: true });
  });

  it("migrates legacy accepted and declined values", () => {
    localStorage.setItem(CONSENT_KEY, "accepted");
    expect(readConsent()).toMatchObject({ analytics: true, marketing: true });
    localStorage.setItem(CONSENT_KEY, "declined");
    expect(readConsent()).toMatchObject({ analytics: false, marketing: false });
  });

  it("ignores malformed stored values", () => {
    localStorage.setItem(CONSENT_KEY, "maybe");
    expect(readConsent()).toBeNull();
  });
});
