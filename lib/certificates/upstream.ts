import type { PublicCertificate, PublicCertificateSearchHit } from "@/lib/certificates/types";

const DEFAULT_UPSTREAM_ORIGIN = "https://ksa-rw.vercel.app";
const UPSTREAM_TIMEOUT_MS = 10_000;

export class UpstreamVerificationError extends Error {
  constructor(message = "Certificate verification is temporarily unavailable.") {
    super(message);
    this.name = "UpstreamVerificationError";
  }
}

export function upstreamVerificationOrigin(): string {
  const configured = process.env.KSA_VERIFY_API_ORIGIN?.trim();
  return (configured || DEFAULT_UPSTREAM_ORIGIN).replace(/\/+$/, "");
}

interface UpstreamEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

async function readEnvelope<T>(response: Response): Promise<UpstreamEnvelope<T> | null> {
  try {
    return (await response.json()) as UpstreamEnvelope<T>;
  } catch {
    return null;
  }
}

async function upstreamFetch(path: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    return await fetch(`${upstreamVerificationOrigin()}${path}`, {
      ...init,
      headers,
      cache: "no-store",
      signal: controller.signal,
    });
  } catch {
    throw new UpstreamVerificationError();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Read-only fallback used until the KSA certificate database connection string
 * is configured. The upstream endpoint is the academy's own public verification
 * API; it never receives any private database credentials from this site.
 */
export async function searchCertificatesUpstream(
  type: "name" | "number",
  query: string,
): Promise<PublicCertificateSearchHit[]> {
  const response = await upstreamFetch("/api/verify/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, query }),
  });
  const payload = await readEnvelope<{ items?: PublicCertificateSearchHit[] }>(response);
  if (!response.ok || !payload?.ok || !Array.isArray(payload.data?.items)) {
    throw new UpstreamVerificationError();
  }
  return payload.data.items;
}

export async function getUpstreamCertificateByToken(
  token: string,
): Promise<PublicCertificate | null> {
  const response = await upstreamFetch(`/api/verify/${encodeURIComponent(token)}`, {
    method: "GET",
  });
  if (response.status === 404) return null;
  const payload = await readEnvelope<PublicCertificate>(response);
  if (!response.ok || !payload?.ok || !payload.data) throw new UpstreamVerificationError();
  return payload.data;
}

export type UpstreamSelectionResult =
  | { kind: "certificate"; certificate: PublicCertificate }
  | { kind: "expired" }
  | { kind: "not-found" };

export async function getUpstreamCertificateBySelection(
  selection: string,
): Promise<UpstreamSelectionResult> {
  const response = await upstreamFetch("/api/verify/search/select", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ selectionToken: selection }),
  });
  if (response.status === 410) return { kind: "expired" };
  if (response.status === 404) return { kind: "not-found" };
  const payload = await readEnvelope<PublicCertificate | { status: "INVALID" }>(response);
  if (!response.ok || !payload?.ok || !payload.data) throw new UpstreamVerificationError();
  if ("status" in payload.data && payload.data.status === "INVALID") {
    return { kind: "not-found" };
  }
  return { kind: "certificate", certificate: payload.data as PublicCertificate };
}
