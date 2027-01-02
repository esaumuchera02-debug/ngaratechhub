import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { installGlobalHaptics } from "@/lib/haptics";

import appCss from "../styles.css?url";
import "../ux-polish.css";
import "../accessibility.css";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { CartProvider } from "@/lib/cart";
import { SiteHeader } from "@/components/site/SiteHeader";
import { CartDrawer } from "@/components/site/CartDrawer";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Toaster } from "@/components/ui/sonner";
import { MobileActionBar, AnnouncementBar } from "@/components/site/MobileActionBar";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { CookieConsent } from "@/components/site/CookieConsent";
import { waLink } from "@/lib/business";
import { AiCustomerSupportChat } from "@/components/site/AiCustomerSupportChat";
import { GuidedSiteTour } from "@/components/site/GuidedSiteTour";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">The page you're looking for doesn't exist or has been moved.</p>
        <Link to="/" className="btn-lift mt-6 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          Go home
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">Something went wrong on our end.</p>
        <div className="mt-6 flex justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="btn-lift rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Try again
          </button>
          <a href="/" className="btn-lift rounded-md border px-4 py-2 text-sm font-medium">Go home</a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Printing, Photocopying & Phone Accessories in Ngara, Nairobi | Ngara Tech Hub" },
      { name: "description", content: "Ngara Tech Hub offers printing, bulk photocopying, document services, stickers, bottle labels and phone accessories in Ngara, Nairobi. Send a print enquiry or shop accessories." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "google-site-verification", content: "DpTbojggTNkVqdkMArUyzwq-Y6SIvI5gIEDOLFCAFy4" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", sizes: "512x512", href: "/icon-512.png" },
      { rel: "icon", type: "image/png", sizes: "48x48", href: "/favicon-48x48.png" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=optional" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

const THEME_INIT = `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}if(t==="dark")document.documentElement.classList.add("dark")}catch(e){}})()`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body className="pb-28 md:pb-0">
        {children}
        <Scripts />
      </body>
    </html>
  );
}


function getNairobiDateKey(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
}

function HolidayNotice() {
  const date = getNairobiDateKey();
  const active = date >= "2026-12-20" && date < "2027-01-04";
  const themeEnabled = date >= "2026-12-20" && date <= "2027-01-04";
  useEffect(() => {
    document.documentElement.classList.toggle("holiday-theme", themeEnabled);
    return () => document.documentElement.classList.remove("holiday-theme");
  }, [themeEnabled]);
  if (!active) return null;
  return (
    <div className="holiday-announcement" role="status">
      <span className="holiday-sparkles" aria-hidden="true">✦ 🎄 ✦</span>
      <span><strong>We’re back from the holiday break!</strong>{" "}
      Ngara Tech Hub is now open. Visit us at Highlands Plaza, Ngara, from 9:00 AM to 7:00 PM, or order online anytime.
      Thank you for your patience and continued support.</span>
      <span className="holiday-sparkles" aria-hidden="true">✦</span>
    </div>
  );
}

function RootComponent() {
  useEffect(() => installGlobalHaptics(), []);
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <a href="#main-content" className="skip-link">Skip to main content</a>
        <HolidayNotice />
        <AnnouncementBar />
        <SiteHeader />
        <CartDrawer />
        <main id="main-content" tabIndex={-1}>
          <Outlet />
        </main>
        <SiteFooter />
        <MobileActionBar />
        <a
          href={waLink("Hello Ngara Tech Hub!")}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat on WhatsApp"
          className="wa-pulse fixed bottom-5 right-5 z-40 hidden md:flex h-14 w-14 items-center justify-center rounded-full bg-whatsapp text-whatsapp-foreground shadow-lg transition-transform duration-250 ease-out hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <WhatsAppIcon className="h-7 w-7" />
        </a>
        <Toaster position="top-center" closeButton />
        <CookieConsent />
        <AiCustomerSupportChat />
        <GuidedSiteTour />
      </CartProvider>
    </QueryClientProvider>
  );
}
