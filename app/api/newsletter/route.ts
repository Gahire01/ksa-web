import { NextResponse } from "next/server";
import { subscribeToUpdates } from "@/lib/api";
import { isEmailConfigured } from "@/lib/email";
import { consumeRateLimit, requestIp } from "@/lib/rate-limit";
import { isValidEmail, text } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function fail(message: string, status: number, headers: Record<string, string> = {}) {
  return NextResponse.json(
    { ok: false, message },
    { status, headers: { ...NO_STORE, ...headers } },
  );
}

export async function POST(request: Request) {
  const rate = consumeRateLimit(`newsletter:${requestIp(request.headers)}`, 5, 10 * 60 * 1_000);
  if (!rate.ok) {
    return fail("Too many requests. Please wait a few minutes and try again.", 429, {
      "Retry-After": String(rate.retryAfter),
    });
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return fail("The request could not be read.", 400);
  }

  const email = text(payload.email);
  if (!isValidEmail(email) || email.length > 254) {
    return fail("Please enter a valid email address.", 400);
  }

  if (!isEmailConfigured()) {
    return fail("Email delivery is not configured yet. Please contact us directly by email.", 503);
  }

  const result = await subscribeToUpdates(email);
  return NextResponse.json(result, { status: result.ok ? 200 : 502, headers: NO_STORE });
}
