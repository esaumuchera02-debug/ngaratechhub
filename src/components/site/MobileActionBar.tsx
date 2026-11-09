import { Phone } from "lucide-react";
import { BUSINESS, waLink } from "@/lib/business";
import { WhatsAppIcon } from "./WhatsAppIcon";

export function MobileActionBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 p-3 backdrop-blur md:hidden" style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}>
      <div className="grid grid-cols-2 gap-3">
        <a href={`tel:+${BUSINESS.whatsapp}`} className="inline-flex items-center justify-center gap-2 rounded-md border bg-card py-3 text-sm font-semibold active:scale-[0.98]">
          <Phone className="h-4 w-4" /> Call Us
        </a>
        <a href={waLink("Hello Ngara Tech Hub!")} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-md bg-whatsapp py-3 text-sm font-semibold text-whatsapp-foreground active:scale-[0.98]">
          <WhatsAppIcon /> WhatsApp
        </a>
      </div>
    </div>
  );
}

export function AnnouncementBar() {
  return (
    <div className="bg-primary text-primary-foreground">
      <div className="container-site flex items-center justify-center gap-2 py-2 text-center text-xs font-medium sm:text-sm">
        <span>Ngara, Nairobi</span>
        <span aria-hidden className="opacity-50">·</span>
        <a href={waLink("Hello Ngara Tech Hub!")} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">WhatsApp {BUSINESS.phoneDisplay}</a>
        <span aria-hidden className="hidden opacity-50 sm:inline">·</span>
        <span className="hidden sm:inline">Printing, photocopying &amp; phone accessories</span>
      </div>
    </div>
  );
}
