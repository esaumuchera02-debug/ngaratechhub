import { OpenStatus } from "./OpenStatus";
import { Printer, PackageCheck, SlidersHorizontal, ShoppingBag, ShoppingCart, ArrowRight, Home, FileText } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { waLink, formatKES } from "@/lib/business";
import { WhatsAppIcon } from "./WhatsAppIcon";
import { useCart } from "@/lib/cart";

export const isOrderPage = (path: string) => path.startsWith("/services/printing/");

const isPrintingRoute = (path: string) =>
  path === "/services" ||
  path === "/services/" ||
  path.startsWith("/services/") ||
  path === "/construction-printing-nairobi";

const isCheckoutRoute = (path: string) =>
  path === "/cart" || path.startsWith("/checkout");

const actionClass = "flex min-w-0 flex-col items-center justify-center gap-1 rounded-full py-2 text-[10px] font-bold transition-all duration-200 active:scale-[0.96] sm:text-[11px]";
const activeClass = "bg-primary/10 text-primary";

/** Context-aware mobile shortcuts for the homepage, printing journey and accessory shop. */
export function MobileActionBar() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { count, total } = useCart();

  if (path.startsWith("/admin") || path === "/auth" || isOrderPage(path) || isCheckoutRoute(path)) return null;

  if (path === "/") return (
    <div className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 md:hidden" style={{ bottom: "calc(0.65rem + env(safe-area-inset-bottom))" }}>
      <nav aria-label="Homepage quick actions" className="glass-tabbar pointer-events-auto grid w-full max-w-md grid-cols-4 gap-1 rounded-full border border-border/70 bg-background/90 p-1.5 shadow-xl backdrop-blur-xl">
        <Link to="/shop" className={actionClass + " text-muted-foreground hover:text-primary"}><ShoppingBag className="h-5 w-5" /><span>Shop</span></Link>
        <Link to="/services" className={actionClass + " text-muted-foreground hover:text-primary"}><Printer className="h-5 w-5" /><span>Printing</span></Link>
        <Link to="/account" className={actionClass + " text-muted-foreground hover:text-primary"}><PackageCheck className="h-5 w-5" /><span>Track order</span></Link>
        <a href={waLink("Hello Ngara Tech Hub! I need help with your printing services or phone accessories.")} target="_blank" rel="noreferrer" className={actionClass + " bg-whatsapp text-whatsapp-foreground"}><WhatsAppIcon /><span>WhatsApp</span></a>
      </nav>
    </div>
  );

  if (isPrintingRoute(path)) return (
    <div className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 md:hidden" style={{ bottom: "calc(0.65rem + env(safe-area-inset-bottom))" }}>
      <nav aria-label="Printing quick actions" className="glass-tabbar pointer-events-auto grid w-full max-w-md grid-cols-4 gap-1 rounded-full border border-border/70 bg-background/90 p-1.5 shadow-xl backdrop-blur-xl">
        <Link to="/services" hash="printing" className={actionClass + " " + activeClass}><Printer className="h-5 w-5" /><span>Print order</span></Link>
        <a href={waLink("Hello Ngara Tech Hub! I'd like a quotation for a printing job. Please advise on pricing and turnaround.")} target="_blank" rel="noreferrer" className={actionClass + " text-muted-foreground hover:text-primary"}><FileText className="h-5 w-5" /><span>Get quote</span></a>
        <Link to="/account" className={actionClass + " text-muted-foreground hover:text-primary"}><PackageCheck className="h-5 w-5" /><span>Track order</span></Link>
        <a href={waLink("Hello Ngara Tech Hub! I need help with a print order.")} target="_blank" rel="noreferrer" className={actionClass + " bg-whatsapp text-whatsapp-foreground"}><WhatsAppIcon /><span>WhatsApp</span></a>
      </nav>
    </div>
  );

  if (path === "/shop" && count > 0) return (
    <div className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 md:hidden" style={{ bottom: "calc(0.65rem + env(safe-area-inset-bottom))" }}>
      <Link to="/cart" aria-label={"View cart: " + count + " items, " + formatKES(total) + ". Continue to checkout."} className="glass-tabbar pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 rounded-full border border-primary/20 bg-background/95 px-4 py-3 shadow-xl backdrop-blur-xl transition-all duration-300 hover:border-primary/40">
        <span className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><ShoppingCart className="h-5 w-5" /></span><span className="min-w-0 text-left"><span className="block text-xs font-semibold text-muted-foreground">{count} {count === 1 ? "item" : "items"} in your cart</span><span className="block truncate text-base font-extrabold tracking-tight text-foreground">{formatKES(total)}</span></span></span>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-4 py-3 text-xs font-bold text-primary-foreground shadow-sm">View Cart <ArrowRight className="h-4 w-4" /></span>
      </Link>
    </div>
  );

  if (path === "/shop") return (
    <div className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 md:hidden" style={{ bottom: "calc(0.65rem + env(safe-area-inset-bottom))" }}>
      <nav aria-label="Shop quick actions" className="glass-tabbar pointer-events-auto grid w-full max-w-md grid-cols-4 gap-1 rounded-full border border-border/70 bg-background/90 p-1.5 shadow-xl backdrop-blur-xl">
        <button type="button" onClick={() => document.getElementById("device-finder")?.scrollIntoView({ behavior: "smooth", block: "center" })} className={actionClass + " text-muted-foreground hover:text-primary"}><SlidersHorizontal className="h-5 w-5" /><span>Brand</span></button>
        <Link to="/shop" hash="catalogue" className={actionClass + " text-muted-foreground hover:text-primary"}><ShoppingBag className="h-5 w-5" /><span>All products</span></Link>
        <Link to="/cart" className={actionClass + " text-muted-foreground hover:text-primary"}><span className="relative"><ShoppingCart className="h-5 w-5" />{count > 0 && <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] text-primary-foreground">{count}</span>}</span><span>Cart ({count})</span></Link>
        <a href={waLink("Hello Ngara Tech Hub! I am browsing phone accessories on your website. Please help me with a product.")} target="_blank" rel="noreferrer" className={actionClass + " bg-whatsapp text-whatsapp-foreground"}><WhatsAppIcon /><span>Ask</span></a>
      </nav>
    </div>
  );

  return (
    <div className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 md:hidden" style={{ bottom: "calc(0.65rem + env(safe-area-inset-bottom))" }}>
      <nav aria-label="Quick actions" className="glass-tabbar pointer-events-auto grid w-full max-w-md grid-cols-3 gap-1 rounded-full p-1.5 shadow-xl">
        <Link to="/services" data-active={path.startsWith("/services")} className={actionClass + " " + (path.startsWith("/services") ? activeClass : "text-muted-foreground")}><Printer className="h-5 w-5" /><span>Upload &amp; Print</span></Link>
        <Link to="/account" data-active={path === "/account"} aria-current={path === "/account" ? "page" : undefined} className={actionClass + " " + (path === "/account" ? activeClass : "text-muted-foreground")}><PackageCheck className="h-5 w-5" /><span>Track Order</span></Link>
        <a href={waLink("Hello Ngara Tech Hub! I need help with an order or print job.")} target="_blank" rel="noreferrer" className={actionClass + " bg-whatsapp text-whatsapp-foreground"}><WhatsAppIcon /><span>WhatsApp Desk</span></a>
      </nav>
    </div>
  );
}

export function AnnouncementBar() {
  return (
    <div className="min-h-10 bg-primary text-primary-foreground">
      <div className="container-site flex min-h-10 flex-nowrap items-center justify-center gap-2 overflow-hidden py-2 text-center text-[11px] font-medium sm:text-sm">
        <OpenStatus /><span aria-hidden className="hidden opacity-50 sm:inline">·</span><span className="hidden sm:inline">Ngara, Nairobi</span><span aria-hidden className="opacity-50">·</span>
        <a href={waLink("Hello Ngara Tech Hub!")} target="_blank" rel="noreferrer" className="whitespace-nowrap underline-offset-2 hover:underline"><span className="hidden sm:inline">WhatsApp </span>+254 769 705 399</a>
        <span aria-hidden className="hidden opacity-50 sm:inline">·</span><span className="hidden sm:inline">Printing, photocopying &amp; phone accessories</span>
      </div>
    </div>
  );
}
