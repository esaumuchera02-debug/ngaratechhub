import { Send, CheckCircle2, Store } from "lucide-react";

const STEPS = [
  { icon: Send, t: "Send your file", d: "Send your PDF, Word document, image or idea on WhatsApp or by email." },
  { icon: CheckCircle2, t: "Review & approve", d: "We confirm the paper, quantity and price with you before we print." },
  { icon: Store, t: "Collect your order", d: "Pick up your prints or accessories at our shop in Ngara, Nairobi." },
];

export function HowItWorks() {
  return (
    <section className="flow-reveal container-site py-20">
      <p className="eyebrow">How it works</p>
      <h2 className="display mt-3 text-3xl md:text-4xl">Order in three simple steps.</h2>
      <ol className="mt-10 grid gap-6 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.t} className="relative rounded-lg border bg-card p-6">
            <span className="text-sm font-bold text-brand">Step {i + 1}</span>
            <s.icon className="mt-4 h-7 w-7 text-brand" />
            <h3 className="mt-4 text-lg font-bold">{s.t}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{s.d}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
