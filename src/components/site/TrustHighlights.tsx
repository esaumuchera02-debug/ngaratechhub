import { CreditCard, FileLock2, MapPin, ScanLine } from "lucide-react";

const trustItems = [
  {
    icon: MapPin,
    title: "A real Ngara location",
    description: "Visit us at Highlands Plaza, Ground Floor, opposite Qwetu Parklands.",
  },
  {
    icon: ScanLine,
    title: "Check before you leave",
    description: "Ask our team to confirm phone compatibility and test suitable accessories at the counter.",
  },
  {
    icon: FileLock2,
    title: "Respect for print privacy",
    description: "Customer documents are handled for the requested print job and are not reused as promotional material.",
  },
  {
    icon: CreditCard,
    title: "Clear M-PESA checkout",
    description: "Online orders use M-PESA STK Push. Never share your M-PESA PIN with anyone.",
  },
];

export function TrustHighlights() {
  return (
    <section aria-label="Shopping and printing with confidence" className="container-site py-8 md:py-10">
      <div className="grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
        {trustItems.map(({ icon: Icon, title, description }) => (
          <article key={title} className="flex gap-3 rounded-xl p-2">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold">{title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
