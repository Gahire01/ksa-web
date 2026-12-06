import type { Metadata, Viewport } from "next";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import CookieNotice from "@/components/CookieNotice";
import SiteMotion from "@/components/SiteMotion";
import ChromeGate from "@/components/ChromeGate";
import { siteConfig } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: {
    default: "Kigali Safety Academy | Safety and First Aid Training",
    template: "%s | Kigali Safety Academy",
  },
  description:
    "Practical occupational safety, first aid, fire safety, and rigging training for individuals and organisations. Join 500+ learners building safer workplaces with Kigali Safety Academy.",
  applicationName: siteConfig.name,
  keywords: [
    "Kigali safety training",
    "occupational safety and health Rwanda",
    "first aid training Kigali",
    "fire fighting training",
    "rigger safety training",
    "construction safety",
    "workplace safety courses",
  ],
  authors: [{ name: siteConfig.name }],
  creator: siteConfig.name,
  openGraph: {
    type: "website",
    locale: "en_RW",
    url: siteConfig.siteUrl,
    siteName: siteConfig.name,
    title: "Kigali Safety Academy | Safety and First Aid Training",
    description:
      "Practical occupational safety, first aid, fire safety, and rigging training for individuals and organizations.",
    images: [{ url: "/assets/kigali-safety-academy-logo.webp", alt: "Kigali Safety Academy logo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kigali Safety Academy",
    description: "Practical safety training for safer workplaces.",
    images: ["/assets/kigali-safety-academy-logo.webp"],
  },
  icons: {
    icon: "/assets/kigali-safety-academy-logo.webp",
    apple: "/assets/kigali-safety-academy-logo.webp",
  },
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#173d70",
  width: "device-width",
  initialScale: 1,
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  name: siteConfig.name,
  url: siteConfig.siteUrl,
  email: siteConfig.email,
  telephone: siteConfig.phoneNumbers.map((phone) => phone.number),
  description: siteConfig.description,
  address: {
    "@type": "PostalAddress",
    streetAddress: "1 KN 78 Street, Norrsken House",
    addressLocality: "Kigali",
    addressRegion: "Kigali",
    addressCountry: "RW",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body id="top">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }} />
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <ChromeGate>
          <SiteHeader />
        </ChromeGate>
        <div id="main-content" tabIndex={-1}>{children}</div>
        <ChromeGate>
          <SiteFooter />
          <CookieNotice />
          <SiteMotion />
        </ChromeGate>
      </body>
    </html>
  );
}
