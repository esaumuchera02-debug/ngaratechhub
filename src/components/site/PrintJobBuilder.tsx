import { useMemo, useState } from "react";
import { bulkPrintRate } from "@/lib/service-details";
import { waLink, formatKES } from "@/lib/business";
import { WhatsAppIcon } from "./WhatsAppIcon";
import { PrintFinishPreview } from "./PrintFinishPreview";

const TYPES = ["Black & white", "Full colour"];
const SIDES = ["Single-sided", "Double-sided"];
const FINISH = ["Loose sheets", "Stapled sets", "Tape binding", "Spiral binding"];
const PAPERS = ["White 80gsm", "Cream 80gsm", "White 100gsm", "Glossy 150gsm"];
const SIZES = ["A4", "A3"];
type DocumentLine = { id: number; pages: string; copies: string };
const positive = (v: string) => { const n = Math.floor(Number(v)); return Number.isSafeInteger(n) && n > 0 ? n : 0; };

function Pills({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return <fieldset><legend className="text-sm font-semibold">{label}</legend><div className="mt-2 flex flex-wrap gap-2">{options.map((o) => <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(o)} className={"rounded-full border px-3 py-2 text-sm " + (value === o ? "border-brand bg-brand text-brand-foreground" : "bg-background hover:border-brand")}>{o}</button>)}</div></fieldset>;
}

