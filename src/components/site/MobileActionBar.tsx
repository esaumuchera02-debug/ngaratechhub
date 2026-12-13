import { OpenStatus } from "./OpenStatus";
import { Home, Printer, ShoppingBag, ShoppingCart } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { waLink } from "@/lib/business";
import { WhatsAppIcon } from "./WhatsAppIcon";
import { useCart } from "@/lib/cart";

export const isOrderPage = (path: string) => path.startsWith("/services/printing/");

const isPrintingRoute = (path: string) =>
  path === "/services" ||
  path === "/services/" ||
  path.startsWith("/services/") ||
  path === "/construction-printing-nairobi";

const isCheckoutRoute = (path: string) => path.startsWith("/checkout");

const actionClass = "flex min-w-0 flex-col items-center justify-center gap-1 rounded-full py-2 text-[10px] font-bold transition-all duration-200 active:scale-[0.96] sm:text-[11px]";
const activeClass = "bg-primary/10 text-primary";

/** Persistent primary destinations for every customer-facing mobile route. */
export function MobileActionBar() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { count, total } = useCart();

  if (path.startsWith("/admin") || path === "/auth" || path === "/cart" || path.startsWith("/shop/") || isOrderPage(path) || isCheckoutRoute(path)) return null;

  const homeActive = path === "/";
  const printingActive = isPrintingRoute(path);
  const shopActive = path === "/shop" || path.startsWith("/shop/");
  const cartActive = path === "/cart";

  return (
    <>
      <div
        className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4 md:hidden"
        style={{ bottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
      >
        <nav
          aria-label="Main navigation"
          className="glass-tabbar pointer-events-auto grid w-full max-w-md grid-cols-4 gap-1 rounded-full border border-border/60 bg-background/85 p-1.5 shadow-lg backdrop-blur-md"
        >
          <Link
            to="/"
            aria-current={homeActive ? "page" : undefined}
            data-active={homeActive}
            className={actionClass + " " + (homeActive ? activeClass : "text-muted-foreground hover:text-primary")}
          >
            <Home className="h-5 w-5" />
            <span>Home</span>
          </Link>
          <Link
            to="/services"
            aria-current={printingActive ? "page" : undefined}
            data-active={printingActive}
            className={actionClass + " " + (printingActive ? activeClass : "text-muted-foreground hover:text-primary")}
          >
            <Printer className="h-5 w-5" />
            <span>Printing</span>
          </Link>
          <Link
            to="/shop"
            aria-current={shopActive ? "page" : undefined}
            data-active={shopActive}
            className={actionClass + " " + (shopActive ? activeClass : "text-muted-foreground hover:text-primary")}
          >
            <ShoppingBag className="h-5 w-5" />
            <span>Shop</span>
          </Link>
          <Link
            to="/cart"
            aria-current={cartActive ? "page" : undefined}
            data-active={cartActive}
            aria-label={count > 0 ? `Cart: ${count} items, ${total} Kenyan shillings` : "Cart"}
            className={actionClass + " " + (cartActive || count > 0 ? activeClass : "text-muted-foreground hover:text-primary")}
          >
            <span className="relative">
              <ShoppingCart className="h-5 w-5" />
              {count > 0 && (
                <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] font-extrabold text-primary-foreground">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </span>
            <span>Cart</span>
          </Link>
        </nav>
      </div>

      <a
        href={waLink("Hello Ngara Tech Hub! I need help with an order, printing or phone accessories.")}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat with Ngara Tech Hub on WhatsApp"
        className={`fixed ${path.startsWith("/shop/") ? "bottom-[calc(10.5rem+env(safe-area-inset-bottom))]" : "bottom-[calc(5.25rem+env(safe-area-inset-bottom))]"} right-4 z-40 grid h-11 w-11 place-items-center rounded-full bg-whatsapp text-whatsapp-foreground shadow-lg transition-transform hover:scale-105 active:scale-95 md:hidden`}
      >
        <WhatsAppIcon />
      </a>
    </>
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
