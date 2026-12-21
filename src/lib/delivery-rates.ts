/** Delivery rates measured approximately from Highlands Plaza, Ngara. */
export type DeliveryArea = { id: string; label: string; distanceKm: number; nairobi: boolean };
export const DELIVERY_AREAS: DeliveryArea[] = [
  { id: "ngara", label: "Ngara", distanceKm: 2, nairobi: true },
  { id: "parklands", label: "Parklands", distanceKm: 2, nairobi: true },
  { id: "pangani", label: "Pangani", distanceKm: 2, nairobi: true },
  { id: "kariokor", label: "Kariokor", distanceKm: 2, nairobi: true },
  { id: "nairobi-cbd", label: "Nairobi CBD", distanceKm: 3, nairobi: true },
  { id: "starehe", label: "Starehe", distanceKm: 3, nairobi: true },
  { id: "pumwani", label: "Pumwani", distanceKm: 3, nairobi: true },
  { id: "westlands", label: "Westlands", distanceKm: 5, nairobi: true },
  { id: "eastleigh", label: "Eastleigh", distanceKm: 5, nairobi: true },
  { id: "upper-hill", label: "Upper Hill", distanceKm: 5, nairobi: true },
  { id: "parklands-5th-avenue", label: "Parklands 5th Avenue", distanceKm: 5, nairobi: true },
  { id: "kilimani", label: "Kilimani", distanceKm: 7, nairobi: true },
  { id: "hurlingham", label: "Hurlingham", distanceKm: 7, nairobi: true },
  { id: "kileleshwa", label: "Kileleshwa", distanceKm: 7, nairobi: true },
  { id: "south-b", label: "South B", distanceKm: 7, nairobi: true },
  { id: "lavington", label: "Lavington", distanceKm: 9, nairobi: true },
  { id: "south-c", label: "South C", distanceKm: 9, nairobi: true },
  { id: "madaraka", label: "Madaraka", distanceKm: 9, nairobi: true },
  { id: "industrial-area", label: "Industrial Area", distanceKm: 9, nairobi: true },
  { id: "roysambu", label: "Roysambu", distanceKm: 12, nairobi: true },
  { id: "kasarani", label: "Kasarani", distanceKm: 12, nairobi: true },
  { id: "muthaiga-north", label: "Muthaiga North", distanceKm: 12, nairobi: true },
  { id: "donholm", label: "Donholm", distanceKm: 12, nairobi: true },
  { id: "kahawa-wendani", label: "Kahawa Wendani", distanceKm: 16, nairobi: true },
  { id: "embakasi", label: "Embakasi", distanceKm: 16, nairobi: true },
  { id: "utawala", label: "Utawala", distanceKm: 16, nairobi: true },
  { id: "langata", label: "Lang'ata", distanceKm: 16, nairobi: true },
  { id: "karen", label: "Karen", distanceKm: 22, nairobi: true },
  { id: "ruiru", label: "Ruiru", distanceKm: 22, nairobi: true },
  { id: "rongai", label: "Rongai", distanceKm: 22, nairobi: true },
  { id: "syokimau", label: "Syokimau", distanceKm: 22, nairobi: true },
  { id: "kitengela", label: "Kitengela", distanceKm: 30, nairobi: true },
  { id: "outside-nairobi", label: "Outside Nairobi (upcountry courier)", distanceKm: 0, nairobi: false },
];
export const FREE_NAIROBI_DELIVERY_THRESHOLD_KES = 3_000;
export const FREE_NAIROBI_DELIVERY_MAX_DISTANCE_KM = 10;
export const OUTSIDE_NAIROBI_DELIVERY_FEE_KES = 400;
export const MATATU_PARCEL_DELIVERY_FEE_KES = 200;
export const DELIVERY_BASE_FEE_KES = 150;
export const DELIVERY_BASE_DISTANCE_KM = 3;
export const DELIVERY_PER_KM_KES = 35;
export function getDeliveryArea(areaId: string | undefined) {
  return DELIVERY_AREAS.find((area) => area.id === areaId);
}
export function qualifiesForFreeNairobiDelivery(areaId: string | undefined, subtotalKes: number): boolean {
  const area = getDeliveryArea(areaId);
  return !!area && area.nairobi && area.distanceKm <= FREE_NAIROBI_DELIVERY_MAX_DISTANCE_KM &&
    Number.isFinite(subtotalKes) && subtotalKes >= FREE_NAIROBI_DELIVERY_THRESHOLD_KES;
}
export function calculateDeliveryFee(areaId: string): { feeKes: number; distanceKm: number | null; area: DeliveryArea } | undefined {
  const area = getDeliveryArea(areaId);
  if (!area) return undefined;
  if (!area.nairobi) return { feeKes: OUTSIDE_NAIROBI_DELIVERY_FEE_KES, distanceKm: null, area };
  return { feeKes: DELIVERY_BASE_FEE_KES + Math.max(0, area.distanceKm - DELIVERY_BASE_DISTANCE_KM) * DELIVERY_PER_KM_KES, distanceKm: area.distanceKm, area };
}
