import { NextResponse } from "next/server";
import { submitContactMessage } from "@/lib/api";
import { isEmailConfigured } from "@/lib/email";
import { consumeRateLimit, requestIp } from "@/lib/rate-limit";
import { isValidEmail, optionalText, text } from "@/lib/validation";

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
  const rate = consumeRateLimit(`contact:${requestIp(request.headers)}`, 5, 10 * 60 * 1_000);
  if (!rate.ok) {
    return fail("Too many messages. Please wait a few minutes and try again.", 429, {
      "Retry-After": String(rate.retryAfter),
    });
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return fail("The request could not be read.", 400);
  }

  const name = text(payload.name);
  const email = text(payload.email);
  const phone = optionalText(payload.phone);
  const topic = text(payload.topic);
  const message = text(payload.message);

  if (name.length < 2 || name.length > 80) {
    return fail("Please enter your full name (2 to 80 characters).", 400);
  }
  if (!isValidEmail(email) || email.length > 254) {
    return fail("Please enter a valid email address.", 400);
  }
  if (phone && phone.length > 40) {
    return fail("Please enter a shorter phone number.", 400);
  }
  if (!topic || topic.length > 100) {
    return fail("Please choose a topic.", 400);
  }
  if (message.length < 10 || message.length > 5_000) {
    return fail("Please add a little more detail to your message.", 400);
  }

  if (!isEmailConfigured()) {
    return fail("Email delivery is not configured yet. Please contact us directly by email.", 503);
  }

  const result = await submitContactMessage({ name, email, phone, topic, message });
  return NextResponse.json(result, { status: result.ok ? 200 : 502, headers: NO_STORE });
}
