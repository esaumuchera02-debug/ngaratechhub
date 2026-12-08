import { Check, Clock, Zap } from "lucide-react";

export function BulkSavingsComparison() {
  return (
    <section className="container-site py-7" aria-label="Printing savings and turnaround">
      <div className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
        <div className="rounded-xl border bg-card p-5 sm:p-6">
          <p className="eyebrow">Bulk savings · 200+ pages</p>
          <h2 className="display mt-2 text-2xl sm:text-3xl">Print more. Pay less per page.</h2>
          <p className="mt-2 text-sm text-muted-foreground">Compare our everyday black &amp; white rate with bulk pricing for larger jobs.</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-secondary/60 p-4">
              <p className="text-xs text-muted-foreground">Everyday document printing</p>
              <p className="mt-1 text-2xl font-extrabold">KES 10</p>
              <p className="text-xs text-muted-foreground">per page</p>
            </div>
            <div className="rounded-lg border border-brand/30 bg-brand/5 p-4">
              <p className="text-xs font-semibold text-brand">Bulk B&amp;W · single-sided</p>
              <p className="mt-1 text-2xl font-extrabold text-brand">KES 3</p>
              <p className="text-xs text-muted-foreground">per page</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="font-semibold text-brand">Double-sided bulk: KES 2.50 per page</span>
            <span className="text-muted-foreground">Minimum 200 pages</span>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Bulk rates apply to qualifying jobs. Paper upgrades, binding and other finishing options may cost extra.</p>
        </div>
        <div className="rounded-xl border bg-card p-5 sm:p-6">
          <p className="eyebrow">Choose your turnaround</p>
          <div className="mt-4 space-y-4">
            <div className="flex items-start gap-3"><Zap className="mt-0.5 h-5 w-5 text-brand" /><div><p className="font-semibold">Rush · 24 hours</p><p className="text-sm text-muted-foreground">+30% (minimum KES 300) · Nairobi only</p></div></div>
            <div className="flex items-start gap-3"><Clock className="mt-0.5 h-5 w-5 text-brand" /><div><p className="font-semibold">Express · 2 days</p><p className="text-sm text-muted-foreground">+15% (minimum KES 150)</p></div></div>
            <div className="flex items-start gap-3"><Check className="mt-0.5 h-5 w-5 text-brand" /><div><p className="font-semibold">Standard · 3 days</p><p className="text-sm text-muted-foreground">No turnaround surcharge</p></div></div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Turnaround starts after artwork, payment and job details are confirmed. Rush availability is confirmed before payment.</p>
        </div>
      </div>
    </section>
  );
}
