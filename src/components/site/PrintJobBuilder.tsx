import { useState } from "react";
import { waLink } from "@/lib/business";
import { WhatsAppIcon } from "./WhatsAppIcon";

const QTY = ["Under 50", "50", "100", "200", "500", "1,000+"];
const TYPES = ["Black & white", "Full colour"];
const SIDES = ["Single-sided", "Double-sided"];
const FINISH = ["None", "Stapled", "Spiral binding"];

export function buildJobMessage(j: { qty: string; type: string; sides: string; finish: string; notes: string }) {
  return [
    "Hello Ngara Tech Hub, I'd like a quote for a bulk printing job:",
    `• Pages/copies: ${j.qty}`,
    `• Print: ${j.type}`,
    `• Sides: ${j.sides}`,
    `• Finishing: ${j.finish}`,
    j.notes.trim() ? `• Notes: ${j.notes.trim()}` : "",
    "I'll send the file here. Please confirm the price and pickup time.",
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
  const [qty, setQty] = useState("100");
  const [type, setType] = useState<string>("Black & white");
  const [sides, setSides] = useState<string>("Single-sided");
  const [finish, setFinish] = useState<string>("None");
  const [notes, setNotes] = useState("");
  return (
    <section className="container-site pb-16">
      <div className="rounded-lg border bg-card p-6 md:p-10">
        <p className="eyebrow">Job builder</p>
        <h2 className="display mt-3 text-2xl md:text-3xl">Build your print job in a few taps</h2>
        <p className="mt-2 text-muted-foreground">Pick your options and we'll get your exact request on WhatsApp — we confirm the price before printing.</p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <Pills label="Pages / copies" options={QTY} value={qty} onChange={setQty} />
          <Pills label="Print type" options={TYPES} value={type} onChange={setType} />
          <Pills label="Sides" options={SIDES} value={sides} onChange={setSides} />
          <Pills label="Finishing" options={FINISH} value={finish} onChange={setFinish} />
        </div>
        <label className="mt-6 block text-sm font-semibold">Anything else? (optional)
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} rows={2}
            className="mt-2 w-full rounded-md border bg-background p-3 text-sm font-normal" placeholder="e.g. A4, 3 sets of notes" />
        </label>
        <a href={waLink(buildJobMessage({ qty, type, sides, finish, notes }))} target="_blank" rel="noreferrer"
          className="btn-lift mt-6 inline-flex items-center gap-2 rounded-md bg-whatsapp px-6 py-3.5 font-semibold text-whatsapp-foreground">
          <WhatsAppIcon className="h-5 w-5" /> Send job on WhatsApp
        </a>
      </div>
    </section>
  );
}
