import { ArrowRight, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { waLink } from "@/lib/business";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";

export function WhatsAppPrintBanner() {
  return (
    <section className="container-site py-5" aria-label="Send a document for printing">
      <div className="flex flex-col gap-4 rounded-xl border border-whatsapp/25 bg-whatsapp/5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-whatsapp/10 text-whatsapp"><FileText className="h-5 w-5" /></span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-whatsapp">Skip the queue</p>
            <h2 className="mt-1 text-lg font-bold">Send your PDF before you arrive</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">Share your document on WhatsApp, confirm the price and collection time, then pick it up at Highlands Plaza, opposite Qwetu Parklands.</p>
          </div>
        </div>
        <Button asChild className="h-11 shrink-0 bg-whatsapp text-whatsapp-foreground hover:bg-whatsapp/90">
          <a href={waLink("Hello Ngara Tech Hub, I'd like to send a PDF/document for printing. I'll attach my file here. Please confirm the price and collection time.")} target="_blank" rel="noreferrer">
            <WhatsAppIcon className="h-4 w-4" /> Send PDF on WhatsApp <ArrowRight className="h-4 w-4" />
          </a>
        </Button>
      </div>
    </section>
  );
}
