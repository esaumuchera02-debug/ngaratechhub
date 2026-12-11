export const bulkCalculatorRates = {
  // Both bulk printing and bulk photocopying use the same quantity-based rates.
  tiers: [
    { min: 200, max: 499, bw: { single: 4, double: 3.5 }, colour: { single: 10, double: 9 } },
    { min: 500, max: 999, bw: { single: 3.5, double: 3 }, colour: { single: 8, double: 7 } },
    { min: 1000, max: 2499, bw: { single: 3, double: 2.5 }, colour: { single: 6, double: 5.5 } },
    { min: 2500, max: Infinity, bw: { single: 2.5, double: 2 }, colour: { single: 6, double: 5.5 } },
  ],
  minimumPages: 200,
  minimum: 200,
  papers: {
    white80: { name: "White 80gsm", extra: [0, 0] },
    cream80: { name: "Cream 80gsm", extra: [0.6, 0.6] },
    white100: { name: "White 100gsm", extra: [0.5, 0.5] },
    glossy150: { name: "Glossy 150gsm", extra: [15, 8] },
  },
  bindings: {
    none: { name: "No binding", fee: 0, maxSheets: null },
    tape: { name: "Tape binding", fee: 50, maxSheets: 200 },
    thread: { name: "Thread binding", fee: 300, maxSheets: null },
    spiral: { name: "Spiral comb binding", fee: 150, maxSheets: null },
  },
} as const;

export function bulkRate(quantity: number, colour: "bw" | "colour", sides: 1 | 2): number {
  const tier = bulkCalculatorRates.tiers.find((item) => quantity >= item.min && quantity <= item.max) ?? bulkCalculatorRates.tiers[0];
  const rates = colour === "colour" ? tier.colour : tier.bw;
  return sides === 1 ? rates.single : rates.double;
}
