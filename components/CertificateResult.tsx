import Link from "next/link";
import type { PublicCertificate } from "@/lib/certificates";

export default function CertificateResult({ certificate }: { certificate: PublicCertificate | null }) {
  if (!certificate) {
    return (
      <section className="verification-result-card is-revoked">
        <span className="verification-status-icon" aria-hidden="true">×</span>
        <div>
          <h2>Invalid certificate</h2>
          <p>The academy has no record for this verification link. Check for typing mistakes or contact the academy if you believe the certificate is genuine.</p>
        </div>
      </section>
    );
  }

  const revoked = certificate.status === "REVOKED";
  const issuedDate = new Intl.DateTimeFormat("en-RW", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(certificate.issuedAt));

  return (
    <section className={`verification-result-card ${revoked ? "is-revoked" : "is-valid"}`}>
      <div className="verification-result-status">
        <span className="verification-status-icon" aria-hidden="true">{revoked ? "×" : "✓"}</span>
        <div>
          <h2>{revoked ? "Revoked certificate" : "Certificate verified"}</h2>
          <p>{revoked
            ? "This certificate was revoked by the academy. Treat it as invalid and contact us for details."
            : "This certificate matches an official Kigali Safety Academy record."}</p>
        </div>
      </div>

      <div className="verification-holder">
        <span className="verification-holder-avatar" aria-hidden="true">
          {certificate.traineeName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
        </span>
        <div>
          <strong>{certificate.traineeName}</strong>
          <span>Certificate no. {certificate.studentNumber}</span>
        </div>
        <span className={`verification-badge ${revoked ? "is-revoked" : ""}`}>
          {revoked ? "Revoked" : "Authentic"}
        </span>
      </div>

      {!revoked && certificate.trainingCompletion === "UNCONFIRMED" ? (
        <p className="verification-unconfirmed">Training completion is pending confirmation by the academy.</p>
      ) : null}

      <dl className="verification-details">
        <Detail label="Course" value={certificate.courseName} sub={certificate.courseCode} />
        <Detail label="Issue date" value={issuedDate} />
        <Detail label="Duration" value={certificate.duration} />
        {certificate.topics.length > 0 ? (
          <div className="verification-detail">
            <dt>Course topics</dt>
            <dd className="verification-topics">
              {certificate.topics.map((topic) => <span key={topic}>{topic}</span>)}
            </dd>
          </div>
        ) : null}
        <Detail label="Trainer" value={certificate.trainerName} sub={`${certificate.trainerTitle}, Kigali Safety Academy`} />
        <Detail label="Signed by" value={certificate.signerName} sub={`${certificate.signerTitle}, Kigali Safety Academy`} />
      </dl>

      {revoked && certificate.revokedReason ? (
        <div className="verification-revocation">
          <strong>Revocation reason</strong>
          <p>{certificate.revokedReason}</p>
          {certificate.revokedAt ? (
            <small>Revoked {new Intl.DateTimeFormat("en-RW", {
              day: "numeric",
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            }).format(new Date(certificate.revokedAt))}</small>
          ) : null}
        </div>
      ) : null}

      <details className="verification-technical">
        <summary>Technical verification details</summary>
        <p>SHA-256 {certificate.contentHash}</p>
      </details>

      <div className="verification-contact">
        <p>Need further verification? Contact Kigali Safety Academy.</p>
        <a href="tel:+250794420003">+250 794 420 003</a>
      </div>
    </section>
  );
}

function Detail({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="verification-detail">
      <dt>{label}</dt>
      <dd>{value}</dd>
      {sub ? <dd className="verification-detail-sub">{sub}</dd> : null}
    </div>
  );
}

export function VerificationResultPage({ certificate }: { certificate: PublicCertificate | null }) {
  return (
    <main className="verification-result-shell">
      <div className="site-container certificate-verification verification-result-page">
        <header className="verification-heading">
          <h1>Certificate verification</h1>
          <p>The academy&apos;s record for this certificate is below. No sign-in is needed.</p>
        </header>
        <CertificateResult certificate={certificate} />
        <div className="verification-back">
          <Link href="/verify">Search another certificate</Link>
        </div>
      </div>
    </main>
  );
}
