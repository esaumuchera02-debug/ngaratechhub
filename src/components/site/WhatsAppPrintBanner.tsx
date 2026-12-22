import { ArrowRight, LockKeyhole, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import { waLink } from "@/lib/business";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";

export function WhatsAppPrintBanner() {
  return (
    <section className="container-site py-5" aria-label="Online printing checkout and customer assistance">
      <div className="flex flex-col gap-4 rounded-xl border border-primary/20 bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><LockKeyhole className="h-5 w-5" /></span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-primary">Recommended · Secure online ordering</p>
            <h2 className="mt-1 text-lg font-bold">Upload privately and order online</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">Use online checkout to submit your print files through the website, review your order and pay by M-Pesa. Want help choosing paper, colour or finishing? Ask us on WhatsApp first.</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:min-w-48">
          <Button asChild className="h-11">
            <Link to="/services" hash="printing">Start an online order <ArrowRight className="h-4 w-4" /></Link>
          </Button>
          <Button asChild variant="outline" className="h-11">
            <a href={waLink("Hello Ngara Tech Hub, I need help choosing printing options before I place my order online.")} target="_blank" rel="noreferrer">
              <WhatsAppIcon className="h-4 w-4" /> Ask on WhatsApp <MessageCircle className="h-4 w-4" />
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}
