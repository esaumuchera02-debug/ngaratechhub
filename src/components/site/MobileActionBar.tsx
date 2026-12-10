import { OpenStatus } from "./OpenStatus";
import { Printer, PackageCheck } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { waLink } from "@/lib/business";
import { WhatsAppIcon } from "./WhatsAppIcon";

export const isOrderPage = (path: string) => path.startsWith("/services/printing/");

/** Persistent mobile shortcuts for the two main customer journeys and direct support. */
export function MobileActionBar() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (path.startsWith("/admin") || path === "/auth" || isOrderPage(path)) return null;
  const item = "flex min-w-0 flex-col items-center justify-center gap-1 rounded-full py-2 text-[11px] font-bold transition-colors active:scale-[0.97]";
  const active = "bg-primary/10 text-primary";
  return (
    <div className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 md:hidden" style={{ bottom: "calc(0.65rem + env(safe-area-inset-bottom))" }}>
      <nav aria-label="Quick actions" className="glass-tabbar pointer-events-auto grid w-full max-w-md grid-cols-3 gap-1 rounded-full p-1.5 shadow-xl">
        <Link to="/services" data-active={path.startsWith("/services")} className={`${item} ${path.startsWith("/services") ? active : "text-muted-foreground"}`}>
          <Printer className="h-5 w-5" /> <span>Upload &amp; Print</span>
        </Link>
        <Link to="/account" data-active={path === "/account"} aria-current={path === "/account" ? "page" : undefined} className={`${item} ${path === "/account" ? active : "text-muted-foreground"}`}>
          <PackageCheck className="h-5 w-5" /> <span>Track Order</span>
        </Link>
        <a href={waLink("Hello Ngara Tech Hub! I need help with an order or print job.")} target="_blank" rel="noreferrer" className={`${item} bg-whatsapp text-whatsapp-foreground`}>
          <WhatsAppIcon /> <span>WhatsApp Desk</span>
        </a>
      </nav>
    </div>
  );
}

export function AnnouncementBar() {
  return (
    <div className="min-h-10 bg-primary text-primary-foreground">
      <div className="container-site flex min-h-10 flex-nowrap items-center justify-center gap-2 overflow-hidden py-2 text-center text-[11px] font-medium sm:text-sm">
        <OpenStatus />
        <span aria-hidden className="hidden opacity-50 sm:inline">·</span>
        <span className="hidden sm:inline">Ngara, Nairobi</span>
        <span aria-hidden className="opacity-50">·</span>
        <a href={waLink("Hello Ngara Tech Hub!")} target="_blank" rel="noreferrer" className="whitespace-nowrap underline-offset-2 hover:underline"><span className="hidden sm:inline">WhatsApp </span>+254 769 705 399</a>
        <span aria-hidden className="hidden opacity-50 sm:inline">·</span>
        <span className="hidden sm:inline">Printing, photocopying &amp; phone accessories</span>
      </div>
    </div>
  );
}
