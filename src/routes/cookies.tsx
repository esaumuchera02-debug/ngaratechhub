import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { CONSENT_KEY } from "@/lib/consent";

export const Route = createFileRoute("/cookies")({
  head: () => ({
    ...pageHead(
      "/cookies",
      "Cookie Policy — Ngara Tech Hub, Ngara, Nairobi",
      "The cookies and browser storage used by Ngara Tech Hub: your cart, theme and cookie choice, plus Google Fonts, Google Maps and WhatsApp.",
    ),
  }),
  component: Cookies,
});

const OWN = [
  {
    name: "Cart",
    what: "The items you add to your shopping cart, so they are still there when you come back.",
    where: "Your browser (localStorage)",
  },
  {
    name: "Past orders",
    what: "Your last 5 orders sent on WhatsApp, so you can order them again from the cart. Not saved if you decline cookies.",
    where: "Your browser (localStorage)",
  },
  {
    name: "Theme",
    what: "Whether you chose light or dark mode.",
    where: "Your browser (localStorage)",
  },
  {
    name: "Cookie notice answer",
    what: `Whether you accepted or declined (${CONSENT_KEY}), so the notice is not shown again.`,
    where: "Your browser (localStorage)",
  },
];

const THIRD = [
  {
    name: "Google Fonts",
    what: "Loads the page's text styles. Google sees your IP address while delivering them.",
    where: "fonts.googleapis.com / fonts.gstatic.com",
  },
  {
    name: "Google Maps",
    what: "Shows the shop location on the Contact page. Google may set its own cookies when the map loads.",
    where: "google.com/maps (embedded on /contact)",
  },
  {
    name: "WhatsApp",
    what: "Opens a chat with the shop when you press a WhatsApp button. Nothing is sent until you press send.",
    where: "wa.me",
  },
];

function Cookies() {
  return (
    <section className="container-site pb-16 pt-16 md:pt-24">
      <p className="eyebrow">Legal</p>
      <h1 className="display mt-3 text-4xl md:text-5xl">Cookie Policy</h1>
      <p className="mt-4 max-w-2xl text-sm text-muted-foreground">
        Advertising cookies from Google Ads are set only after you tap Accept on the cookie notice.
        Everything else the site remembers is listed below, and you can clear it in your browser at any time.
      </p>

      <h2 className="mt-10 text-lg font-bold">What this site keeps in your browser</h2>
      <ul className="mt-4 max-w-2xl space-y-4">
        {OWN.map((c) => (
          <li key={c.name} className="rounded-lg border bg-card p-4">
            <p className="text-sm font-bold">{c.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{c.what}</p>
            <p className="mt-1 text-xs text-muted-foreground">{c.where}</p>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-lg font-bold">Services used by these pages</h2>
      <ul className="mt-4 max-w-2xl space-y-4">
        {THIRD.map((c) => (
          <li key={c.name} className="rounded-lg border bg-card p-4">
            <p className="text-sm font-bold">{c.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{c.what}</p>
            <p className="mt-1 text-xs text-muted-foreground">{c.where}</p>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-lg font-bold">Changing your choice</h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Declining the notice is fine — nothing non-essential is loaded, so the site keeps working.
        To start over, clear this site's stored data in your browser settings and the notice will
        appear again on your next visit.
      </p>

      <p className="mt-10 text-sm">
        <Link to="/privacy" className="font-semibold underline underline-offset-2">
          Read our Privacy Policy
        </Link>{" "}
        ·{" "}
        <Link to="/" className="font-semibold underline underline-offset-2">
          Back to home
        </Link>
      </p>
    </section>
  );
}
