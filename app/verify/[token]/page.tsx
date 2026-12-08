import type { Metadata } from "next";
import Link from "next/link";

import { CertificateNotFound, CertificateResult } from "@/components/verify/CertificateResult";
import {
  CertificateServiceError,
  getPublicCertificate,
  getPublicCertificateById,
  isCertificateDatabaseConfigured,
} from "@/lib/certificates/db";
import { selectionSecret } from "@/lib/certificates/env";
import { readSearchSelectionToken } from "@/lib/certificates/selection";
import { looksLikeVerificationToken } from "@/lib/certificates/token";
import type { PublicCertificate } from "@/lib/certificates/types";
import {
  getUpstreamCertificateBySelection,
  getUpstreamCertificateByToken,
  UpstreamVerificationError,
} from "@/lib/certificates/upstream";

/**
 * /verify/[token] — the link that goes on the certificate and in the email.
 *
 * A server component, not a client fetch: the result is in the initial HTML, so it
 * works with JavaScript disabled and the token never has to be replayed to an API.
 *
 * `force-dynamic` because the token is in the URL and the answer can change — a
 * certificate must not be cached as valid and then show a later revocation to an
 * employer who reloads from cache.
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Verify certificate",
  description: "Confirm that a Kigali Safety Academy certificate is authentic and still valid.",
  robots: { index: false, follow: false },
};

type RouteSearchParams = { selection?: string | string[] };

export default async function VerifyTokenPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<RouteSearchParams>;
}) {
  const { token } = await params;
  const fromSearch = token === "result";
  const { selection } = fromSearch ? await searchParams : {};

  let certificate: PublicCertificate | null = null;
  let serviceError: string | null = null;
  let expiredSelection = false;

  const databaseConfigured = isCertificateDatabaseConfigured();

  if (fromSearch) {
    if (typeof selection !== "string" || selection.length < 40 || selection.length > 512) {
      expiredSelection = true;
    } else if (databaseConfigured) {
      const secret = selectionSecret();
      const selectedId = secret ? readSearchSelectionToken(selection, secret) : null;
      if (!selectedId) {
        expiredSelection = true;
      } else {
        try {
          certificate = await getPublicCertificateById(selectedId);
        } catch (error) {
          serviceError = serviceErrorMessage(error);
        }
      }
    } else {
      try {
        const result = await getUpstreamCertificateBySelection(selection);
        if (result.kind === "expired") expiredSelection = true;
        else if (result.kind === "certificate") certificate = result.certificate;
      } catch (error) {
        serviceError = serviceErrorMessage(error);
      }
    }
  } else if (databaseConfigured) {
    try {
      certificate = await getPublicCertificate(token);
    } catch (error) {
      serviceError = serviceErrorMessage(error);
    }
  } else if (looksLikeVerificationToken(token)) {
    try {
      certificate = await getUpstreamCertificateByToken(token);
    } catch (error) {
      serviceError = serviceErrorMessage(error);
    }
  }

  return (
    <div className="min-h-dvh bg-paper">
      <main tabIndex={-1} className="mx-auto max-w-3xl space-y-5 px-4 py-10 outline-none">
        <div className="space-y-1 text-center">
          <h1 className="font-display text-3xl font-semibold text-ink">
            Certificate verification
          </h1>
          <p className="mx-auto max-w-lg text-sm text-ink-2">
            The academy&apos;s record for this certificate is below. No sign-in is needed.
          </p>
        </div>

        {certificate ? <CertificateResult cert={certificate} /> : null}

        {expiredSelection ? (
          <CertificateNotFound
            title="Search link expired"
            message="Search for the holder or certificate number again to open a fresh verification result."
          />
        ) : null}

        {serviceError ? (
          <CertificateNotFound title="Verification temporarily unavailable" message={serviceError} />
        ) : null}

        {!certificate && !expiredSelection && !serviceError ? <CertificateNotFound /> : null}

        <div className="flex justify-center">
          <Link
            href="/verify"
            className="rounded-lg border border-line bg-card px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-paper focus-visible:outline-2 focus-visible:outline-green"
          >
            Search another certificate
          </Link>
        </div>
      </main>
    </div>
  );
}

function serviceErrorMessage(error: unknown): string {
  if (error instanceof UpstreamVerificationError) {
    return "Certificate verification is temporarily unavailable. Please try again in a moment or contact the academy.";
  }
  if (error instanceof CertificateServiceError) {
    return error.configured
      ? "The academy certificate database is temporarily unavailable. Please try again in a moment or contact the academy."
      : "Certificate verification has not been connected to the academy database yet. Please contact the academy on +250 794 420 003.";
  }
  console.error("[verify] result lookup failed", error);
  return "The academy certificate database is temporarily unavailable. Please try again in a moment or contact the academy.";
}
