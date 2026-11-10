import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { readConsent, writeConsent } from "@/lib/consent";

/**
 * Cookie notice: shows once per visitor, then remembers their answer in
 * their own browser. Nothing is sent to the shop.
 */
export function CookieConsent() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!readConsent()) setOpen(true);
  }, []);

  if (!open) return null;

  const decide = (choice: "accepted" | "declined") => {
    writeConsent(choice);
    setOpen(false);
  };

  return (
    <div
      role="region"
      aria-label="Cookie notice"
      className="fixed inset-x-4 bottom-28 z-50 rounded-xl border bg-card p-4 shadow-lg md:inset-x-auto md:right-24 md:bottom-6 md:max-w-md"
    >
      <p className="text-sm leading-relaxed">
        We use cookies and your browser's own storage to keep your cart, theme and
        preferences working, and to keep the site secure.{" "}
        <Link to="/privacy" className="font-semibold underline underline-offset-2">
          Privacy Policy
        </Link>{" "}
        ·{" "}
        <Link to="/cookies" className="font-semibold underline underline-offset-2">
          Cookie Policy
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={() => decide("accepted")}
          className="btn-lift flex-1 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground sm:flex-none"
        >
          Accept
        </button>
        <button
          onClick={() => decide("declined")}
          className="btn-lift flex-1 rounded-md border px-4 py-2 text-sm font-semibold sm:flex-none"
        >
          Decline
        </button>
      </div>
    </div>
  );
}
