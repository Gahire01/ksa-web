"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import CertificateScanner from "@/components/CertificateScanner";
import type {
  PublicCertificateSearchHit,
} from "@/lib/certificates/public-search";
import { parseScanReference, type ScanReference } from "@/lib/certificates/scan-reference";
import { extractToken } from "@/lib/certificates/token";
import { verificationFaqs } from "@/lib/certificates/verification-content";

type SearchResponse =
  | { ok: true; data: { items: PublicCertificateSearchHit[] } }
  | { ok: false; error: string };

function searchResultPath(selectionToken: string) {
  return `/verify/result?${new URLSearchParams({ selection: selectionToken })}`;
}

export default function CertificateVerificationPortal() {
  const [draft, setDraft] = useState("");
  const [certificateError, setCertificateError] = useState("");
  const [nameQuery, setNameQuery] = useState("");
  const [nameResults, setNameResults] = useState<PublicCertificateSearchHit[]>([]);
  const [nameResultFor, setNameResultFor] = useState("");
  const [nameError, setNameError] = useState("");
  const [nameLoading, setNameLoading] = useState(false);
  const [numberLoading, setNumberLoading] = useState(false);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token") ?? "";
    const reference = parseScanReference(token, window.location.origin);
    if (reference?.type === "token") window.location.replace(`/verify/${reference.value}`);
    else if (reference?.type === "number") setDraft(reference.value);
  }, []);

  useEffect(() => {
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
          throw new Error(payload.ok ? "Certificate search is temporarily unavailable." : payload.error);
        }
        setNameResults(payload.data.items);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setNameResults([]);
        setNameError(error instanceof Error ? error.message : "Certificate search is temporarily unavailable.");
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
        throw new Error(payload.ok ? "Certificate search is temporarily unavailable." : payload.error);
      }
      const match = payload.data.items[0];
      if (match) {
        window.location.assign(searchResultPath(match.selectionToken));
      } else {
        setCertificateError("No certificate matches that number. Check the number or try its verification link.");
      }
    } catch (error) {
      setCertificateError(error instanceof Error ? error.message : "Certificate search is temporarily unavailable.");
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
    setCertificateError("Enter a certificate number, verification token, or full verification link.");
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
    <div className="certificate-verification">
      <header className="verification-heading">
        <h1>Kigali Safety Academy certificate verification</h1>
        <p>Search by certificate number or holder name, paste a verification link, or scan a QR code to open the academy&apos;s official record.</p>
      </header>

      <CertificateScanner onScan={scanned} />

      <section className="verification-card">
        <div className="verification-card-heading">
          <h2>Verify by certificate number or link</h2>
          <p>Enter the number printed above “Trainee No.” on the certificate, or paste the verification link from the certificate or email.</p>
        </div>
        <form className="verification-search-form" onSubmit={submitCertificateSearch}>
          <label className="sr-only" htmlFor="verification-number">Certificate number or verification link</label>
          <input
            id="verification-number"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Certificate number or verification link"
            autoComplete="off"
          />
          <button type="submit" className="verification-button" disabled={numberLoading}>
            {numberLoading ? "Searching…" : "Verify"}
          </button>
        </form>
        {certificateError ? <p className="verification-alert" role="alert">{certificateError}</p> : null}
      </section>

      <section className="verification-card">
        <div className="verification-card-heading">
          <h2>Search by certificate holder name</h2>
          <p>Enter at least three characters, then open the matching certificate.</p>
        </div>
        <label className="sr-only" htmlFor="verification-name">Search certificates by holder name</label>
        <input
          id="verification-name"
          className="verification-name-input"
          value={nameQuery}
          onChange={(event) => setNameQuery(event.target.value)}
          placeholder="Certificate holder’s full or partial name"
          autoComplete="off"
          minLength={3}
          maxLength={100}
        />
        {nameQuery.trim().length > 0 && nameQuery.trim().length < 3 ? (
          <p className="verification-hint">Enter at least three characters to search.</p>
        ) : null}
        <div aria-live="polite" aria-busy={nameLoading}>
          {nameLoading ? <p className="verification-hint">Searching certificates…</p> : null}
          {nameError ? <p className="verification-alert" role="alert">{nameError}</p> : null}
          {!nameLoading && !nameError && nameResultFor && nameResults.length === 0 ? (
            <p className="verification-hint">No certificates matched “{nameResultFor}”. Check the spelling or try a different part of the name.</p>
          ) : null}
          {nameResults.length > 0 ? <SearchResults results={nameResults} /> : null}
        </div>
      </section>

      <section className="verification-card">
        <div className="verification-card-heading">
          <h2>How to check certificate authenticity</h2>
          <p>Search results help identify a possible record. The selected certificate page checks its status against the authoritative KSA certificate database.</p>
        </div>
        <ol className="verification-steps">
          <Step number={1} title="Find the certificate" text="Search by its printed number or holder name, paste its verification link, or scan the certificate QR code." />
          <Step number={2} title="Select the course" text="For a name search, choose the matching course and limited certificate reference." />
          <Step number={3} title="Check the status" text="The certificate record shows whether it is valid, revoked, or not found." />
        </ol>
      </section>

      <section className="verification-employers">
        <h2>Certificate checks for employers</h2>
        <p>Before relying on a safety training certificate, compare the holder name, course and issue date with the KSA record. Employers in Kigali, across Rwanda and abroad can check a KSA certificate online. A matching name alone does not establish identity or confirm certification.</p>
      </section>

      <section className="verification-faq" aria-labelledby="verification-faq-heading">
        <h2 id="verification-faq-heading">Certificate verification questions</h2>
        {verificationFaqs.map((faq) => (
          <details key={faq.question}>
            <summary>{faq.question}</summary>
            <p lang={faq.lang}>{faq.answer}</p>
          </details>
        ))}
      </section>

      <section className="verification-contact" aria-label="Contact Kigali Safety Academy">
        <p>Need help checking a KSA certificate?</p>
        <a href="tel:+250794420003">+250 794 420 003</a>
      </section>
    </div>
  );
}

function SearchResults({ results }: { results: PublicCertificateSearchHit[] }) {
  return (
    <ul className="verification-results" aria-label="Matching certificates">
      {results.map((result) => (
        <li key={result.selectionToken}>
          <Link href={searchResultPath(result.selectionToken)} prefetch={false}>
            <span className="verification-result-icon" aria-hidden="true">▤</span>
            <span className="verification-result-copy">
              <strong>{result.traineeName}</strong>
              <span>{result.courseName}</span>
              <small>Certificate {result.certificateReference}</small>
            </span>
            <span className="verification-result-action">Open certificate&nbsp; ›</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Step({ number, title, text }: { number: number; title: string; text: string }) {
  return (
    <li>
      <span className="verification-step-number">{number}</span>
      <strong>{title}</strong>
      <p>{text}</p>
    </li>
  );
}

