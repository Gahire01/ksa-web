import { NextResponse } from "next/server";
import {
  consumePublicCertificateSearch,
  getPublicCertificateById,
} from "@/lib/certificates";
import { readSearchSelectionToken } from "@/lib/certificates/search-selection-token";

export const dynamic = "force-dynamic";

const NO_INDEX_HEADERS = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

function noIndex(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_INDEX_HEADERS });
}

function clientIp(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return noIndex({ ok: false, error: "Select a certificate search result." }, 400);
  }

  const selectionToken =
    typeof body === "object" && body !== null && "selectionToken" in body
      ? body.selectionToken
      : null;
  if (typeof selectionToken !== "string" || selectionToken.length < 40 || selectionToken.length > 512) {
    return noIndex({ ok: false, error: "Select a valid certificate search result." }, 422);
  }

  try {
    if (!(await consumePublicCertificateSearch(clientIp(request)))) {
      return noIndex(
        { ok: false, error: "Too many searches. Please wait a minute and try again." },
        429,
      );
    }
    const certificateId = readSearchSelectionToken(
      selectionToken,
      process.env.SESSION_SECRET ?? "",
    );
    if (!certificateId) {
      return noIndex({ ok: false, error: "This search result has expired. Please search again." }, 410);
    }

    const certificate = await getPublicCertificateById(certificateId);
    if (!certificate) {
      return noIndex({ ok: true, data: { status: "INVALID" } });
    }
    return noIndex({ ok: true, data: certificate });
  } catch (error) {
    console.error("[verify] selected certificate lookup failed", error);
    return noIndex(
      { ok: false, error: "Certificate status is temporarily unavailable." },
      503,
    );
  }
}
