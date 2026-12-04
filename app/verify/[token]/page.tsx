import type { Metadata } from "next";
import { VerificationResultPage } from "@/components/CertificateResult";
import {
  getPublicCertificate,
  getPublicCertificateById,
} from "@/lib/certificates";
import { readSearchSelectionToken } from "@/lib/certificates/search-selection-token";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Verify certificate",
  description: "Confirm that a Kigali Safety Academy certificate is authentic and still valid.",
  robots: { index: false, follow: false },
};

export default async function VerifyTokenPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ selection?: string | string[] }>;
}) {
  const { token } = await params;
  const fromSearch = token === "result";
  const { selection } = fromSearch ? await searchParams : {};
  const selectedId =
    typeof selection === "string"
      ? readSearchSelectionToken(selection, process.env.SESSION_SECRET ?? "")
      : null;

  const certificate = fromSearch
    ? selectedId
      ? await getPublicCertificateById(selectedId)
      : null
    : await getPublicCertificate(token);

  if (fromSearch && !selectedId) {
    return (
      <main className="verification-result-shell">
        <div className="site-container certificate-verification verification-result-page">
          <header className="verification-heading">
            <h1>Certificate verification</h1>
            <p>The academy&apos;s record for this certificate is below. No sign-in is needed.</p>
          </header>
          <section className="verification-result-card is-revoked">
            <span className="verification-status-icon" aria-hidden="true">×</span>
            <div>
              <h2>Search link expired</h2>
              <p>Search for the holder or certificate number again to open a fresh verification result.</p>
            </div>
          </section>
          <div className="verification-back"><a href="/verify">Search another certificate</a></div>
        </div>
      </main>
    );
  }

  return <VerificationResultPage certificate={certificate} />;
}
