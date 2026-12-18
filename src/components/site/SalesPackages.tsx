import { ArrowRight, BriefcaseBusiness, CalendarDays, GraduationCap, Megaphone, Rocket } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { waLink } from "@/lib/business";
import { Button } from "@/components/ui/button";

const packages = [
  {
    name: "Startup Branding Kit",
    description: "A practical starting point for a new business building a consistent identity.",
    includes: ["Business cards", "Letterhead artwork", "Logo or brand artwork consultation", "Social profile artwork"],
    icon: Rocket,
  },
  {
    name: "Business Marketing Kit",
    description: "Printed materials to help promote your products, services or next campaign.",
    includes: ["Flyers or brochures", "Business cards", "Poster or promotional artwork", "Print-ready file check"],
    icon: Megaphone,
  },
  {
    name: "Corporate Office Kit",
    description: "A coordinated set of everyday printed materials for a professional workplace.",
    includes: ["Letterheads", "Branded envelopes", "Receipt or invoice books", "Business cards"],
    icon: BriefcaseBusiness,
  },
  {
    name: "Event Branding Kit",
    description: "Coordinate promotional and attendee materials for an event or exhibition.",
    includes: ["Event flyers or programmes", "Posters or banners", "Name badges or lanyards quoted to specification", "Print-ready file check"],
    icon: CalendarDays,
  },
  {
    name: "Student & Study Kit",
    description: "Get course and project documents prepared together in one print enquiry.",
    includes: ["Bulk document printing", "Photocopying", "Binding options", "Lamination where required"],
    icon: GraduationCap,
  },
];

export function SalesPackages() {
  return (
    <section aria-labelledby="sales-packages-title" className="flow-reveal border-y bg-surface">
      <div className="container-site py-14 md:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="eyebrow">Print more easily</p>
          <h2 id="sales-packages-title" className="display mt-3 text-[2rem] leading-tight sm:text-4xl md:text-5xl">
            Printing packages, made around your needs.
          </h2>
          <p className="mt-4 text-muted-foreground">
            Bring related print jobs together in one enquiry. Tell us your quantities, sizes, materials and deadline, and we’ll confirm the specification and quotation before production.
          </p>
        </div>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {packages.map(({ name, description, includes, icon: Icon }) => (
            <article key={name} className="flex h-full flex-col rounded-xl border bg-card p-5 shadow-sm">
              <div className="mb-4 grid h-11 w-11 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold">{name}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{description}</p>
              <ul className="mt-4 flex-1 space-y-2 text-sm">
                {includes.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span aria-hidden="true" className="font-bold text-brand">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs font-medium text-muted-foreground">Custom quote · Price confirmed before ordering</p>
              <Button asChild className="mt-4 w-full">
                <a href={waLink(`Hello Ngara Tech Hub, I'd like a quotation for the ${name}. Please help me confirm the available options, quantities, pricing and turnaround.`)} target="_blank" rel="noreferrer">
                  Request a quote <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
            </article>
          ))}
        </div>
        <div className="mt-7 flex justify-center">
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link to="/services/printing/ready-made-print-packages">Explore all package details and customise <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
        <p className="mt-5 text-center text-xs text-muted-foreground">
          Package contents are starting points and can be adjusted. Final inclusions, artwork requirements, pricing and turnaround are confirmed in your quotation.
        </p>
      </div>
    </section>
  );
}
