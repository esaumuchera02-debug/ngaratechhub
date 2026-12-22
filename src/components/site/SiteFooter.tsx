import { Link } from "@tanstack/react-router";
import { BUSINESS, waLink } from "@/lib/business";
import { OPEN_COOKIE_SETTINGS_EVENT } from "@/lib/consent";
import { TrustBadges } from "./TrustBadges";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t bg-surface">
      <div className="container-site grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-muted-foreground">
            Phone accessories and professional printing in {BUSINESS.location}.
          </p>
          <div className="mt-5"><TrustBadges compact /></div>
        </div>
        <div>
          <h2 className="text-sm font-bold">Explore</h2>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li><Link to="/" className="hover:text-foreground">Home</Link></li>
            <li><Link to="/services" className="hover:text-foreground">Printing</Link></li>
            <li><Link to="/services/bulk-printing-ngara" className="hover:text-foreground">Bulk Printing in Ngara</Link></li>
            <li><Link to="/services/photocopying-ngara" className="hover:text-foreground">Photocopying in Ngara</Link></li>
            <li><Link to="/shop" className="hover:text-foreground">Shop</Link></li>
            <li><Link to="/about" className="hover:text-foreground">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-foreground">Contact</Link></li>
            <li><Link to="/wrapped" className="hover:text-foreground">2026 Wrapped</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-bold">Get in touch</h2>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li><a href={waLink()} target="_blank" rel="noreferrer" className="hover:text-foreground">WhatsApp {BUSINESS.phoneDisplay}</a></li>
            <li><a href={`mailto:${BUSINESS.email}`} className="hover:text-foreground">{BUSINESS.email}</a></li>
            <li>{BUSINESS.location}</li>
          </ul>
        </div>
      </div>
      <div className="border-t">
        <div className="container-site flex flex-col justify-between gap-2 py-6 text-xs text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} Ngara Tech Hub. All rights reserved.</span>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link>
            <Link to="/cookies" className="hover:text-foreground">Cookie Policy</Link>
            <Link to="/terms" className="hover:text-foreground">Terms of Service</Link>
            <Link to="/refunds" className="hover:text-foreground">Returns &amp; Refunds</Link>
            <a href="mailto:ngaratechhub18@gmail.com?subject=Privacy%20request" className="hover:text-foreground">Privacy Requests</a>
            <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT))} className="text-left hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Cookie Settings</button>
          </div>
        </div>
      </div>
    </footer>
  );
}
