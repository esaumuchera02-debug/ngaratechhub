import { useEffect, useRef } from "react";

/** Fades in `.svc-card` children with a stagger as they enter the viewport. */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const cards = Array.from(el.querySelectorAll<HTMLElement>(".svc-card"));
    el.classList.add("reveal-on");
    const io = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting);
      visible.forEach((e, i) => {
        const t = e.target as HTMLElement;
        t.style.setProperty("--d", `${Math.min(i, 6) * 70}ms`);
        t.classList.add("is-visible");
        io.unobserve(t);
      });
    }, { rootMargin: "0px 0px -40px 0px", threshold: 0.1 });
    cards.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, []);
  return ref;
}
