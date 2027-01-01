import { describe, expect, it } from "vitest";
import { busiestMonthFromMonthly, wrappedPeriod } from "@/lib/wrapped-year";

describe("wrappedPeriod", () => {
  it("opens the new recap at midnight on 1 December, Nairobi time", () => {
    expect(wrappedPeriod(new Date("2027-11-30T20:59:59Z")).year).toBe(2026);
    expect(wrappedPeriod(new Date("2027-11-30T21:00:00Z")).year).toBe(2027);
  });

  it("keeps the previous year up through January", () => {
    expect(wrappedPeriod(new Date("2027-01-15T12:00:00Z")).year).toBe(2026);
  });

  it("bounds the year on Nairobi midnight", () => {
    const { start, end } = wrappedPeriod(new Date("2026-12-23T06:00:00Z"));
    expect(start).toBe("2025-12-31T21:00:00.000Z");
    expect(end).toBe("2026-12-31T21:00:00.000Z");
  });
});

describe("busiestMonthFromMonthly", () => {
  it("returns null when every month has zero activity", () => {
    expect(busiestMonthFromMonthly([
      ["Jan", 0], ["Feb", 0], ["Mar", 0], ["Apr", 0], ["May", 0], ["Jun", 0],
      ["Jul", 0], ["Aug", 0], ["Sep", 0], ["Oct", 0], ["Nov", 0], ["Dec", 0],
    ])).toBeNull();
  });

  it("returns the busiest month when at least one month has activity", () => {
    expect(busiestMonthFromMonthly([["Jan", 0], ["Feb", 2], ["Mar", 5], ["Apr", 1]])).toBe("Mar");
  });
});
