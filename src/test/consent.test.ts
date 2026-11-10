import { describe, expect, it, beforeEach } from "vitest";
import { CONSENT_KEY, readConsent, writeConsent } from "@/lib/consent";

describe("cookie consent choice", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("asks again when no answer has been given", () => {
    expect(readConsent()).toBeNull();
  });

  it("remembers an accepted answer under nth-cookie-consent", () => {
    writeConsent("accepted");
    expect(localStorage.getItem(CONSENT_KEY)).toBe("accepted");
    expect(readConsent()).toBe("accepted");
  });

  it("remembers a declined answer", () => {
    writeConsent("declined");
    expect(readConsent()).toBe("declined");
  });

  it("ignores a garbled stored value and asks again", () => {
    localStorage.setItem(CONSENT_KEY, "maybe");
    expect(readConsent()).toBeNull();
  });
});
