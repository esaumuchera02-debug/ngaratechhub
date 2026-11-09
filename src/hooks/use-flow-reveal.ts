import { useOnceReveal } from "@/hooks/use-once-reveal";

/**
 * Fades & rises `.flow-reveal` sections as they enter the viewport.
 * Each section animates once per page visit and then stays visible.
 */
export function useFlowReveal<T extends HTMLElement>() {
  return useOnceReveal<T>({
    selector: ".flow-reveal",
    containerClass: "flow-on",
    step: 90,
    maxSteps: 3,
    rootMargin: "0px 0px -60px 0px",
    threshold: 0.08,
  });
}
