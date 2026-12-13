import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { readConsent, writeConsent } from "@/lib/consent";
import { initGoogleTag } from "@/lib/google-tag";
import { isOrderPage } from "./MobileActionBar";

/**
 * Cookie notice: shows once per visitor, then remembers their answer in
 * their own browser. Nothing is sent to the shop. On phones it is a slim
 * bar that sits above the bottom menu (or the order bar on service pages).
 */
export function CookieConsent() {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => initGoogleTag(), []);

  useEffect(() => {
    if (!readConsent()) setOpen(true);
  }, []);

  if (!open) return null;

  const decide = (choice: "accepted" | "declined") => {
    writeConsent(choice);
    setOpen(false);
  };

  const isAuthPage = path === "/account" || path === "/auth";
  const position = isOrderPage(path) || path.startsWith("/shop/")
    ? "top-3 md:top-auto md:right-24"
    : isAuthPage
      ? "bottom-4 md:left-6 md:right-auto"
      : "bottom-24 md:right-24";

  return (
    <div
      role="region"
      aria-label="Cookie notice"
      className={`fixed inset-x-3 z-50 flex items-center gap-3 rounded-xl border bg-card/95 px-3.5 py-2.5 shadow-lg backdrop-blur md:inset-x-auto md:bottom-6 md:block md:max-w-md md:p-4 ${position}`}
    >
      <p className="min-w-0 flex-1 text-xs leading-snug md:text-sm md:leading-relaxed">
        <span className="md:hidden">We use cookies to keep your cart working. </span>
        <span className="hidden md:inline">
          We use cookies and your browser's own storage to keep your cart, theme and
          preferences working, and to keep the site secure.{" "}
        </span>
        <Link to="/cookies" className="font-semibold underline underline-offset-2 md:hidden">
          Details
        </Link>
        <span className="hidden md:inline">
          <Link to="/privacy" className="font-semibold underline underline-offset-2">
            Privacy Policy
          </Link>{" "}
          ·{" "}
          <Link to="/cookies" className="font-semibold underline underline-offset-2">
            Cookie Policy
          </Link>
        </span>
      </p>
      <div className="flex shrink-0 gap-1.5 md:mt-3 md:gap-2">
        <button
          onClick={() => decide("declined")}
          className="btn-lift rounded-md border px-2.5 py-1.5 text-xs font-semibold md:order-last md:px-4 md:py-2 md:text-sm"
        >
          Decline
        </button>
        <button
          onClick={() => decide("accepted")}
          className="btn-lift rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground md:px-4 md:py-2 md:text-sm"
        >
          Accept
        </button>
      </div>
    </div>
  );
}
