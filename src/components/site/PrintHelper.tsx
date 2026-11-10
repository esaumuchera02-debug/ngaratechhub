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
      <div className="grid gap-8 rounded-xl border border-brand/40 bg-card p-6 shadow-lg ring-1 ring-brand/15 md:grid-cols-2 md:p-10">
        <div>
          <p className="eyebrow flex items-center gap-2"><Sparkles className="h-4 w-4" /> Printing helper</p>
          <h2 className="display mt-3 text-3xl md:text-4xl">Not sure what to order?</h2>
          <p className="mt-3 text-muted-foreground">Describe your job and we'll suggest a service and paper options, then prepare a WhatsApp message for you. We confirm prices and timing with you directly.</p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-sm font-medium">What do you need printed?
              <textarea value={need} onChange={(e) => setNeed(e.target.value)} maxLength={800} rows={3} placeholder="e.g. Labels for my juice bottles" className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-sm" />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">Quantity (optional)
                <input value={quantity} onChange={(e) => setQuantity(e.target.value)} maxLength={60} placeholder="e.g. 200" className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-sm" />
              </label>
              <label className="block text-sm font-medium">Colour
                <select value={colour} onChange={(e) => setColour(e.target.value as typeof colour)} className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-sm">
                  {COLOURS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
            </div>
            <button type="submit" disabled={loading} className="btn-lift inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Get a suggestion
            </button>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </form>
        </div>
        <div aria-live="polite" className="flex flex-col justify-center rounded-lg bg-surface p-6">
          {advice ? (
            <>
              <p className="text-sm text-muted-foreground">We suggest</p>
              <h3 className="mt-1 text-2xl font-bold">{advice.service}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{advice.reason}</p>
              {advice.options.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">{advice.options.map((o) => <span key={o} className="rounded-full border bg-card px-3 py-1 text-xs font-medium">{o}</span>)}</div>
              )}
              {advice.questions.length > 0 && (
                <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{advice.questions.map((q) => <li key={q}>{q}</li>)}</ul>
              )}
              <a href={waLink(buildHelperMessage({ need, quantity, colour, advice }))} target="_blank" rel="noreferrer" className="btn-lift mt-6 inline-flex items-center justify-center gap-2 rounded-md bg-whatsapp px-5 py-3 text-sm font-semibold text-whatsapp-foreground">
                <WhatsAppIcon className="h-4 w-4" /> Send enquiry on WhatsApp
              </a>
              <p className="mt-2 text-xs text-muted-foreground">Prices and timing are confirmed by our team on WhatsApp.</p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Your suggestion will appear here.</p>
          )}
        </div>
      </div>
    </section>
  );
}
