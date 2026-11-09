import { CreditCard, MapPin, Smartphone, Zap } from "lucide-react";
import { BUSINESS } from "@/lib/business";

const BADGES = [
  { icon: Smartphone, text: `Pay with ${BUSINESS.payments.join(", ")}` },
  { icon: MapPin, text: "Walk-in shop in Ngara, Nairobi" },
  { icon: Zap, text: "Most small prints ready while you wait" },
];

export function TrustBadges({ compact = false }: { compact?: boolean }) {
  return (
    <ul className={`flex flex-wrap gap-2 ${compact ? "text-xs" : "text-sm"}`}>
      {BADGES.map(({ icon: Icon, text }) => (
        <li key={text} className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1.5 text-muted-foreground">
          <Icon className="h-3.5 w-3.5 text-brand" /> {text}
        </li>
      ))}
    </ul>
  );
}
export { CreditCard };
