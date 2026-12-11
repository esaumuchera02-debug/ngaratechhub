import { useMemo, useState } from "react";
import { LAMINATION_FEES, bulkPrintRate } from "@/lib/service-details";
import { waLink, formatKES } from "@/lib/business";
import { WhatsAppIcon } from "./WhatsAppIcon";
import { PrintFinishPreview } from "./PrintFinishPreview";

const TYPES = ["Black & white", "Full colour"];
const SIDES = ["Single-sided", "Double-sided"];
const FINISH = ["None", "Stapled", "Spiral binding"];
const PAPERS = ["White 80gsm", "Cream 80gsm", "White 100gsm", "Glossy 150gsm"];
const SIZES = ["A4", "A3"];
const LAMINATION = ["No lamination", "ID size", "A4", "A3"];

export function buildJobMessage(j: { qty: number; type: string; sides: string; finish: string; notes: string; size: string; paper: string; lamination: string; laminateSheets: number }) {
  const rate = bulkPrintRate(j.qty, j.type === "Full colour" ? "Colour" : "Black & white", j.sides as "Single-sided" | "Double-sided");
  const printTotal = rate * j.qty;
  const laminateFee = j.lamination === "ID size" ? LAMINATION_FEES.id : j.lamination === "A4" ? LAMINATION_FEES.a4 : j.lamination === "A3" ? LAMINATION_FEES.a3 : 0;
  return [
    "Hello Ngara Tech Hub, I'd like a quote for a bulk printing job:",
    `• Printed sides: ${j.qty.toLocaleString("en-KE")}`,
    `• Printing rate: ${formatKES(rate)} per printed side`,
    `• Printing estimate: ${formatKES(printTotal)}`,
    `• Print: ${j.type}`,
    `• Paper size: ${j.size}`,
    `• Paper stock: ${j.paper}`,
    `• Sides: ${j.sides}`,
    `• Finishing: ${j.finish}`,
    j.lamination !== "No lamination" ? `• Lamination: ${j.lamination} × ${j.laminateSheets} sheet(s) — lamination estimate ${formatKES(laminateFee * j.laminateSheets)}` : "",
    j.notes.trim() ? `• Notes: ${j.notes.trim()}` : "",
    "Please confirm the complete printing, finishing and collection price before production.",
  ].filter(Boolean).join("\n");
}

