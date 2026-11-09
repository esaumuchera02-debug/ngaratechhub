import { useEffect, useRef } from "react";
import { hasPlayed, markPlayed, revealKey } from "@/lib/reveal-once";

type Options = {
  /** Items to animate, e.g. ".svc-card". */
  selector: string;
  /** Class added to the container to arm the hidden state, e.g. "reveal-on". */
  containerClass: string;
  /** Stagger per item in ms, and how many steps before the delay stops growing. */
  step?: number;
  maxSteps?: number;
  rootMargin?: string;
  threshold?: number;
};

/**
 * Fades & rises items as they scroll into view — exactly once per page visit.
 * Anything that has already played this visit is shown immediately (no replay),
 * and nothing is ever hidden again once it has appeared.
 */
export function useOnceReveal<T extends HTMLElement>(opts: Options) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const nodes = Array.from(el.querySelectorAll<HTMLElement>(opts.selector));
    if (!nodes.length) return;

    const {
      step = 70,
      maxSteps = 6,
      rootMargin = "0px 0px -40px 0px",
      threshold = 0.1,
    } = opts;

    // Already played this visit: put them straight in their final state.
    nodes.forEach((n) => {
      if (hasPlayed(revealKey(n, opts.selector))) {
        n.style.setProperty("--d", "0ms");
        n.classList.add("is-visible");
      }
    });

    el.classList.add(opts.containerClass);
    const pending = nodes.filter((n) => !n.classList.contains("is-visible"));

    if (!pending.length || !("IntersectionObserver" in window)) {
      pending.forEach((n) => {
        n.classList.add("is-visible");
        markPlayed(revealKey(n, opts.selector));
      });
      return;
    }

    let fired = 0;
    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .forEach((e) => {
            const t = e.target as HTMLElement;
            t.style.setProperty("--d", `${Math.min(fired++, maxSteps) * step}ms`);
            t.classList.add("is-visible");
            markPlayed(revealKey(t, opts.selector));
            io.unobserve(t);
          });
      },
      { rootMargin, threshold },
    );

    pending.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  return ref;
}
