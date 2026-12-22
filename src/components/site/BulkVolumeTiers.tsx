import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { bulkCalculatorRates } from "@/lib/bulk-prices";

function formatKES(value: number) {
  return `KES ${value.toLocaleString("en-KE", { maximumFractionDigits: 2 })}`;
}

function tierRange(tier: (typeof bulkCalculatorRates.tiers)[number]) {
  return tier.max === Infinity
    ? `${tier.min.toLocaleString("en-KE")}+ pages`
    : `${tier.min.toLocaleString("en-KE")}–${tier.max.toLocaleString("en-KE")} pages`;
}

export function BulkVolumeTiers({ quantity }: { quantity: number }) {
  const tiers = bulkCalculatorRates.tiers;
  const activeIndex = Math.max(0, tiers.findIndex((tier) => quantity >= tier.min && quantity <= tier.max));
  const [selectedIndex, setSelectedIndex] = useState(activeIndex);

  // Keep the displayed tier in sync with the live calculator quantity.
  useEffect(() => {
    setSelectedIndex(activeIndex);
  }, [activeIndex]);

  const selectedTier = tiers[selectedIndex] ?? tiers[activeIndex];

  return (
    <section aria-labelledby="bulk-volume-tiers-title" className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h4 id="bulk-volume-tiers-title" className="text-sm font-bold">Bulk price tiers</h4>
          <p className="mt-1 text-xs text-muted-foreground">Your rate is based on the total number of printed pages or photocopies.</p>
          <p className="mt-1 text-xs text-muted-foreground">Rates are per printed page / copy.</p>
        </div>
        <div className="w-full sm:w-[230px]">
          <Select value={String(selectedIndex)} onValueChange={(value) => setSelectedIndex(Number(value))}>
            <SelectTrigger aria-label="Choose a bulk price tier" className="h-11 w-full bg-background">
              <SelectValue placeholder="Choose a price tier" />
            </SelectTrigger>
            <SelectContent align="end">
              {tiers.map((tier, index) => (
                <SelectItem key={tier.min} value={String(index)}>
                  {tierRange(tier)}{index === activeIndex ? " · Your current tier" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="mt-1 text-right text-[11px] text-muted-foreground">
            {selectedIndex === activeIndex ? "Applied to your current quantity" : "Previewing another tier"}
          </p>
        </div>
      </div>

      {selectedTier && (
        <div className="mt-4 rounded-lg border border-border bg-background p-3" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold">{tierRange(selectedTier)}</p>
            <div className="flex flex-wrap gap-1.5">
              {selectedIndex === activeIndex && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">Your current tier</span>}
              {selectedIndex === 2 && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">Lowest colour rate</span>}
              {selectedIndex === 3 && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">Lowest B&amp;W rate</span>}
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="mb-1 font-semibold text-foreground">Black &amp; white</p>
              <p className="text-muted-foreground">Single {formatKES(selectedTier.bw.single)}</p>
              <p className="text-muted-foreground">Double {formatKES(selectedTier.bw.double)}</p>
            </div>
            <div>
              <p className="mb-1 font-semibold text-foreground">Colour</p>
              <p className="text-muted-foreground">Single {formatKES(selectedTier.colour.single)}</p>
              <p className="text-muted-foreground">Double {formatKES(selectedTier.colour.double)}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
