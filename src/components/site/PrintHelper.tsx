import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, Loader2 } from "lucide-react";
import { recommendPrinting, type PrintAdvice } from "@/lib/print-helper.functions";
import { waLink } from "@/lib/business";
import { WhatsAppIcon } from "./WhatsAppIcon";

const COLOURS = ["Not sure", "Black & white", "Colour"] as const;

export function buildHelperMessage(a: { need: string; quantity: string; colour: string; advice: PrintAdvice }) {
  return [
    "Printing enquiry — Ngara Tech Hub",
    "",
    `What I need: ${a.need}`,
    a.quantity ? `Quantity: ${a.quantity}` : null,
    `Colour: ${a.colour}`,
    `Suggested service: ${a.advice.service}`,
    a.advice.options.length ? `Options: ${a.advice.options.join(", ")}` : null,
    "",
    "Please confirm the price and when it can be ready.",
  ].filter((l) => l !== null).join("\n");
}

export function PrintHelper() {
  const run = useServerFn(recommendPrinting);
  const [need, setNeed] = useState("");
  const [quantity, setQuantity] = useState("");
  const [colour, setColour] = useState<(typeof COLOURS)[number]>("Not sure");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [advice, setAdvice] = useState<PrintAdvice | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (need.trim().length < 5) { setError("Tell us a little about your print job."); return; }
    setLoading(true); setError(null); setAdvice(null);
    try {
      const r = await run({ data: { need, quantity: quantity || undefined, colour } });
      setAdvice(r.advice); setError(r.error);
    } catch { setError("Something went wrong. Please try again or message us on WhatsApp."); }
    finally { setLoading(false); }
  }

  return (
    <section id="helper" className="flow-reveal container-site pb-12">
      <div className="rounded-xl border border-brand/30 bg-card p-5 ring-1 ring-brand/10 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p className="eyebrow flex items-center gap-2"><Sparkles className="h-4 w-4" /> Printing helper</p>
          <p className="text-xs text-muted-foreground">Prices and timing confirmed on WhatsApp</p>
        </div>
        <h2 className="mt-2 text-xl font-bold tracking-tight md:text-2xl">Not sure what to order? Tell us the job.</h2>

        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="block text-sm font-medium">
            <span className="sr-only">What do you need printed?</span>
            <textarea value={need} onChange={(e) => setNeed(e.target.value)} maxLength={800} rows={2} placeholder="e.g. Labels for my juice bottles" className="min-h-[46px] w-full rounded-md border bg-background px-3 py-2.5 text-sm" />
          </label>
          <div className="flex flex-wrap items-end gap-3">
            <label className="block text-sm font-medium">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quantity</span>
              <input value={quantity} onChange={(e) => setQuantity(e.target.value)} maxLength={60} placeholder="e.g. 200" className="w-full rounded-md border bg-background px-3 py-2 text-sm sm:w-28" />
            </label>
            <label className="block text-sm font-medium">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Colour</span>
              <select value={colour} onChange={(e) => setColour(e.target.value as typeof colour)} className="w-full rounded-md border bg-background px-3 py-2 text-sm sm:w-40">
                {COLOURS.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <button type="submit" disabled={loading} className="btn-lift ml-auto inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Get a suggestion
            </button>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </form>

        <div aria-live="polite">
          {advice && (
            <div className="mt-4 rounded-lg bg-surface p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">We suggest</p>
              <h3 className="mt-1 text-lg font-bold">{advice.service}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{advice.reason}</p>
              {advice.options.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">{advice.options.map((o) => <span key={o} className="rounded-full border bg-card px-3 py-1 text-xs font-medium">{o}</span>)}</div>
              )}
              {advice.questions.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{advice.questions.map((q) => <li key={q}>{q}</li>)}</ul>
              )}
              <a href={waLink(buildHelperMessage({ need, quantity, colour, advice }))} target="_blank" rel="noreferrer" className="btn-lift mt-4 inline-flex items-center gap-2 rounded-md bg-whatsapp px-5 py-2.5 text-sm font-semibold text-whatsapp-foreground">
                <WhatsAppIcon className="h-4 w-4" /> Send enquiry on WhatsApp
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
