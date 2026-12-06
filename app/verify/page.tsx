"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRightIcon, FileTextIcon, SearchIcon } from "lucide-react";

import { PortalFooter } from "@/components/verify/PortalFooter";
import { PortalLogo } from "@/components/verify/PortalLogo";
import { PortalThemeToggle } from "@/components/verify/PortalThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { parseScanReference } from "@/lib/certificates/scan-reference";
import { VERIFICATION_FAQS as FAQS, verificationPageSchema } from "@/lib/certificates/seo";
import { extractToken } from "@/lib/certificates/token";
import type { PublicCertificateSearchHit, ScanReference } from "@/lib/certificates/types";

const CertificateScanner = dynamic(
  () => import("@/components/verify/CertificateScanner").then((m) => m.CertificateScanner),
  { ssr: false },
);

type SearchResponse =
  | { ok: true; data: { items: PublicCertificateSearchHit[] } }
  | { ok: false; error: string };

function searchResultPath(selectionToken: string) {
  return `/verify/result?${new URLSearchParams({ selection: selectionToken })}`;
}

export default function VerifyCertificatePage() {
  const [draft, setDraft] = React.useState("");
  const [certificateError, setCertificateError] = React.useState("");
  const [nameQuery, setNameQuery] = React.useState("");
  const [nameResults, setNameResults] = React.useState<PublicCertificateSearchHit[]>([]);
  const [nameResultFor, setNameResultFor] = React.useState("");
  const [nameError, setNameError] = React.useState("");
  const [nameLoading, setNameLoading] = React.useState(false);
  const [numberLoading, setNumberLoading] = React.useState(false);

  React.useEffect(() => {
    const query = nameQuery.trim();
    setNameResults([]);
    setNameResultFor("");
    setNameError("");
    setNameLoading(false);

    if (query.length < 3) return;

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setNameLoading(true);
      setNameError("");
      setNameResultFor(query);

      try {
        const response = await fetch("/api/verify/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "name", query }),
          signal: controller.signal,
        });
        const payload = (await response.json()) as SearchResponse;
        if (!response.ok || !payload.ok) {
          throw new Error(
            payload.ok ? "Certificate search is temporarily unavailable." : payload.error,
          );
        }
        setNameResults(payload.data.items);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setNameResults([]);
        setNameError(
          error instanceof Error
            ? error.message
            : "Certificate search is temporarily unavailable.",
        );
      } finally {
        if (!controller.signal.aborted) setNameLoading(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [nameQuery]);

  async function searchByNumber(query: string) {
    setNumberLoading(true);
    setCertificateError("");

    try {
      const response = await fetch("/api/verify/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "number", query }),
      });
      const payload = (await response.json()) as SearchResponse;
      if (!response.ok || !payload.ok) {
        throw new Error(
          payload.ok ? "Certificate search is temporarily unavailable." : payload.error,
        );
      }
      const [match] = payload.data.items;
      if (match) {
        window.location.assign(searchResultPath(match.selectionToken));
      } else {
        setCertificateError(
          "No certificate matches that number. Check the number or try its verification link.",
        );
      }
    } catch (error) {
      setCertificateError(
        error instanceof Error
          ? error.message
          : "Certificate search is temporarily unavailable.",
      );
    } finally {
      setNumberLoading(false);
    }
  }

  function submitCertificateSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCertificateError("");

    const value = draft.trim();
    const number = value.replace(/^#\s*/, "");
    if (/^\d{1,10}$/.test(number)) {
      void searchByNumber(number);
      return;
    }

    const token = extractToken(value);
    if (/^[A-Za-z0-9_-]{43}$/.test(token)) {
      window.location.assign(`/verify/${token}`);
      return;
    }

    setCertificateError(
      "Enter a certificate number, verification token, or full verification link.",
    );
  }

  function scanned(reference: ScanReference) {
    if (reference.type === "number") {
      setDraft(reference.value);
      void searchByNumber(reference.value);
    } else {
      window.location.assign(`/verify/${reference.value}`);
    }
  }

  return (
    <div className="min-h-dvh bg-paper">
      <React.Suspense fallback={null}>
        <VerificationTokenRedirect onToken={setDraft} />
      </React.Suspense>
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-4">
          <PortalLogo href="/verify" />
          <PortalThemeToggle />
        </div>
      </header>

      <main tabIndex={-1} className="mx-auto max-w-3xl space-y-6 px-4 py-8 outline-none sm:py-10">
        <div className="space-y-1 text-center">
          <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">
            Kigali Safety Academy certificate verification
          </h1>
          <p className="mx-auto max-w-lg text-sm text-ink-2">
            Search by certificate number or holder name, paste a verification link, or scan a QR
            code to open the academy&apos;s official record.
          </p>
        </div>

        <CertificateScanner onScan={scanned} />

        <Card>
          <CardHeader className="gap-1 pb-3">
            <CardTitle className="text-base">Verify by certificate number or link</CardTitle>
            <CardDescription>
              Enter the number printed above &ldquo;Trainee No.&rdquo; on the certificate, or paste
              the verification link from the certificate or email.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <form className="flex flex-col gap-2 sm:flex-row" onSubmit={submitCertificateSearch}>
              <div className="relative flex-1">
                <SearchIcon
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3"
                  aria-hidden
                />
                <Input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Certificate number or verification link"
                  className="pl-9"
                  aria-label="Certificate number or verification link"
                />
              </div>
              <Button type="submit" className="gap-1.5" disabled={numberLoading}>
                <SearchIcon className="size-4" />
                {numberLoading ? "Searching…" : "Verify"}
              </Button>
            </form>
            {certificateError ? (
              <p className="mt-2 text-sm text-red" role="alert">
                {certificateError}
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="gap-1 pb-3">
            <CardTitle className="text-base">Search by certificate holder name</CardTitle>
            <CardDescription>
              Enter at least three characters, then open the matching certificate.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div className="relative">
              <SearchIcon
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3"
                aria-hidden
              />
              <Input
                value={nameQuery}
                onChange={(event) => setNameQuery(event.target.value)}
                placeholder="Certificate holder’s full or partial name"
                className="pl-9"
                aria-label="Search certificates by holder name"
                autoComplete="off"
                minLength={3}
                maxLength={100}
              />
            </div>
            {nameQuery.trim().length > 0 && nameQuery.trim().length < 3 ? (
              <p className="text-xs text-ink-3">Enter at least three characters to search.</p>
            ) : null}
            <div aria-live="polite" aria-busy={nameLoading}>
              {nameLoading ? (
                <p className="text-sm text-ink-2">Searching certificates…</p>
              ) : null}
              {nameError ? (
                <p className="text-sm text-red" role="alert">
                  {nameError}
                </p>
              ) : null}
              {!nameLoading && !nameError && nameResultFor && nameResults.length === 0 ? (
                <p className="text-sm text-ink-2">
                  No certificates matched “{nameResultFor}”. Check the spelling or try a different
                  part of the name.
                </p>
              ) : null}
              {nameResults.length > 0 ? <SearchResults results={nameResults} /> : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="gap-1">
            <CardTitle className="text-base">How to check certificate authenticity</CardTitle>
            <CardDescription>
              Search results help identify a possible record. The selected certificate page checks
              its status against the authoritative KSA certificate database.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="grid gap-3 text-sm text-ink-2 sm:grid-cols-3">
              <Step
                n={1}
                title="Find the certificate"
                body="Search by its printed number or holder name, paste its verification link, or tap Scan Certificate QR Code."
              />
              <Step
                n={2}
                title="Select the course"
                body="For a name search, choose the matching course and limited certificate reference."
              />
              <Step
                n={3}
                title="Check the status"
                body="The certificate record shows whether it is valid, revoked, or not found."
              />
            </ol>
          </CardContent>
        </Card>

        <section aria-labelledby="employer-verification" className="space-y-2 text-sm text-ink-2">
          <h2
            id="employer-verification"
            className="font-display text-xl font-semibold text-ink"
          >
            Certificate checks for employers
          </h2>
          <p>
            Before relying on a safety training certificate, compare the holder name, course and
            issue date with the KSA record. Employers in Kigali, across Rwanda and abroad can check
            a KSA certificate online. A matching name alone does not establish identity or confirm
            certification.
          </p>
        </section>

        <section aria-labelledby="verification-faq" className="space-y-3">
          <h2 id="verification-faq" className="font-display text-xl font-semibold text-ink">
            Certificate verification questions
          </h2>
          {FAQS.map((faq) => (
            <details
              key={faq.question}
              lang={faq.lang}
              className="rounded-xl border border-line bg-card px-4 py-3"
            >
              <summary className="cursor-pointer font-medium text-ink">{faq.question}</summary>
              <p className="mt-2 text-sm text-ink-2">{faq.answer}</p>
            </details>
          ))}
        </section>

        <section
          aria-label="Contact Kigali Safety Academy"
          className="rounded-xl border border-line bg-card px-4 py-3 text-sm"
        >
          <p className="font-medium text-ink">Need help checking a KSA certificate?</p>
          <a
            href="tel:+250794420003"
            className="mt-1 inline-block font-semibold text-orange-d underline underline-offset-2"
          >
            +250 794 420 003
          </a>
        </section>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(verificationPageSchema).replace(/</g, "\\u003c"),
          }}
        />
      </main>

      <PortalFooter note="Public certificate verification" />
    </div>
  );
}

function Step({ n, title, body }: { n: number; title: string; body: string }) {
  return (
    <li className="rounded-xl border border-line bg-paper p-3">
      <span className="flex size-6 items-center justify-center rounded-full bg-orange text-xs font-semibold text-white">
        {n}
      </span>
      <p className="mt-2 text-sm font-medium text-ink">{title}</p>
      <p className="mt-0.5 text-xs">{body}</p>
    </li>
  );
}

function SearchResults({ results }: { results: PublicCertificateSearchHit[] }) {
  return (
    <ul className="mt-3 grid gap-2" aria-label="Matching certificates">
      {results.map((result) => (
        <li key={result.selectionToken}>
          <Link
            href={searchResultPath(result.selectionToken)}
            prefetch={false}
            className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-paper p-4 text-left transition-colors hover:border-green hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
            aria-label={`Open certificate for ${result.traineeName}, ${result.courseName}`}
          >
            <FileTextIcon className="size-5 shrink-0 text-ink-3" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block font-medium break-words text-ink">{result.traineeName}</span>
              <span className="block text-sm break-words text-ink-2">{result.courseName}</span>
              <span className="mt-1 block font-mono text-xs text-ink-3">
                Certificate {result.certificateReference}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-green">
              <span className="hidden sm:inline">Open certificate</span>
              <ArrowRightIcon className="size-4" aria-hidden />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Isolate URL-dependent hydration so the public content remains in initial HTML. */
function VerificationTokenRedirect({ onToken }: { onToken: (token: string) => void }) {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  React.useEffect(() => {
    if (!token) return;
    onToken(token);
    const reference = parseScanReference(token);
    if (reference?.type === "token") window.location.replace(`/verify/${reference.value}`);
  }, [token, onToken]);
  return null;
}
