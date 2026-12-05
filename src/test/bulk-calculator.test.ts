import { describe, expect, it } from "vitest";
import { bulkEstimate, bulkPageCount, bulkQuote, type BulkJob } from "@/lib/bulk-calculator";
const job: BulkJob = { documents: [{ pages: 200, copies: 1 }], colour: "bw", paper: "white80", binding: "none" };
describe("Ngara bulk printing calculator", () => {
  it("uses KES 3 single-sided and KES 2.50 double-sided for black and white", () => { expect(bulkEstimate(job, 1)?.total).toBe(600); expect(bulkEstimate(job, 2)?.total).toBe(500); });
  it("uses KES 7 single-sided and KES 6 double-sided for colour", () => { expect(bulkEstimate({ ...job, colour: "colour" }, 1)?.total).toBe(1400); expect(bulkEstimate({ ...job, colour: "colour" }, 2)?.total).toBe(1200); });
  it("prices bulk photocopying the same as bulk printing: KES 3 single-sided and KES 2.50 double-sided black and white", () => { expect(bulkEstimate(job, 1, "Bulk Photocopying")?.total).toBe(600); expect(bulkEstimate(job, 2, "Bulk Photocopying")?.total).toBe(500); expect(bulkEstimate({ ...job, colour: "colour" }, 1, "Bulk Photocopying")?.total).toBe(1400); expect(bulkEstimate({ ...job, colour: "colour" }, 2, "Bulk Photocopying")?.total).toBe(1200); });
  it("requires 200 total printed pages across all documents and copies", () => { expect(bulkEstimate({ ...job, documents: [{ pages: 199, copies: 1 }] }, 1)).toBeNull(); expect(bulkEstimate({ ...job, documents: [{ pages: 100, copies: 2 }] }, 1)?.pages).toBe(200); });
  it("adds paper upgrade rates", () => { expect(bulkEstimate({ ...job, paper: "cream80" }, 1)?.total).toBe(720); expect(bulkEstimate({ ...job, paper: "white100" }, 2)?.total).toBe(600); expect(bulkEstimate({ ...job, paper: "glossy150" }, 1)?.total).toBe(3600); });
  it("adds binding per document copy", () => { expect(bulkEstimate({ ...job, documents: [{ pages: 200, copies: 3 }], binding: "tape" }, 1)?.binding).toBe(150); expect(bulkEstimate({ ...job, binding: "thread" }, 1)?.binding).toBe(300); expect(bulkEstimate({ ...job, binding: "spiral" }, 1)?.binding).toBe(150); });
  it("enforces tape binding's 200-sheet limit per document", () => { expect(bulkEstimate({ ...job, binding: "tape", documents: [{ pages: 401, copies: 1 }] }, 2)?.bindingAllowed).toBe(false); expect(bulkEstimate({ ...job, binding: "tape", documents: [{ pages: 400, copies: 1 }] }, 2)?.bindingAllowed).toBe(true); });
  it("counts multiple documents and copies", () => { expect(bulkPageCount({ ...job, documents: [{ pages: 100, copies: 2 }, { pages: 50, copies: 2 }] })).toBe(300); });
  it("rejects invalid page and copy values", () => { expect(bulkPageCount({ ...job, documents: [{ pages: 0, copies: 1 }] })).toBeNull(); expect(bulkPageCount({ ...job, documents: [{ pages: 1.5, copies: 1 }] })).toBeNull(); });
  it("builds a Ngara Tech Hub WhatsApp quote", () => { expect(bulkQuote(job, 1)).toContain("Order — Ngara Tech Hub"); expect(bulkQuote(job, 1)).toContain("Estimated total: KES 600"); });
});
