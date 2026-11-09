import { useOnceReveal } from "@/hooks/use-once-reveal";

/**
 * Fades in `.svc-card` children with a stagger as they enter the viewport.
 * Each card animates once per page visit and then stays visible.
 */
export function useReveal<T extends HTMLElement>() {
  return useOnceReveal<T>({
    selector: ".svc-card",
    containerClass: "reveal-on",
    step: 70,
    maxSteps: 6,
    rootMargin: "0px 0px -40px 0px",
    threshold: 0.1,
  });
}