export function PrintJobBuilder() {
  const [docs, setDocs] = useState<DocumentLine[]>([{ id: 1, pages: "200", copies: "1" }]);
  const [nextId, setNextId] = useState(2);
  const [type, setType] = useState("Black & white");
  const [sides, setSides] = useState("Single-sided");
  const [finish, setFinish] = useState("Loose sheets");
  const [size, setSize] = useState("A4");
  const [paper, setPaper] = useState("White 80gsm");
  const [notes, setNotes] = useState("");
  const lines = docs.map(d => ({ pages: positive(d.pages), copies: positive(d.copies) }));
  const printedSides = lines.reduce((n,d) => n + d.pages*d.copies, 0);
  const physicalSheets = lines.reduce((n,d) => n + (sides === "Double-sided" ? Math.ceil(d.pages/2) : d.pages)*d.copies, 0);
  const valid = lines.every(d => d.pages > 0 && d.copies > 0) && printedSides >= 200;
  const rate = bulkPrintRate(Math.max(200,printedSides), type === "Full colour" ? "Colour" : "Black & white", sides as "Single-sided" | "Double-sided");
  const total = rate * printedSides;
  const message = useMemo(() => {
    return ["Hello Ngara Tech Hub, I'd like a quote for a bulk printing job:", ...lines.map((d,i) => "• Document " + (i+1) + ": " + d.pages + " pages × " + d.copies + " copies"), "• Total printed sides: " + printedSides, "• Rate: " + formatKES(rate) + " per printed side", "• Printing estimate: " + formatKES(total), "• Print: " + type, "• Paper size: " + size, "• Paper stock: " + paper, "• Sides: " + sides, "• Finishing: " + finish, notes.trim() ? "• Notes: " + notes.trim() : "", "Please confirm the complete price before production."].filter(Boolean).join("\n");
  }, [docs,type,sides,finish,notes,size,paper,printedSides,rate,total]);
  const update = (id:number,key:"pages"|"copies",value:string) => setDocs(old => old.map(d => d.id === id ? {...d,[key]:value.replace(/[^0-9]/g,"")} : d));
  return <section className="container-site pb-16">
    <div className="rounded-xl border bg-card p-4 sm:p-6 lg:p-8">
      <p className="eyebrow">Interactive print studio</p><h2 className="display mt-2 text-2xl md:text-3xl">Build your bulk print job</h2>
      <p className="mt-2 text-sm text-muted-foreground">Add each document separately. Your sheet count, print rate and estimate update as you go.</p>
      <div className="mt-7 grid gap-7 lg:grid-cols-[minmax(0,3fr)_minmax(280px,2fr)] lg:items-start">
        <div className="min-w-0 space-y-7">
          <section><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Step 1</p><h3 className="mt-1 font-bold">Your documents</h3></div><button type="button" onClick={() => {setDocs(old => [...old,{id:nextId,pages:"1",copies:"1"}]);setNextId(n=>n+1);}} className="rounded-md border px-3 py-2 text-sm font-semibold hover:border-brand">+ Add document</button></div>
            <div className="mt-3 space-y-3">{docs.map((d,i) => <div key={d.id} className="rounded-lg border bg-background p-3"><div className="mb-3 flex items-center justify-between"><span className="text-sm font-semibold">Document {i+1}</span>{docs.length>1 && <button type="button" onClick={()=>setDocs(old=>old.filter(x=>x.id!==d.id))} className="text-xs text-destructive">Remove</button>}</div><div className="grid grid-cols-2 gap-3"><label className="text-xs font-medium text-muted-foreground">Pages per copy<input type="number" min="1" value={d.pages} onChange={e=>update(d.id,"pages",e.target.value)} className="mt-1 h-11 w-full rounded-md border bg-card px-3 text-base font-semibold text-foreground"/></label><label className="text-xs font-medium text-muted-foreground">Number of copies<input type="number" min="1" value={d.copies} onChange={e=>update(d.id,"copies",e.target.value)} className="mt-1 h-11 w-full rounded-md border bg-card px-3 text-base font-semibold text-foreground"/></label></div></div>)}</div>
            {!valid && <p className="mt-2 text-xs text-destructive" role="alert">Enter valid page and copy counts. Bulk pricing starts at 200 printed sides.</p>}
          </section>
          <section className="space-y-5"><div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Step 2</p><h3 className="mt-1 font-bold">Print setup</h3></div><Pills label="Print type" options={TYPES} value={type} onChange={setType}/><Pills label="Paper size" options={SIZES} value={size} onChange={setSize}/><Pills label="Print sides" options={SIDES} value={sides} onChange={setSides}/><Pills label="Paper stock" options={PAPERS} value={paper} onChange={setPaper}/><Pills label="Finishing" options={FINISH} value={finish} onChange={setFinish}/></section>
          <section><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Step 3</p><h3 className="mt-1 font-bold">Special instructions</h3><label className="mt-3 block text-sm font-medium">Notes (optional)<textarea value={notes} onChange={e=>setNotes(e.target.value)} maxLength={300} rows={3} className="mt-2 w-full rounded-md border bg-background p-3 text-sm" placeholder="e.g. Keep each document separate and staple each set."/></label></section>
        </div>
        <aside className="min-w-0 lg:sticky lg:top-24"><div className="rounded-xl border bg-background p-4 sm:p-5"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Live job preview</p><h3 className="mt-1 font-bold">Your print stack</h3>
          <div className="mt-4"><PrintFinishPreview size={size} paper={paper} finish={finish} sides={sides} printedSides={printedSides} physicalSheets={physicalSheets} documents={docs.length} type={type}/></div>
          <div className="mt-4 space-y-2 rounded-lg bg-card p-3 text-sm"><div className="flex justify-between"><span className="text-muted-foreground">Printed sides</span><strong>{printedSides.toLocaleString("en-KE")}</strong></div><div className="flex justify-between"><span className="text-muted-foreground">Physical sheets</span><strong>{physicalSheets.toLocaleString("en-KE")}</strong></div><div className="flex justify-between"><span className="text-muted-foreground">Rate per side</span><strong>{formatKES(rate)}</strong></div><div className="border-t pt-2"><p className="text-xs text-muted-foreground">Estimated printing total</p><p className="text-2xl font-extrabold">{formatKES(total)}</p></div><p className="text-[11px] text-muted-foreground">Standard bulk rates applied to combined printed sides. A3, upgraded stock, finishing and delivery are confirmed separately.</p></div>
          <a href={valid ? waLink(message) : undefined} target="_blank" rel="noreferrer" aria-disabled={!valid} className={"mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-whatsapp px-4 py-3 text-center font-semibold text-whatsapp-foreground " + (!valid ? "pointer-events-none opacity-50" : "")}><WhatsAppIcon className="h-5 w-5"/>Request final quote</a>
        </div></aside>
      </div>
    </div>
    <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 p-3 shadow-lg backdrop-blur lg:hidden"><div className="container-site flex items-center justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Live estimate</p><p className="text-lg font-extrabold">{formatKES(total)}</p><p className="text-[10px] text-muted-foreground">{printedSides.toLocaleString("en-KE")} sides · {physicalSheets.toLocaleString("en-KE")} sheets</p></div><span className="rounded-md bg-muted px-3 py-2 text-xs font-semibold">{valid ? "Quote ready above" : "Minimum 200 sides"}</span></div></div><div className="h-20 lg:hidden"/>
  </section>;
}