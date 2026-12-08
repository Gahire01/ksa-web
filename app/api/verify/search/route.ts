import { NextResponse } from "next/server";

import {
  CertificateServiceError,
  consumePublicCertificateSearch,
  isCertificateDatabaseConfigured,
  searchCertificates,
} from "@/lib/certificates/db";
import { selectionSecret } from "@/lib/certificates/env";
import { limitedCertificateReference, parseCertificateSearch } from "@/lib/certificates/search";
import { createSearchSelectionToken } from "@/lib/certificates/selection";
import { searchCertificatesUpstream } from "@/lib/certificates/upstream";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const NO_INDEX_HEADERS = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

function apiOk(data: unknown, requestId: string) {
  return NextResponse.json(
    { ok: true, data, requestId },
    { headers: { ...NO_INDEX_HEADERS, "X-Request-Id": requestId } },
  );
}

function apiFail(
  error: string,
  status: number,
  requestId: string,
  extraHeaders: Record<string, string> = {},
) {
  return NextResponse.json(
    { ok: false, error, requestId },
    { status, headers: { ...NO_INDEX_HEADERS, "X-Request-Id": requestId, ...extraHeaders } },
  );
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiFail("Enter a certificate number or holder name.", 400, requestId);
  }

  const parsed = parseCertificateSearch(body);
  if (!parsed.ok) return apiFail(parsed.error, 422, requestId);

  const databaseConfigured = isCertificateDatabaseConfigured();
  const secret = selectionSecret();
  if (databaseConfigured && secret.length < 32) {
    console.error("[verify] certificate search requested without SESSION_SECRET");
    return apiFail(
      "Certificate search is not configured yet. Please contact the academy on +250 794 420 003.",
      503,
      requestId,
    );
  }

  try {
    const allowed = await consumePublicCertificateSearch(clientIp(request));
    if (!allowed) {
      return apiFail("Too many searches. Please wait a minute and try again.", 429, requestId, {
        "Retry-After": "60",
      });
    }

    if (!databaseConfigured) {
      const items = await searchCertificatesUpstream(parsed.type, parsed.query);
      return apiOk({ items }, requestId);
    }

    const rows = await searchCertificates(parsed.type, parsed.query);
    const items = rows.map((row) => ({
      selectionToken: createSearchSelectionToken(row.id, secret),
      traineeName: row.traineeName,
      courseName: row.courseName,
      certificateReference: limitedCertificateReference(row.studentNumber),
    }));

    return apiOk({ items }, requestId);
  } catch (error) {
    console.error("[verify] certificate search failed", requestId, error);
    const message =
      error instanceof CertificateServiceError && !error.configured
        ? "Certificate search is not configured yet. Please contact the academy on +250 794 420 003."
        : "Certificate search is temporarily unavailable. Please try again.";
    return apiFail(message, 503, requestId);
  }
}
