import { CreditCard, FileLock2, MapPin, ShieldCheck } from "lucide-react";

const trustItems = [
  {
    icon: MapPin,
    title: "A real Ngara location",
    description: "Visit us at Highlands Plaza, Ground Floor, opposite Qwetu Parklands.",
  },
  {
    icon: ShieldCheck,
    title: "7-day accessory replacement",
    description: "Eligible accessories can be brought back to our counter for replacement within 7 days of purchase.",
  },
  {
    icon: FileLock2,
    title: "Respect for print privacy",
    description: "Uploaded documents are used for your requested print job and are not reused as promotional material. Automatic deletion after job completion is not yet enabled.",
  },
  {
    icon: CreditCard,
    title: "Convenient collection and payment",
    description: "Free shop pickup is available. At the counter, we accept cash, M-PESA Till or STK; online checkout uses M-PESA STK Push. Never share your M-PESA PIN.",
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
