import Link from "next/link";

import { CertificateNotFound } from "@/components/verify/CertificateResult";

export default function VerificationNotFound() {
  return (
    <div className="min-h-dvh bg-paper">
      <main tabIndex={-1} className="mx-auto max-w-3xl space-y-5 px-4 py-10 outline-none">
        <div className="space-y-1 text-center">
          <h1 className="font-display text-3xl font-semibold text-ink">Certificate verification</h1>
          <p className="mx-auto max-w-lg text-sm text-ink-2">
            The academy&apos;s record for this certificate could not be opened.
          </p>
        </div>

        <CertificateNotFound />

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
