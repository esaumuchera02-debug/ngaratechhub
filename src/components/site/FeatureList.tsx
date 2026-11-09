import { useEffect, useRef } from "react";
import { ArrowRight, type LucideIcon } from "lucide-react";

export type Feature = { text: string; icon: LucideIcon };

/**
 * "What's included" rows: each line gets an icon chip, a staggered fade-and-rise
 * entrance as it scrolls into view, and a lively hover (lift, brand accent bar,
 * chip flips to brand blue, arrow slides in). Fully disabled for reduced motion.
 */
export function FeatureList({ items }: { items: Feature[] }) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const rows = Array.from(el.querySelectorAll<HTMLElement>(".feature-item"));
    el.classList.add("feature-on");
    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .forEach((e, i) => {
            const t = e.target as HTMLElement;
            t.style.setProperty("--d", `${Math.min(i, 6) * 70}ms`);
            t.classList.add("is-visible");
            io.unobserve(t);
          });
      },
      { rootMargin: "0px 0px -40px 0px", threshold: 0.1 },
    );
    rows.forEach((r) => io.observe(r));
    return () => io.disconnect();
  }, []);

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
