export const bulkCalculatorRates = {
  colour: { single: 7, double: 6 },
  blackWhite: { single: 3, double: 2.5 },
  photocopyColour: { single: 10, double: 10 },
  photocopyBlackWhite: { single: 5, double: 5 },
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
