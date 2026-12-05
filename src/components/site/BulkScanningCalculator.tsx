import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, MessageCircle, Minus, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { waLink } from "@/lib/business";

const MIN_PAGES = 200;
const RATE = 5;
const money = (n: number) => `KES ${n.toLocaleString("en-KE")}`;
const scanTypes = ["Documents & files", "Photos & pictures", "Books & registers", "Records & archives"];
const formats = ["Searchable PDF", "PDF", "JPEG images"];
const sizes = ["A4", "A3", "ID & small items"];

export function BulkScanningCalculator() {
  const [pages, setPages] = useState(200);
  const [copies, setCopies] = useState(1);
  const [scanType, setScanType] = useState(scanTypes[0]);
  const [format, setFormat] = useState(formats[0]);
  const [size, setSize] = useState(sizes[0]);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [copied, setCopied] = useState(false);
  const totalPages = Number.isSafeInteger(pages) && Number.isSafeInteger(copies) && pages > 0 && copies > 0 ? pages * copies : 0;
  const valid = Number.isSafeInteger(totalPages) && totalPages >= MIN_PAGES;
  const total = totalPages * RATE;
  const message = [
    "Bulk Scanning Quote — Ngara Tech Hub",
    `Pages per document: ${pages}`,
    `Number of copies: ${copies}`,
    `Total pages to scan: ${totalPages}`,
    `Material: ${scanType}`,
    `Output: ${format}`,
    `Scan size: ${size}`,
    `Rate: KES ${RATE} per page`,
    `Estimated total: KES ${total.toLocaleString("en-KE")}`,
    "Please confirm the final price, turnaround and file delivery method."
  ].join("\\n");
  const selectClass = "mt-2 h-12 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground";
  const choose = (items: string[], value: string, set: (value: string) => void) => (
    <div className="grid gap-3 sm:grid-cols-2">{items.map(item => <Button key={item} type="button" variant="outline" aria-pressed={value === item} onClick={() => set(item)} className={`h-auto min-h-14 justify-between whitespace-normal text-left ${value === item ? "border-brand bg-brand/10 ring-1 ring-brand" : ""}`}>{item}{value === item && <Check className="h-4 w-4 shrink-0 text-brand" />}</Button>)}</div>
  );
  const go = (next: number) => { setStep(next); setReached(prev => Math.max(prev, next)); };
  return <section id="bulk-scanning-calculator" aria-label="Bulk scanning price calculator" className="scroll-mt-24 border-y border-border bg-card py-10 text-foreground md:py-14">
    <div className="container-site mx-auto max-w-5xl space-y-6">
      <header><p className="eyebrow">Plan your scanning order</p><h2 className="display mt-2 text-2xl md:text-3xl">Bulk scanning price calculator</h2><p className="mt-2 text-sm text-muted-foreground">{totalPages.toLocaleString("en-KE")} total pages · KES {RATE} per page</p></header>
      <nav aria-label="Calculator steps" className="grid grid-cols-2 gap-2 sm:grid-cols-4">{["Pages", "What to scan", "File format & size", "Your price"].map((label, index) => <Button key={label} type="button" variant="ghost" disabled={index > reached} aria-current={step === index ? "step" : undefined} onClick={() => go(index)} className={`h-auto min-h-12 justify-start whitespace-normal rounded-none border-b-2 text-xs ${step === index ? "border-brand text-brand" : "border-border text-muted-foreground"}`}>{index + 1}. {label}</Button>)}</nav>
      {step === 0 && <div className="space-y-5"><h3 className="text-lg font-semibold">How many pages do you need scanned?</h3><p className="text-sm text-muted-foreground">Minimum order: {MIN_PAGES} total scanned pages, including all copies.</p>
        <div className="grid gap-4 sm:grid-cols-2">{([{label:"Pages per document",value:pages,set:setPages},{label:"Number of copies",value:copies,set:setCopies}] as const).map(item => <label key={item.label} className="text-sm font-medium">{item.label}<span className="mt-2 flex items-center overflow-hidden rounded-lg border border-border"><Button type="button" variant="ghost" size="icon" aria-label={`Decrease ${item.label}`} onClick={() => item.set(Math.max(1,item.value-1))}><Minus className="h-4 w-4"/></Button><Input type="number" min={1} step={1} value={item.value || ""} onChange={e => item.set(Number(e.target.value))} className="min-w-0 rounded-none border-x border-y-0 text-center shadow-none"/><Button type="button" variant="ghost" size="icon" aria-label={`Increase ${item.label}`} onClick={() => item.set(item.value+1)}><Plus className="h-4 w-4"/></Button></span></label>)}</div>
        {!valid && <p role="alert" className="text-sm text-destructive">Please enter valid quantities for at least {MIN_PAGES} total pages.</p>}
      </div>}
      {step === 1 && <div className="space-y-4"><h3 className="text-lg font-semibold">What are you scanning?</h3>{choose(scanTypes,scanType,setScanType)}</div>}
      {step === 2 && <div className="space-y-6"><div><h3 className="text-lg font-semibold">Choose your output file</h3><p className="mt-1 text-sm text-muted-foreground">Searchable PDF lets you search for text inside supported scanned documents.</p>{choose(formats,format,setFormat)}</div><div><h3 className="mb-3 text-lg font-semibold">Choose scan size</h3>{choose(sizes,size,setSize)}</div></div>}
      {step === 3 && <div className="space-y-5"><h3 className="text-lg font-semibold">Your scanning estimate</h3><div className="rounded-xl border border-border bg-background p-5"><dl className="space-y-3 text-sm"><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Total pages</dt><dd className="font-medium">{totalPages.toLocaleString("en-KE")}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Rate per page</dt><dd>{money(RATE)}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Material</dt><dd>{scanType}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Output</dt><dd>{format}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Scan size</dt><dd>{size}</dd></div></dl><div className="mt-5 border-t border-border pt-5"><p className="text-sm text-muted-foreground">Estimated total</p><p className="mt-1 text-3xl font-bold text-brand">{money(total)}</p><p className="mt-1 text-xs text-muted-foreground">{totalPages.toLocaleString("en-KE")} pages × KES {RATE}</p></div></div>
        <div className="grid gap-2 sm:grid-cols-2"><Button asChild className="h-auto min-h-12 whitespace-normal"><a href={waLink(message)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4"/>Request this scan order on WhatsApp</a></Button><Button type="button" variant="outline" onClick={async()=>{try{await navigator.clipboard.writeText(message);setCopied(true);}catch{setCopied(false);}}}><Copy className="h-4 w-4"/>{copied ? "Quote copied" : "Copy quote"}</Button></div><p className="text-xs text-muted-foreground">Estimate excludes any special handling or delivery charges. Final price and turnaround are confirmed before scanning.</p>
      </div>}
      <div className="flex flex-wrap justify-between gap-3 border-t border-border pt-5">{step > 0 ? <Button type="button" variant="outline" onClick={()=>go(step-1)}><ArrowLeft className="h-4 w-4"/>Back</Button> : <span/>}<Button type="button" disabled={step===0 && !valid} onClick={()=>step===3 ? (setPages(200),setCopies(1),setScanType(scanTypes[0]),setFormat(formats[0]),setSize(sizes[0]),setStep(0),setReached(0),setCopied(false)) : go(step+1)}>{step===3 ? <RotateCcw className="h-4 w-4"/> : null}{["Choose what to scan","Choose file format","See my price","Start over"][step]}{step<3 && <ArrowRight className="h-4 w-4"/>}</Button></div>
    </div>
  </section>;
}
