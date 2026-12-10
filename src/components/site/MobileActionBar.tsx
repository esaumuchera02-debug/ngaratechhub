import { OpenStatus } from "./OpenStatus";
import { Home, Printer, ShoppingBag, ShoppingCart } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { BUSINESS, waLink } from "@/lib/business";
import { WhatsAppIcon } from "./WhatsAppIcon";
import { useCart } from "@/lib/cart";

const TABS = [
  { to: "/", label: "Home", Icon: Home },
  { to: "/services", label: "Printing", Icon: Printer },
  { to: "/shop", label: "Shop", Icon: ShoppingBag },
] as const;

/** Pages with a sticky order bar (shareable service order pages). */
export const isOrderPage = (path: string) => path.startsWith("/services/printing/");

export function MobileActionBar() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { count } = useCart();
  // Keep account controls and sticky order bars clear of the floating navigation.
  if (path.startsWith("/admin") || path === "/account" || path === "/auth" || isOrderPage(path) || /^\/shop\/[^/]+/.test(path)) return null;
  const tab = "glass-tab flex flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[11px] font-semibold text-muted-foreground";
  return (
    <div className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4 md:hidden" style={{ bottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}>
      <nav aria-label="Quick navigation" className="glass-tabbar pointer-events-auto grid w-full max-w-md grid-cols-5 gap-1 rounded-full p-1.5">
        {TABS.map(({ to, label, Icon }) => {
          const active = to === "/" ? path === "/" : path.startsWith(to);
          return (
            <Link key={to} to={to} data-active={active} aria-current={active ? "page" : undefined} className={tab}>
              <Icon className="h-5 w-5" /> {label}
            </Link>
          );
        })}
        <Link to="/cart" data-active={path === "/cart"} aria-label={`Cart, ${count} items`} aria-current={path === "/cart" ? "page" : undefined} className={tab}>
          <span className="relative"><ShoppingCart className="h-5 w-5" />{count > 0 && <span className="absolute -right-2 -top-1 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] leading-4 text-primary-foreground">{count > 99 ? "99+" : count}</span>}</span> Cart
        </Link>
        <a href={waLink("Hello Ngara Tech Hub!")} target="_blank" rel="noreferrer" className="glass-tab flex flex-col items-center justify-center gap-0.5 rounded-full bg-whatsapp py-2 text-[11px] font-semibold text-whatsapp-foreground">
          <WhatsAppIcon /> WhatsApp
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
        <a href={waLink("Hello Ngara Tech Hub!")} target="_blank" rel="noreferrer" className="whitespace-nowrap underline-offset-2 hover:underline"><span className="hidden sm:inline">WhatsApp </span>{BUSINESS.phoneDisplay}</a>
        <span aria-hidden className="hidden opacity-50 sm:inline">·</span>
        <span className="hidden sm:inline">Printing, photocopying &amp; phone accessories</span>
      </div>
    </div>
  );
}
