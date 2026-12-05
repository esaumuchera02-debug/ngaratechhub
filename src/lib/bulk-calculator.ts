import { bulkCalculatorRates as rates } from "./bulk-prices";
export type BulkJob = { documents: { pages: number; copies: number }[]; colour: "bw" | "colour"; paper: keyof typeof rates.papers; binding: keyof typeof rates.bindings };
export function bulkPageCount(job: BulkJob): number | null {
  if (!job.documents.length || job.documents.some(d => !Number.isSafeInteger(d.pages) || !Number.isSafeInteger(d.copies) || d.pages < 1 || d.copies < 1)) return null;
  const pages = job.documents.reduce((sum, d) => sum + d.pages * d.copies, 0);
  return Number.isSafeInteger(pages) ? pages : null;
}
export function bulkEstimate(job: BulkJob, sides: 1 | 2, service = "Bulk Printing") {
  const pages = bulkPageCount(job);
  if (pages === null || pages < rates.minimumPages) return null;
  const index = sides - 1;
  const photocopy = service === "Bulk Photocopying";
  const colourRates = photocopy ? rates.photocopyColour : rates.colour;
  const blackWhiteRates = photocopy ? rates.photocopyBlackWhite : rates.blackWhite;
  let raw = job.colour === "colour" ? pages * (sides === 1 ? colourRates.single : colourRates.double) : pages * (sides === 1 ? blackWhiteRates.single : blackWhiteRates.double);
  raw += pages * (rates.papers[job.paper].extra[index] ?? 0);
  const rounded = Math.ceil(raw - 1e-9);
  const printing = Math.max(rates.minimum, rounded);
  const copies = job.documents.reduce((sum, d) => sum + d.copies, 0);
  const binding = copies * rates.bindings[job.binding].fee;
  const max = rates.bindings[job.binding].maxSheets;
  return { pages, copies, printing, binding, total: printing + binding, perPage: printing / pages, minimumApplied: rounded < rates.minimum,
    sheets: job.documents.reduce((sum, d) => sum + Math.ceil(d.pages / sides) * d.copies, 0),
    bindingAllowed: max === null || job.documents.every(d => Math.ceil(d.pages / sides) <= max) };
}
export function bulkQuote(job: BulkJob, sides: 1 | 2, service = "Bulk Printing") {
  const result = bulkEstimate(job, sides, service);
  if (!result || !result.bindingAllowed) return null;
  return ["Order — Ngara Tech Hub", `Service: ${service}`, ...job.documents.map((d, i) => `Document ${i + 1}: ${d.pages} pages × ${d.copies} copies`),
    `Colour: ${job.colour === "colour" ? "Colour" : "Black and white"}`, `Paper: ${rates.papers[job.paper].name}`, `Sides: ${sides === 1 ? "Single-sided" : "Double-sided"}`,
    `Total ${service === "Bulk Photocopying" ? "photocopied pages" : "printed pages"}: ${result.pages}`, `Sheets: ${result.sheets}`, `Binding: ${rates.bindings[job.binding].name}`,
    `${service === "Bulk Photocopying" ? "Photocopying" : "Printing"}: KES ${result.printing}`, `Binding fee: KES ${result.binding}`, `Estimated total: KES ${result.total}`,
    `Please confirm final pricing, turnaround and any delivery fees before ${service === "Bulk Photocopying" ? "photocopying" : "printing"}.`].join("\n");
}
