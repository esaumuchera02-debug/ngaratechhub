import { describe, expect, it } from "vitest";
import { calculateDeliveryFee, DELIVERY_AREAS } from "@/lib/delivery-rates";

describe("estate-based delivery rates from Highlands Plaza, Ngara", () => {
  it.each([
    ["ngara", 150, 2],
    ["nairobi-cbd", 150, 3],
    ["westlands", 220, 5],
    ["kilimani", 290, 7],
    ["lavington", 360, 9],
    ["roysambu", 465, 12],
    ["embakasi", 605, 16],
    ["karen", 815, 22],
    ["outside-nairobi", 400, null],
  ] as const)("calculates %s at KES %i", (area, fee, distance) => {
    expect(calculateDeliveryFee(area)).toMatchObject({ feeKes: fee, distanceKm: distance });
  });
  it("contains each listed estate and landmark as a selectable destination", () => {
    expect(DELIVERY_AREAS.length).toBe(32);
    expect(DELIVERY_AREAS.every((area) => area.id && area.label)).toBe(true);
  });
  it("rejects unknown destination IDs", () => {
    expect(calculateDeliveryFee("unknown-estate")).toBeUndefined();
  });
});
