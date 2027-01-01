
import { ChevronDown } from "lucide-react";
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
  const selectedTier = tiers[activeIndex];

  return (
    <details className="rounded-xl border border-border bg-card p-4">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold"><span>View bulk volume price tiers</span><ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" /></summary>
      <p className="mt-2 text-xs text-muted-foreground">Rates are per printed page or photocopy. The selected tier follows your total quantity.</p>
      {selectedTier && <div className="mt-3 rounded-lg border border-border bg-background p-3">
        <p className="text-sm font-bold">{tierRange(selectedTier)} · Current tier</p>
        <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
          <div><p className="mb-1 font-semibold text-foreground">Black &amp; white</p><p className="text-muted-foreground">Single {formatKES(selectedTier.bw.single)}</p><p className="text-muted-foreground">Double {formatKES(selectedTier.bw.double)}</p></div>
          <div><p className="mb-1 font-semibold text-foreground">Colour</p><p className="text-muted-foreground">Single {formatKES(selectedTier.colour.single)}</p><p className="text-muted-foreground">Double {formatKES(selectedTier.colour.double)}</p></div>
        </div>
      </div>}
    </details>
  );
}
