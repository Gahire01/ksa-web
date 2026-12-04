import { NextResponse } from "next/server";
import {
  consumePublicCertificateSearch,
  searchPublicCertificates,
} from "@/lib/certificates";
import { parsePublicCertificateSearch } from "@/lib/certificates/public-search";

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
    return noIndex({ ok: false, error: "Enter a certificate number or holder name." }, 400);
  }

  const parsed = parsePublicCertificateSearch(body);
  if (!parsed.success) return noIndex({ ok: false, error: parsed.error }, 422);

  try {
    if (!(await consumePublicCertificateSearch(clientIp(request)))) {
      return noIndex(
        { ok: false, error: "Too many searches. Please wait a minute and try again." },
        429,
      );
    }
    const items = await searchPublicCertificates(parsed.data);
    return noIndex({ ok: true, data: { items } });
  } catch (error) {
    console.error("[verify] certificate search failed", error);
    return noIndex(
      { ok: false, error: "Certificate search is temporarily unavailable." },
      503,
    );
  }
}
