import type { Metadata } from "next";
import localFont from "next/font/local";
import {
  VERIFICATION_DESCRIPTION,
  VERIFICATION_ORIGIN,
  VERIFICATION_TITLE,
} from "@/lib/certificates/seo";
import "./verify-portal.css";

const inter = localFont({
  src: "../fonts/Inter-Latin.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = localFont({
  src: "../fonts/SpaceGrotesk-Latin.woff2",
  weight: "400 700",
  variable: "--font-space-grotesk",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: "../fonts/JetBrainsMono-Latin.woff2",
  weight: "400 500",
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: { absolute: VERIFICATION_TITLE },
  description: VERIFICATION_DESCRIPTION,
  alternates: { canonical: `${VERIFICATION_ORIGIN}/verify` },
  openGraph: {
    type: "website",
    locale: "en_RW",
    siteName: "Kigali Safety Academy",
    title: VERIFICATION_TITLE,
    description: VERIFICATION_DESCRIPTION,
    url: `${VERIFICATION_ORIGIN}/verify`,
    images: [
      {
        url: `${VERIFICATION_ORIGIN}/assets/kigali-safety-academy-logo.webp`,
        alt: "Kigali Safety Academy certificate verification",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: VERIFICATION_TITLE,
    description: VERIFICATION_DESCRIPTION,
    images: [`${VERIFICATION_ORIGIN}/assets/kigali-safety-academy-logo.webp`],
  },
  icons: {
    icon: [{ url: "/assets/ksa-favicon-32.png", type: "image/png", sizes: "32x32" }],
    apple: [{ url: "/assets/ksa-apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  robots: { index: true, follow: true },
};

export default function VerifyLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`verify-portal ${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}>
      {children}
    </div>
  );
}
