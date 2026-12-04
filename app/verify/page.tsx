import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import CertificateVerificationPortal from "@/components/CertificateVerificationPortal";
import { verificationPageSchema } from "@/lib/certificates/verification-content";
import { siteConfig } from "@/lib/site";

const verificationTitle = "KSA Certificate Verification | Kigali Safety Academy Rwanda";
const verificationDescription =
  "Verify Kigali Safety Academy certificates online in Rwanda. Search by certificate number or holder name, scan a QR code, and check the current certificate status.";

export const metadata: Metadata = {
  title: verificationTitle,
  description: verificationDescription,
  alternates: { canonical: "/verify" },
  openGraph: {
    title: verificationTitle,
    description: verificationDescription,
    url: "/verify",
  },
};

export default function VerifyPage() {
  const schema = verificationPageSchema(siteConfig.siteUrl);
  return (
    <main>
      <Breadcrumbs items={[{ label: "Verify a certificate" }]} />
      <section className="verification-page-section">
        <div className="site-container">
          <CertificateVerificationPortal />
        </div>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
    </main>
  );
}
