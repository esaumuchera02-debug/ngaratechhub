import { describe, expect, it } from "vitest";
import { bulkEstimate, bulkPageCount, bulkQuote, type BulkJob } from "@/lib/bulk-calculator";
const job: BulkJob = { documents: [{ pages: 200, copies: 1 }], colour: "bw", paper: "white80", binding: "none" };
describe("Ngara bulk printing calculator", () => {
  it("uses the owner-confirmed black-and-white rates", () => { expect(bulkEstimate(job, 1)?.total).toBe(800); expect(bulkEstimate(job, 2)?.total).toBe(700); });
  it("provides a quick estimate from a typed page count without a PDF upload", () => { const typedCountJob: BulkJob = { ...job, documents: [{ pages: 500, copies: 1 }] }; expect(bulkEstimate(typedCountJob, 1)?.total).toBe(1750); expect(bulkEstimate(typedCountJob, 2)?.total).toBe(1500); });
  it("uses the owner-confirmed colour rates", () => { expect(bulkEstimate({ ...job, colour: "colour" }, 1)?.total).toBe(2000); expect(bulkEstimate({ ...job, colour: "colour" }, 2)?.total).toBe(1800); });
  it("prices bulk photocopying at the same confirmed rates as bulk printing", () => { expect(bulkEstimate(job, 1, "Bulk Photocopying")?.total).toBe(800); expect(bulkEstimate(job, 2, "Bulk Photocopying")?.total).toBe(700); expect(bulkEstimate({ ...job, colour: "colour" }, 1, "Bulk Photocopying")?.total).toBe(2000); expect(bulkEstimate({ ...job, colour: "colour" }, 2, "Bulk Photocopying")?.total).toBe(1800); });
  it("applies the agreed quantity tiers to B&W and colour", () => {
    expect(bulkEstimate({ ...job, documents: [{ pages: 200, copies: 1 }] }, 1)?.perPage).toBe(4);
    expect(bulkEstimate({ ...job, documents: [{ pages: 500, copies: 1 }] }, 1)?.perPage).toBe(3.5);
    expect(bulkEstimate({ ...job, documents: [{ pages: 1000, copies: 1 }] }, 1)?.perPage).toBe(3);
    expect(bulkEstimate({ ...job, documents: [{ pages: 2500, copies: 1 }] }, 1)?.perPage).toBe(2.5);
    expect(bulkEstimate({ ...job, documents: [{ pages: 2500, copies: 1 }] }, 2)?.perPage).toBe(2);
    expect(bulkEstimate({ ...job, colour: "colour", documents: [{ pages: 500, copies: 1 }] }, 2)?.perPage).toBe(7);
    expect(bulkEstimate({ ...job, colour: "colour", documents: [{ pages: 1000, copies: 1 }] }, 2)?.perPage).toBe(5.5);
  });
  it("requires 200 total printed pages across all documents and copies", () => { expect(bulkEstimate({ ...job, documents: [{ pages: 199, copies: 1 }] }, 1)).toBeNull(); expect(bulkEstimate({ ...job, documents: [{ pages: 100, copies: 2 }] }, 1)?.pages).toBe(200); });
  it("adds paper upgrade rates", () => { expect(bulkEstimate({ ...job, paper: "cream80" }, 1)?.total).toBe(920); expect(bulkEstimate({ ...job, paper: "white100" }, 2)?.total).toBe(800); expect(bulkEstimate({ ...job, paper: "glossy150" }, 1)?.total).toBe(3800); });
  it("adds binding per document copy", () => { expect(bulkEstimate({ ...job, documents: [{ pages: 200, copies: 3 }], binding: "tape" }, 1)?.binding).toBe(150); expect(bulkEstimate({ ...job, binding: "thread" }, 1)?.binding).toBe(300); expect(bulkEstimate({ ...job, binding: "spiral" }, 1)?.binding).toBe(150); });
  it("enforces tape binding's 200-sheet limit per document", () => { expect(bulkEstimate({ ...job, binding: "tape", documents: [{ pages: 401, copies: 1 }] }, 2)?.bindingAllowed).toBe(false); expect(bulkEstimate({ ...job, binding: "tape", documents: [{ pages: 400, copies: 1 }] }, 2)?.bindingAllowed).toBe(true); });
  it("counts multiple documents and copies", () => { expect(bulkPageCount({ ...job, documents: [{ pages: 100, copies: 2 }, { pages: 50, copies: 2 }] })).toBe(300); });
  it("rejects invalid page and copy values", () => { expect(bulkPageCount({ ...job, documents: [{ pages: 0, copies: 1 }] })).toBeNull(); expect(bulkPageCount({ ...job, documents: [{ pages: 1.5, copies: 1 }] })).toBeNull(); });
  it("builds a Ngara Tech Hub WhatsApp quote", () => { expect(bulkQuote(job, 1)).toContain("Order — Ngara Tech Hub"); expect(bulkQuote(job, 1)).toContain("Estimated total: KES 800"); });
});
