import { NextResponse } from "next/server";
import { checkGalleryPassword, isGalleryAuthConfigured, startGalleryAdminSession } from "@/lib/gallery-auth";
import { text } from "@/lib/validation";

export const runtime = "nodejs";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 8;
const attempts = new Map<string, { count: number; resetAt: number }>();

function clientKey(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "local";
}

function isRateLimited(key: string) {
  const current = attempts.get(key);
  if (!current || current.resetAt <= Date.now()) {
    attempts.delete(key);
    return false;
  }
  return current.count >= MAX_ATTEMPTS;
}

function recordFailure(key: string) {
  const current = attempts.get(key);
  if (!current || current.resetAt <= Date.now()) {
    attempts.set(key, { count: 1, resetAt: Date.now() + WINDOW_MS });
    return;
  }
  current.count += 1;
}

export async function POST(request: Request) {
  if (!isGalleryAuthConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "Gallery admin access is not configured. Add GALLERY_ADMIN_PASSWORD and GALLERY_SESSION_SECRET to the environment.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const key = clientKey(request);
  if (isRateLimited(key)) {
    return NextResponse.json(
      { ok: false, message: "Too many sign-in attempts. Please wait a few minutes and try again." },
      { status: 429, headers: { "Cache-Control": "no-store" } },
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, message: "The request could not be read." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const password = text(payload.password);
  if (!password) {
    recordFailure(key);
    return NextResponse.json(
      { ok: false, message: "Enter the gallery admin password." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!checkGalleryPassword(password)) {
    recordFailure(key);
    return NextResponse.json(
      { ok: false, message: "That password is not correct." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  attempts.delete(key);
  await startGalleryAdminSession();
  return NextResponse.json(
    { ok: true, message: "Signed in. You can now manage gallery images." },
    { headers: { "Cache-Control": "no-store" } },
  );
}
