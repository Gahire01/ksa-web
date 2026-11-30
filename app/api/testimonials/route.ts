import { NextResponse } from "next/server";
import {
  getTestimonials,
  insertTestimonial,
  isTestimonialsDatabaseConfigured,
} from "@/lib/testimonials";
import { text } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const NO_STORE = { "Cache-Control": "no-store" };

function detectImageType(bytes: Buffer): string | null {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return "image/png";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 12 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export async function GET() {
  if (!isTestimonialsDatabaseConfigured()) {
    return NextResponse.json(
      { ok: false, message: "The testimonials database is not configured." },
      { status: 503, headers: NO_STORE },
    );
  }

  try {
    const testimonials = await getTestimonials();
    return NextResponse.json({ ok: true, testimonials }, { headers: NO_STORE });
  } catch (error) {
    console.error("[testimonials] could not load testimonials", error);
    return NextResponse.json(
      { ok: false, message: "Testimonials could not be loaded. Please try again later." },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function POST(request: Request) {
  if (!isTestimonialsDatabaseConfigured()) {
    return NextResponse.json(
      { ok: false, message: "The testimonials database is not configured." },
      { status: 503, headers: NO_STORE },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, message: "The testimonial form could not be read." },
      { status: 400, headers: NO_STORE },
    );
  }

  const name = text(formData.get("name"));
  const message = text(formData.get("message"));
  const rating = Number(formData.get("rating"));

  if (name.length < 2 || name.length > 80) {
    return NextResponse.json(
      { ok: false, message: "Enter a name between 2 and 80 characters." },
      { status: 400, headers: NO_STORE },
    );
  }
  if (message.length < 10 || message.length > 600) {
    return NextResponse.json(
      { ok: false, message: "Keep your testimonial between 10 and 600 characters." },
      { status: 400, headers: NO_STORE },
    );
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json(
      { ok: false, message: "Choose a rating between 1 and 5 stars." },
      { status: 400, headers: NO_STORE },
    );
  }

  const avatarEntry = formData.get("avatar");
  if (avatarEntry !== null && typeof avatarEntry === "string") {
    return NextResponse.json(
      { ok: false, message: "Choose a valid image file." },
      { status: 400, headers: NO_STORE },
    );
  }

  let imageData: string | null = null;
  let mimeType: string | null = null;
  if (avatarEntry instanceof File && avatarEntry.name) {
    if (avatarEntry.size === 0) {
      return NextResponse.json(
        { ok: false, message: "The selected image is empty." },
        { status: 400, headers: NO_STORE },
      );
    }
    if (avatarEntry.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { ok: false, message: "Choose an image smaller than 2 MB." },
        { status: 413, headers: NO_STORE },
      );
    }

    const imageBytes = Buffer.from(await avatarEntry.arrayBuffer());
    mimeType = detectImageType(imageBytes);
    if (!mimeType) {
      return NextResponse.json(
        { ok: false, message: "Use a JPEG, PNG, or WebP profile image." },
        { status: 400, headers: NO_STORE },
      );
    }
    imageData = imageBytes.toString("base64");
  }

  try {
    const testimonial = await insertTestimonial({ name, rating, message, imageData, mimeType });
    return NextResponse.json(
      { ok: true, testimonial },
      { status: 201, headers: NO_STORE },
    );
  } catch (error) {
    console.error("[testimonials] could not save testimonial", error);
    return NextResponse.json(
      { ok: false, message: "The testimonial could not be saved. Please try again." },
      { status: 500, headers: NO_STORE },
    );
  }
}
