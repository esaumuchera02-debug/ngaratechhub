import { describe, it, expect } from "vitest";
import { buildHelperMessage } from "@/components/site/PrintHelper";

describe("printing helper WhatsApp message", () => {
  it("includes the customer's requirements and suggestion, with no price or turnaround promise", () => {
    const msg = buildHelperMessage({
      need: "Labels for juice bottles", quantity: "300", colour: "Colour",
      advice: { service: "Water Bottle Labels", options: ["Water-resistant label material"], reason: "", questions: [] },
    });
    expect(msg).toContain("What I need: Labels for juice bottles");
    expect(msg).toContain("Quantity: 300");
    expect(msg).toContain("Suggested service: Water Bottle Labels");
    expect(msg).toContain("Options: Water-resistant label material");
    expect(msg).not.toMatch(/KES|Ksh|same[- ]day|\d+\s*(hours?|days?)/i);
  });
});
