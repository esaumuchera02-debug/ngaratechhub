import { describe, expect, it } from "vitest";
import { getNgaraTrackingUrl, isExplicitHumanHandover } from "@/lib/ai-chat-routing";

describe("Lulu chat intent routing", () => {
  it.each(["person", "agent", "human", "What is an agent?", "Can you explain this link?"])(
    "keeps ordinary language in AI chat: %s",
    (message) => expect(isExplicitHumanHandover(message)).toBe(false),
  );

  it.each(["Talk to a person", "Please speak to an agent", "Connect me to a human", "I need a real person"])(
    "recognises explicit human handover: %s",
    (message) => expect(isExplicitHumanHandover(message)).toBe(true),
  );

  it("does not treat ordinary links as private order tracking", () => {
    expect(getNgaraTrackingUrl("What is this? https://example.com/help")).toBeNull();
    expect(getNgaraTrackingUrl("Please check https://www.ngaratech.co.ke/shop/case")).toBeNull();
    expect(getNgaraTrackingUrl("https://evil.example/track/secret")).toBeNull();
  });

  it("recognises only first-party shop and print tracking links", () => {
    expect(getNgaraTrackingUrl("Track https://ngaratech.co.ke/track/abc123.")).toBe("https://ngaratech.co.ke/track/abc123");
    expect(getNgaraTrackingUrl("https://www.ngaratech.co.ke/print/track/xyz789")).toBe("https://www.ngaratech.co.ke/print/track/xyz789");
  });
});
