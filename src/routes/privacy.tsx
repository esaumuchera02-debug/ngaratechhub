import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { BUSINESS } from "@/lib/business";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    ...pageHead(
      "/privacy",
      "Privacy Policy — Ngara Tech Hub, Ngara, Nairobi",
      "How Ngara Tech Hub handles information on this website: what is stored in your browser, how orders reach the shop, and the third-party services the pages use.",
    ),
  }),
  component: Privacy,
});

const SECTIONS = [
  {
    h: "What this site stores in your browser",
    p: [
      "Your shopping cart, your light/dark theme choice and your answer to the cookie notice are kept in your own browser (localStorage). They never leave your device, and clearing your browser data removes them.",
      "If you create an account, your email address and a secure password record are stored so you can sign in and see your saved details.",
    ],
  },
  {
    h: "How your order or enquiry reaches us",
    p: [
      "The enquiry and order buttons on this site open WhatsApp with your message pre-filled. That message goes to us on WhatsApp — it is not written to this website's database.",
      "If you use the bulk printing or bulk photocopying tools, the same applies: the details you type are placed into a WhatsApp message for you to send.",
    ],
  },
  {
    h: "Third-party services used by these pages",
    p: [
      "Google Fonts — page text styles are loaded from Google, which can see your IP address as part of delivering them.",
      "Google Maps — the Contact page shows an embedded Google map, and Google may set its own cookies when that map loads.",
      "WhatsApp — clicking any chat button takes you to WhatsApp, whose own privacy terms then apply.",
    ],
  },
  {
    h: "Advertising and analytics",
    p: [
      "This site includes the Google Ads tag. Until you tap Accept on the cookie notice it sets no advertising cookies and only sends Google anonymous signals; after you accept, it may set advertising cookies to measure our ads. We do not sell visitor information.",
    ],
  },
  {
    h: "Your choices",
    p: [
      "You can decline the cookie notice at any time; the site still works because nothing non-essential is loaded.",
      "You can ask us what we hold about you, or ask us to delete it, by emailing or messaging us below.",
    ],
  },
  {
    h: "Contact",
    p: [
      `Questions about this notice: ${BUSINESS.email} or WhatsApp ${BUSINESS.phoneDisplay}. Ngara Tech Hub, ${BUSINESS.location}.`,
    ],
  },
];

function Privacy() {
  return (
    <section className="container-site pb-16 pt-16 md:pt-24">
      <p className="eyebrow">Legal</p>
      <h1 className="display mt-3 text-4xl md:text-5xl">Privacy Policy</h1>
      <p className="mt-4 max-w-2xl text-sm text-muted-foreground">
        A plain-language description of what this website does with information today.
        Please have it checked by a legal adviser before relying on it formally.
      </p>
      <div className="mt-10 max-w-2xl space-y-8">
        {SECTIONS.map((s) => (
          <div key={s.h}>
            <h2 className="text-lg font-bold">{s.h}</h2>
            {s.p.map((t) => (
              <p key={t.slice(0, 24)} className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t}
              </p>
            ))}
          </div>
        ))}
      </div>
      <p className="mt-10 text-sm">
        <Link to="/cookies" className="font-semibold underline underline-offset-2">
          Read our Cookie Policy
        </Link>{" "}
        ·{" "}
        <Link to="/" className="font-semibold underline underline-offset-2">
          Back to home
        </Link>
      </p>
    </section>
  );
}
