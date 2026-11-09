import { ArrowRight, type LucideIcon } from "lucide-react";
import { useOnceReveal } from "@/hooks/use-once-reveal";

export type Feature = { text: string; icon: LucideIcon };

/**
 * "What's included" rows: each line gets an icon chip, a staggered fade-and-rise
 * entrance as it scrolls into view (once per page visit — they stay put after),
 * and a lively hover (lift, brand accent bar, chip flips to brand blue, arrow
 * slides in). Fully disabled for reduced motion.
 */
export function FeatureList({ items, layout = "list" }: { items: Feature[]; layout?: "list" | "grid" }) {
  const ref = useOnceReveal<HTMLUListElement>({
    selector: ".feature-item",
    containerClass: "feature-on",
    step: 70,
    maxSteps: 6,
    rootMargin: "0px 0px -40px 0px",
    threshold: 0.1,
  });

  if (layout === "grid") {
    return (
      <ul ref={ref} className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(({ text, icon: Icon }) => (
          <li
            key={text}
            className="feature-item group flex flex-col items-start gap-3 rounded-md border bg-card p-5 text-sm font-medium"
          >
            <span className="feature-chip grid h-9 w-9 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
              <Icon className="h-4 w-4" />
            </span>
            <span className="min-w-0">{text}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul ref={ref} className="mt-6 grid gap-3">
      {items.map(({ text, icon: Icon }) => (
        <li
          key={text}
          className="feature-item group flex items-center gap-3 rounded-md border bg-card p-4 text-sm font-medium"
        >
          <span className="feature-chip grid h-9 w-9 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
            <Icon className="h-4 w-4" />
          </span>
          <span className="min-w-0">{text}</span>
          <ArrowRight className="feature-arrow ml-auto hidden h-4 w-4 shrink-0 text-brand sm:block" />
        </li>
      ))}
    </ul>
  );
}
