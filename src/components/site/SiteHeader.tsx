import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { CommandDialog, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem, CommandShortcut } from "@/components/ui/command";
import { useEffect, useState, type CSSProperties } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "./Logo";
import { useCart } from "@/lib/cart";
import { waLink } from "@/lib/business";
import { WhatsAppIcon } from "./WhatsAppIcon";
import { ThemeToggle } from "./ThemeToggle";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/services", label: "Printing" },
  { to: "/shop", label: "Shop" },
  { to: "/about", label: "About Us" },
  { to: "/contact", label: "Contact" },
  { to: "/track-order", label: "Track Order" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { count, setOpen: setCartOpen } = useCart();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const quickLinks = [
    { label: "Ready-Made Print Packages", keywords: "bundles startup branding marketing corporate student print", to: "/services/printing/$slug", params: { slug: "ready-made-print-packages" } },
    { label: "All Printing Services", keywords: "printing photocopying scanning services", to: "/services" },
    { label: "Bulk Printing Calculator", keywords: "bulk pages price calculator", to: "/services/printing/$slug", params: { slug: "bulk-printing" } },
    { label: "Shop Phone Accessories", keywords: "shop chargers cases cables earbuds", to: "/shop" },
    { label: "Contact Ngara Tech Hub", keywords: "contact location directions whatsapp", to: "/contact" },
  ] as const;

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) setSignedIn(Boolean(data.session));
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
    });
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 12);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  return (
    <header className={`site-header glass-bar sticky top-0 z-40 border-b transition-[background-color,box-shadow,border-color] duration-300 ${scrolled ? "site-header-scrolled" : ""}`}>
      <div className="container-site flex h-16 items-center justify-between gap-4">
        <div className="holiday-logo-accent"><Logo /><span aria-hidden="true">✦</span></div>
        <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === "/" }}
              className="rounded-sm text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[status=active]:text-foreground">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search services and pages" title="Search (Ctrl+K / ⌘K)" className="inline-flex h-10 w-10 items-center justify-center rounded-md transition-colors hover:bg-secondary active:scale-95"><Search className="h-5 w-5" /></button>
          <ThemeToggle />
          <Link to="/account" aria-label="My Account" title="Sign in to My Account"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-md transition-colors duration-200 hover:bg-secondary active:scale-95">
            <User className="h-5 w-5" />
            {signedIn && <span aria-label="Signed in" className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-background" />}
          </Link>
          <button type="button" onClick={() => setCartOpen(true)} className="relative inline-flex h-10 w-10 items-center justify-center rounded-md transition-colors duration-200 hover:bg-secondary active:scale-95"
            aria-label={`Open cart (${count} items)`} data-tour="cart-trigger">
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && <span key={count} aria-hidden="true" className="cart-count-bump absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[0.65rem] font-bold text-brand-foreground shadow-sm">{count}</span>}
            <span className="sr-only" aria-live="polite" aria-atomic="true">{count === 0 ? "Your cart is empty" : `${count} ${count === 1 ? "item" : "items"} in your cart`}</span>
          </button>
          <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-md transition-colors duration-200 hover:bg-secondary active:scale-95 md:hidden"
            onClick={() => setOpen((o) => !o)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-navigation">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      <div id="mobile-navigation" className={`mobile-nav-panel md:hidden ${open ? "is-open" : ""}`} aria-hidden={!open}>
        <nav className="container-site flex flex-col py-3" aria-label="Mobile navigation">
          {NAV.map((n, index) => (
            <Link key={n.to} to={n.to} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}
              activeOptions={{ exact: n.to === "/" }} style={{ "--nav-index": index } as CSSProperties}
              className="mobile-nav-link py-3 text-base font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-foreground">
              {n.label}
            </Link>
          ))}
          <a href={waLink("Hello Ngara Tech Hub! I have a question about your services.")} target="_blank" rel="noreferrer"
            tabIndex={open ? 0 : -1} className="mobile-nav-link mt-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-whatsapp px-4 py-3 text-sm font-semibold text-whatsapp-foreground transition-opacity hover:opacity-95"
            style={{ "--nav-index": NAV.length } as CSSProperties}>
            <WhatsAppIcon /> Chat with support
          </a>
        </nav>
      </div>
      <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
        <CommandInput placeholder="Search services, packages and pages…" />
        <CommandList>
          <CommandEmpty>No matching pages found.</CommandEmpty>
          <CommandGroup heading="Quick links">
            {quickLinks.map((item) => (
              <CommandItem key={item.label} value={item.label + " " + item.keywords} onSelect={() => { setSearchOpen(false); void navigate("params" in item ? { to: item.to, params: item.params } : { to: item.to }); }}>
                <Search className="h-4 w-4" /> {item.label}
                {item.label === "Ready-Made Print Packages" && <CommandShortcut>New</CommandShortcut>}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </header>
  );
}
