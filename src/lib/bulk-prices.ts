export const bulkCalculatorRates = {
  // Owner-confirmed rates apply from the 200-page minimum.
  // Bulk photocopying uses the same rates as bulk printing.
  tiers: [
    { min: 200, max: Infinity, bw: { single: 3, double: 2.5 }, colour: { single: 7, double: 6 } },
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
