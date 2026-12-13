import type { Viewport } from "next";
import { Faq } from "@/components/landing/faq";
import { FinalCta } from "@/components/landing/final-cta";
import { Hero, LiveStage } from "@/components/landing/hero";
import { PillNav } from "@/components/landing/pill-nav";
import { PlatformTour } from "@/components/landing/platform-tour";
import { RevealObserver } from "@/components/landing/reveal-observer";
import { Billing, HowItWorks, NumbersBand, ServiceStyle, Team } from "@/components/landing/sections";
import { SiteFooter } from "@/components/landing/site-footer";
import { brandFonts } from "@/lib/fonts";
import "@/components/landing/landing.css";

// Product description for search engines. No ratings or reviews are claimed.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Smart Menu",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description:
    "QR table ordering, station-wise kitchen tickets, waiter call escalation, GST invoices, UPI payments and loyalty for restaurants and cafés.",
};

export const viewport: Viewport = {
  themeColor: "#FAF8F4",
};

// Landing page v2 (smart-menu-design/source/landing-v2.dc.html).
export default function LandingPage() {
  return (
    <div className={`sm-landing ${brandFonts}`}>
      <PillNav />
      <main id="main">
        <Hero />
        <LiveStage />
        <PlatformTour />
        <NumbersBand />
        <HowItWorks />
        <ServiceStyle />
        <Billing />
        <Team />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
      <RevealObserver />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </div>
  );
}
