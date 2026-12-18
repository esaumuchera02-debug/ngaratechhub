import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

const offers = [
  {
    title: "Protect your phone",
    description: "Browse cases, screen protectors and other everyday phone protection essentials.",
    image: "https://images.pexels.com/photos/33061128/pexels-photo-33061128/free-photo-of-tecno-camon-smartphone-accessories-flat-lay.jpeg?auto=compress&cs=tinysrgb&w=1200",
    imageAlt: "Real product photograph of a smartphone case, charger and cable arranged as phone accessories.",
    href: "/shop",
    action: "Shop accessories",
  },
  {
    title: "Power through campus",
    description: "Find chargers, cables and power accessories for classes, study sessions and commutes.",
    image: "https://images.pexels.com/photos/5208832/pexels-photo-5208832.jpeg?auto=compress&cs=tinysrgb&w=1200",
    imageAlt: "Real flat-lay photograph of phone charging cables and accessories.",
    href: "/shop",
    action: "Browse tech",
  },
  {
    title: "Print your coursework",
    description: "Print assignments, notes and reports, with bulk options for larger sets.",
    image: "https://images.pexels.com/photos/34568328/pexels-photo-34568328.jpeg?auto=compress&cs=tinysrgb&w=1200",
    imageAlt: "Real photograph of neatly organised stacks of bound paper documents.",
    href: "/services",
    action: "Explore printing",
  },
] as const;

// Photography: Pexels free stock photos. Replace with Ngara Tech Hub's own
// shop and print-work photography when the original camera files are available.
export function CampusEssentials() {
  return <section className="border-y bg-primary/[0.035]">
    <div className="container-site py-12 md:py-16">
      <div className="max-w-2xl"><p className="eyebrow">STUDENT ESSENTIALS</p><h2 className="display mt-2 text-3xl sm:text-4xl">Campus life, covered.</h2><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Get your everyday phone accessories and coursework printing in one convenient stop in Ngara.</p></div>
      <div className="mt-7 grid gap-4 md:grid-cols-3">
        {offers.map((offer) => (
          <article key={offer.title} className="group overflow-hidden rounded-xl border bg-card transition-shadow duration-300 hover:shadow-lg">
            <Link to={offer.href} className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
              <div className="aspect-[16/10] overflow-hidden bg-muted">
                <img
                  src={offer.image}
                  alt={offer.imageAlt}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transform-none"
                />
              </div>
              <div className="p-5">
                <h3 className="font-bold">{offer.title}</h3>
                <p className="mt-2 min-h-12 text-sm leading-relaxed text-muted-foreground">{offer.description}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-primary group-hover:underline">
                  {offer.action}<ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </article>
        ))}
      </div>
      <p className="mt-5 text-xs text-muted-foreground">First online shop order? Check the available 5% first-order offer at checkout. Terms and eligibility apply.</p>
    </div>
  </section>;
}
