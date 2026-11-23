import { NextResponse } from "next/server";
import { endGalleryAdminSession } from "@/lib/gallery-auth";

export const runtime = "nodejs";

export async function POST() {
  await endGalleryAdminSession();
  return NextResponse.json(
    { ok: true, message: "Signed out of gallery admin." },
    { headers: { "Cache-Control": "no-store" } },
  );
}
