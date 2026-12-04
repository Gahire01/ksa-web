import { NextResponse } from "next/server";
import { getPublicCertificate } from "@/lib/certificates";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  try {
    const certificate = await getPublicCertificate(token);
    const headers = {
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
    };
    if (!certificate) {
      return NextResponse.json(
        { ok: false, error: "That verification link is not valid." },
        { status: 404, headers },
      );
    }
    return NextResponse.json({ ok: true, data: certificate }, { headers });
  } catch (error) {
    console.error("[verify] certificate token lookup failed", error);
    return NextResponse.json(
      { ok: false, error: "Certificate status is temporarily unavailable." },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow, noarchive",
        },
      },
    );
  }
}
