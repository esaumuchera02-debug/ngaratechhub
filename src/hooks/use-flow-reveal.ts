import { useEffect, useRef } from "react";

/** Fades & rises `.flow-reveal` sections as they enter the viewport. */
export function useFlowReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const items = Array.from(el.querySelectorAll<HTMLElement>(".flow-reveal"));
    el.classList.add("flow-on");
    const io = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => {
        const t = e.target as HTMLElement;
        t.style.setProperty("--d", `${Math.min(i, 3) * 90}ms`);
        t.classList.add("is-visible");
        io.unobserve(t);
      });
    }, { rootMargin: "0px 0px -60px 0px", threshold: 0.08 });
    items.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, []);
  return ref;
}
