import { bulkCalculatorRates } from "@/lib/bulk-prices";

function formatKES(value: number) {
  return `KES ${value.toLocaleString("en-KE", { maximumFractionDigits: 2 })}`;
}

export function BulkVolumeTiers({ quantity }: { quantity: number }) {
  const tiers = bulkCalculatorRates.tiers;
  const activeIndex = tiers.findIndex((tier) => quantity >= tier.min && quantity <= tier.max);

  const activeTier = tiers[activeIndex];

  return (
    <section aria-labelledby="bulk-volume-tiers-title" className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 id="bulk-volume-tiers-title" className="text-sm font-bold">Bulk price tiers</h4>
          <p className="mt-1 text-xs text-muted-foreground">Your rate is based on the total number of printed pages or photocopies.</p>
        </div>
        {activeTier && <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">Your tier: {activeTier.min.toLocaleString("en-KE")}+ pages</span>}
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {tiers.map((tier, index) => {
          const active = index === activeIndex;
          const range = tier.max === Infinity
            ? `${tier.min.toLocaleString("en-KE")}+ pages`
            : `${tier.min.toLocaleString("en-KE")}–${tier.max.toLocaleString("en-KE")} pages`;
          return (
            <article key={tier.min} aria-current={active ? "true" : undefined} className={`rounded-lg border p-3 ${active ? "border-primary bg-primary/[0.06] ring-1 ring-primary/30" : "border-border bg-background"}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2"><p className="text-sm font-bold">{range}</p>{index === 2 && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">Lowest colour rate</span>}{index === 3 && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">Lowest B&amp;W rate</span>}</div>
                {active && <span className="text-[10px] font-bold uppercase tracking-wide text-primary">Selected</span>}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="mb-1 font-semibold text-foreground">Black &amp; white</p>
                  <p className="text-muted-foreground">Single {formatKES(tier.bw.single)}</p>
                  <p className="text-muted-foreground">Double {formatKES(tier.bw.double)}</p>
                </div>
                <div>
                  <p className="mb-1 font-semibold text-foreground">Colour</p>
                  <p className="text-muted-foreground">Single {formatKES(tier.colour.single)}</p>
                  <p className="text-muted-foreground">Double {formatKES(tier.colour.double)}</p>
                </div>
              </div>
              <p className="mt-2 text-[10px] text-muted-foreground">Per printed page / copy</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