function Pills({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(o)}
            className={`rounded-full border px-4 py-2 text-sm transition-colors ${value === o ? "border-brand bg-brand text-brand-foreground" : "bg-background hover:border-brand"}`}>
            {o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function PrintJobBuilder() {
  const [qty, setQty] = useState("200");
  const [type, setType] = useState("Black & white");
  const [sides, setSides] = useState("Single-sided");
  const [finish, setFinish] = useState("None");
  const [size, setSize] = useState("A4");
  const [paper, setPaper] = useState("White 80gsm");
  const [lamination, setLamination] = useState("No lamination");
  const [laminateSheets, setLaminateSheets] = useState("1");
  const [notes, setNotes] = useState("");
  const pages = Math.max(200, Math.floor(Number(qty) || 200));
  const valid = /^\d+$/.test(qty) && Number(qty) >= 200 && Number.isSafeInteger(Number(qty));
  const laminateFee = lamination === "ID size" ? LAMINATION_FEES.id : lamination === "A4" ? LAMINATION_FEES.a4 : lamination === "A3" ? LAMINATION_FEES.a3 : 0;
  const laminateCount = Math.max(1, Math.floor(Number(laminateSheets) || 1));
  const laminateTotal = laminateFee * laminateCount;
  const rate = bulkPrintRate(pages, type === "Full colour" ? "Colour" : "Black & white", sides as "Single-sided" | "Double-sided");
  const printTotal = rate * pages;
  const message = useMemo(() => buildJobMessage({ qty: pages, type, sides, finish, notes, size, paper, lamination, laminateSheets: laminateCount }), [pages, type, sides, finish, notes, size, paper, lamination, laminateCount]);
  return (
    <section className="container-site pb-16">
      <div className="rounded-lg border bg-card p-6 md:p-10">
        <p className="eyebrow">Interactive print studio</p>
        <h2 className="display mt-3 text-2xl md:text-3xl">Build your print job in a few taps</h2>
        <p className="mt-2 text-muted-foreground">Get an instant estimate based on printed sides, colour and single- or double-sided setup. Special paper and finishing are confirmed before production.</p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="bulk-job-pages" className="text-sm font-semibold">Total printed sides (minimum 200)</label>
            <input id="bulk-job-pages" type="number" min={200} step={1} inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)}
              onBlur={() => { if (!valid) setQty(String(pages)); }} className="mt-2 h-11 w-full rounded-md border bg-background px-3 text-sm tabular-nums" />
            {!valid && <p className="mt-1 text-xs text-destructive" role="alert">Bulk printing starts at 200 printed sides.</p>}
          </div>
          <Pills label="Print type" options={TYPES} value={type} onChange={setType} />
          <Pills label="Paper size" options={SIZES} value={size} onChange={setSize} />
          <Pills label="Sides" options={SIDES} value={sides} onChange={setSides} />
          <Pills label="Paper stock" options={PAPERS} value={paper} onChange={setPaper} />
          <Pills label="Finishing" options={FINISH} value={finish} onChange={setFinish} />
        </div>
        <div className="mt-6 grid gap-4 rounded-lg border bg-background p-4 sm:grid-cols-2 sm:items-end">
          <label className="block text-sm font-semibold">Add lamination
            <select value={lamination} onChange={(e) => setLamination(e.target.value)} className="mt-2 h-11 w-full rounded-md border bg-card px-3 font-normal">
              {LAMINATION.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
          {lamination !== "No lamination" && <label className="block text-sm font-semibold">Number of sheets to laminate
            <input type="number" min={1} step={1} value={laminateSheets} onChange={(e) => setLaminateSheets(e.target.value)} className="mt-2 h-11 w-full rounded-md border bg-card px-3 font-normal" />
          </label>}
          {lamination !== "No lamination" && <p className="text-sm text-muted-foreground sm:col-span-2">Lamination estimate: <strong className="text-foreground">{formatKES(laminateTotal)}</strong> · Printing is charged separately.</p>}
        </div>
        <div className="mt-6"><PrintFinishPreview size={size} paper={paper} finish={finish} lamination={lamination} sides={sides} /></div>
        <label className="mt-6 block text-sm font-semibold">Anything else? (optional)
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} rows={2}
            className="mt-2 w-full rounded-md border bg-background p-3 text-sm font-normal" placeholder="e.g. Separate into 4 sets, staple each set" />
        </label>
        <div className="mt-6 grid gap-4 rounded-lg bg-accent/50 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
          <div><p className="text-xs text-muted-foreground">Your live estimate · printing only</p><p className="text-2xl font-extrabold tabular-nums">{formatKES(printTotal)}</p><p className="font-semibold">{pages.toLocaleString("en-KE")} printed sides · {size} · {type}</p><p className="text-xs text-muted-foreground">{formatKES(rate)} per side · {sides} · {paper} · {finish}</p><p className="mt-1 text-xs text-muted-foreground">Lamination: {formatKES(laminateTotal)}{lamination !== "No lamination" ? " (added separately)" : " (not selected)"}</p></div>
          <a href={valid ? waLink(message) : undefined} target="_blank" rel="noreferrer" aria-disabled={!valid}
            className={`btn-lift inline-flex min-h-11 items-center gap-2 rounded-md bg-whatsapp px-6 py-3.5 font-semibold text-whatsapp-foreground ${!valid ? "pointer-events-none opacity-50" : ""}`}>
            <WhatsAppIcon className="h-5 w-5" /> Request final quote on WhatsApp
          </a>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Lamination uses the published per-sheet rates. Printing, paper upgrades, binding and delivery are confirmed against your exact job before work begins.</p>
      </div>
    </section>
  );
}
