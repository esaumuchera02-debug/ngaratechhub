import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { CONSENT_KEY, OPEN_COOKIE_SETTINGS_EVENT } from "@/lib/consent";

export const Route = createFileRoute("/cookies")({
  head: () => ({
    ...pageHead(
      "/cookies",
      "Cookie Policy — Ngara Tech Hub, Ngara, Nairobi",
      "Learn about essential browser storage and optional Google Ads marketing technologies used by Ngara Tech Hub.",
    ),
  }),
  component: Cookies,
});

const storage = [
  { name: "Shopping cart", purpose: "Remembers products and printing services you add so the cart works as you navigate the website.", type: "Essential browser storage" },
  { name: "Theme preference", purpose: "Remembers your light or dark display preference.", type: "Preference storage" },
  { name: "Recent order history", purpose: "Keeps a small order-again list in the browser on the device where you placed the order.", type: "Local browser storage" },
  { name: "Cookie preferences", purpose: `Stores your essential and marketing choices under ${CONSENT_KEY}, including the policy version and time saved.`, type: "Preference storage" },
];

function Cookies() {
  return (
    <section className="container-site pb-16 pt-16 md:pt-24">
      <p className="eyebrow">Legal</p>
      <h1 className="display mt-3 text-4xl md:text-5xl">Cookie Policy</h1>
      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground">
        This policy explains the browser storage and optional marketing technology used on this website. Essential storage is needed for core features such as the cart and security. Optional advertising technology is not loaded until you enable marketing preferences.
      </p>

      <h2 className="mt-10 text-lg font-bold">Essential and preference storage</h2>
      <ul className="mt-4 max-w-3xl space-y-3">
        {storage.map((item) => (
          <li key={item.name} className="rounded-lg border bg-card p-4">
            <p className="text-sm font-bold">{item.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{item.purpose}</p>
            <p className="mt-1 text-xs text-muted-foreground">{item.type}</p>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-lg font-bold">Optional marketing technology</h2>
      <div className="mt-3 max-w-3xl space-y-2 text-sm leading-relaxed text-muted-foreground">
        <p><strong className="text-foreground">Google Ads:</strong> the website can load Google's advertising tag after you enable the Marketing category. The tag is used for advertising measurement and may use advertising storage subject to your selection and Google's own terms.</p>
        <p>No separate analytics SDK or analytics tag was found in the current source inventory. Google Ads advertising storage is controlled by the Marketing preference and remains denied unless you opt in.</p>
      </div>

      <h2 className="mt-10 text-lg font-bold">Third-party services and external content</h2>
      <div className="mt-3 max-w-3xl space-y-2 text-sm leading-relaxed text-muted-foreground">
        <p>Google Fonts is requested to display the site's typography. The Contact page loads Google Maps only after you select “Load Google Map”. WhatsApp opens only when you choose a WhatsApp link. These external providers may receive technical information such as your IP address when your browser connects to them and may apply their own privacy and cookie terms.</p>
        <p>Google Fonts is currently requested by the page to display typography; the map is click-to-load. We are reviewing whether the font can be self-hosted. This list describes integrations identified in the current website code and may change as providers change.</p>
      </div>

      <h2 className="mt-10 text-lg font-bold">Change or withdraw your choice</h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
        You can change your optional categories at any time. Withdrawing consent stops optional tags from receiving new consent, although it may not immediately remove cookies already placed by a third party. You can also clear this website's stored data through your browser settings.
      </p>
      <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT))} className="mt-4 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Manage cookie settings</button>

      <p className="mt-10 text-sm"><Link to="/privacy" className="font-semibold underline">Privacy Policy</Link> · <Link to="/" className="font-semibold underline">Back to home</Link></p>
    </section>
  );
}
