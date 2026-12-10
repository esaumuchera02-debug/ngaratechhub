import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Headphones, ShieldCheck } from "lucide-react";

const offers = [
  { title: "Protect your phone", description: "Browse cases, screen protectors and other everyday phone protection essentials.", icon: ShieldCheck, href: "/shop", action: "Shop accessories" },
  { title: "Power through campus", description: "Find chargers, cables and power accessories for classes, study sessions and commutes.", icon: Headphones, href: "/shop", action: "Browse tech" },
  { title: "Print your coursework", description: "Print assignments, notes and reports, with bulk options for larger sets.", icon: BookOpen, href: "/services", action: "Explore printing" },
] as const;

export function CampusEssentials() {
  return <section className="border-y bg-primary/[0.035]">
    <div className="container-site py-12 md:py-16">
      <div className="max-w-2xl"><p className="eyebrow">STUDENT ESSENTIALS</p><h2 className="display mt-2 text-3xl sm:text-4xl">Campus life, covered.</h2><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Get your everyday phone accessories and coursework printing in one convenient stop in Ngara.</p></div>
      <div className="mt-7 grid gap-3 md:grid-cols-3">
        {offers.map((offer) => {
          const Icon = offer.icon;
          return <article key={offer.title} className="rounded-xl border bg-card p-5">
            <Icon className="h-6 w-6 text-primary" />
            <h3 className="mt-4 font-bold">{offer.title}</h3>
            <p className="mt-2 min-h-12 text-sm text-muted-foreground">{offer.description}</p>
            <Link to={offer.href} className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline">{offer.action}<ArrowRight className="h-4 w-4" /></Link>
          </article>;
        })}
      </div>
      <p className="mt-5 text-xs text-muted-foreground">First online shop order? Check the available 5% first-order offer at checkout. Terms and eligibility apply.</p>
    </div>
  </section>;
}
