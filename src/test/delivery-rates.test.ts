import { describe, expect, it } from "vitest";
import { calculateDeliveryFee, DELIVERY_AREAS, FREE_NAIROBI_DELIVERY_THRESHOLD_KES, MATATU_PARCEL_DELIVERY_FEE_KES, qualifiesForFreeNairobiDelivery } from "@/lib/delivery-rates";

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
    ["kitengela", 1095, 30],
  ] as const)("calculates %s at KES %i", (area, fee, distance) => {
    expect(calculateDeliveryFee(area)).toMatchObject({ feeKes: fee, distanceKm: distance });
  });
  it("contains each listed estate and landmark as a selectable destination", () => {
    expect(DELIVERY_AREAS.length).toBe(33);
    expect(DELIVERY_AREAS.every((area) => area.id && area.label)).toBe(true);
  });
  it("keeps Matatu Stage Parcel at a flat KES 200", () => {
    expect(MATATU_PARCEL_DELIVERY_FEE_KES).toBe(200);
  });
  it("uses a KES 3,000 free-delivery threshold", () => {
    expect(FREE_NAIROBI_DELIVERY_THRESHOLD_KES).toBe(3000);
    expect(qualifiesForFreeNairobiDelivery("ngara", 2999)).toBe(false);
    expect(qualifiesForFreeNairobiDelivery("ngara", 3000)).toBe(true);
    expect(qualifiesForFreeNairobiDelivery("westlands", 3500)).toBe(true);
    expect(qualifiesForFreeNairobiDelivery("lavington", 5000)).toBe(true);
  });
  it.each(["roysambu", "kasarani", "kahawa-wendani", "embakasi", "utawala", "langata", "karen", "ruiru", "rongai", "syokimau", "kitengela", "outside-nairobi"] as const)(
    "does not waive delivery to destinations over 10 km: %s", (area) => {
      expect(qualifiesForFreeNairobiDelivery(area, 10000)).toBe(false);
      expect(calculateDeliveryFee(area)?.feeKes).toBeGreaterThan(0);
    },
  );
  it("keeps standard delivery charges for destinations at or below the threshold amount", () => {
    expect(qualifiesForFreeNairobiDelivery("parklands", 2999)).toBe(false);
    expect(calculateDeliveryFee("parklands")?.feeKes).toBe(150);
  });
  it("rejects unknown destination IDs", () => {
    expect(calculateDeliveryFee("unknown-estate")).toBeUndefined();
  });
});
