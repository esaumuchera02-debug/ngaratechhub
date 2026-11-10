import { Send, CheckCircle2, Store } from "lucide-react";

const STEPS = [
  { icon: Send, t: "Send your file", d: "Send your PDF, Word document, image or idea on WhatsApp or by email." },
  { icon: CheckCircle2, t: "Review & approve", d: "We confirm the paper, quantity and price with you before we print." },
  { icon: Store, t: "Collect your order", d: "Pick up your prints or accessories at our shop in Ngara, Nairobi." },
];

export function HowItWorks() {
  return (
    <section className="flow-reveal container-site py-14 md:py-20">
      <p className="eyebrow">How it works</p>
      <h2 className="display mt-3 text-3xl md:text-4xl">Order in three simple steps.</h2>
      <ol className="relative mt-8 grid gap-0 md:mt-10 md:grid-cols-3 md:gap-6">
        {STEPS.map((s, i) => (
          <li
            key={s.t}
            className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 pb-7 last:pb-0 md:block md:rounded-lg md:border md:bg-card md:p-6"
          >
            {/* Mobile timeline connector */}
            {i < STEPS.length - 1 && (
              <span aria-hidden className="absolute left-[1.375rem] top-12 bottom-0 w-px bg-border md:hidden" />
            )}
            <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-brand md:hidden">
              <s.icon className="h-5 w-5" />
            </span>
            <div className="min-w-0 pt-0.5 md:pt-0">
              <span className="text-xs font-bold uppercase tracking-wider text-brand md:text-sm md:normal-case md:tracking-normal">Step {i + 1}</span>
              <s.icon className="mt-4 hidden h-7 w-7 text-brand md:block" />
              <h3 className="mt-1 text-lg font-bold md:mt-4">{s.t}</h3>
              <p className="mt-1 text-sm text-muted-foreground md:mt-1.5">{s.d}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
