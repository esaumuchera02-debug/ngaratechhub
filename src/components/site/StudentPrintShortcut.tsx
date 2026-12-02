import { Link } from "@tanstack/react-router";
import { ArrowRight, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cardPrice, SERVICE_DETAILS } from "@/lib/service-details";
import { formatKES, waLink } from "@/lib/business";
import { SERVICE_SLUGS } from "@/lib/services";

export function StudentPrintShortcut() {
  const detail = SERVICE_DETAILS["Document Printing"];
  return <section className="border-y bg-accent/40"><div className="container-site flex flex-col gap-5 py-7 md:flex-row md:items-center md:justify-between">
    <div className="flex items-start gap-4"><GraduationCap className="mt-1 h-7 w-7 shrink-0 text-brand" /><div><h2 className="text-xl font-bold">Student quick-print</h2><p className="mt-1 text-sm text-muted-foreground">Assignments, notes &amp; reports{detail ? ` · B&W from ${formatKES(cardPrice(detail))} / page` : ""}</p><p className="mt-1 text-xs text-muted-foreground">Most small walk-in prints ready while you wait · 200+ pages? Choose bulk printing.</p></div></div>
    <div className="flex flex-wrap gap-2"><Button asChild><Link to="/services/printing/$slug" params={{ slug: SERVICE_SLUGS["Document Printing"] ?? "documents" }}>Print documents <ArrowRight /></Link></Button><Button asChild variant="outline"><a href={waLink("Hello, I'd like to print my assignment. Can you confirm the price and pickup time?")} target="_blank" rel="noreferrer">Send my file on WhatsApp</a></Button></div>
  </div></section>;
}