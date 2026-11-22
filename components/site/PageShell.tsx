import { Header } from "./Header";
import { Footer } from "./Footer";
import { WhatsAppButton } from "./WhatsAppButton";
import {
  enquiryHref,
  portalHref,
  siteFooterNav,
  siteNav,
} from "@/lib/site";

/** Shared chrome for every public page: same header, footer and page width. */
export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-cream">
      <Header
        items={siteNav}
        homeHref="/"
        ctaLabel="Enquire Now"
        ctaHref={enquiryHref}
        ctaSize="md"
        showPortal
        portalHref={portalHref}
      />

      <main>{children}</main>

      <Footer
        nav={siteFooterNav}
        newsletter={false}
        legalLinks={false}
        showContact
      />

      {/* Public-site only — the portals never render PageShell. */}
      <WhatsAppButton />
    </div>
  );
}
