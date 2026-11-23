import { NextResponse } from "next/server";
import { isGalleryAdmin } from "@/lib/gallery-auth";
import { isGalleryDatabaseConfigured, insertGalleryPhoto } from "@/lib/gallery";
import { text } from "@/lib/validation";

export const runtime = "nodejs";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const IMAGE_PATTERN = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

export async function POST(request: Request) {
  if (!(await isGalleryAdmin())) {
    return NextResponse.json(
      { ok: false, message: "Please sign in to manage the gallery." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!isGalleryDatabaseConfigured()) {
    return NextResponse.json(
      { ok: false, message: "The gallery database is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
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

  const title = text(payload.title);
  const caption = text(payload.caption);
  const category = text(payload.category) || "Training";
  const altText = text(payload.altText) || title;
  const dataUrl = text(payload.imageData);
  const published = payload.published !== false;

  if (title.length < 2 || title.length > 120) {
    return NextResponse.json({ ok: false, message: "Enter a title between 2 and 120 characters." }, { status: 400 });
  }
  if (caption.length > 600) {
    return NextResponse.json({ ok: false, message: "Keep the caption under 600 characters." }, { status: 400 });
  }
  if (category.length > 50) {
    return NextResponse.json({ ok: false, message: "Keep the category under 50 characters." }, { status: 400 });
  }
  if (altText.length < 2 || altText.length > 220) {
    return NextResponse.json(
      { ok: false, message: "Add image alt text between 2 and 220 characters." },
      { status: 400 },
    );
  }

  const imageMatch = dataUrl.match(IMAGE_PATTERN);
  if (!imageMatch) {
    return NextResponse.json(
      { ok: false, message: "Choose a JPEG, PNG, or WebP image." },
      { status: 400 },
    );
  }

  const mimeType = imageMatch[1] === "image/jpg" ? "image/jpeg" : imageMatch[1];
  const imageData = imageMatch[2];
  const imageBytes = Buffer.from(imageData, "base64");
  if (!imageBytes.length) {
    return NextResponse.json({ ok: false, message: "The selected image is empty." }, { status: 400 });
  }
  if (imageBytes.length > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { ok: false, message: "The image is too large. Please choose one under 4 MB." },
      { status: 413 },
    );
  }

  try {
    const item = await insertGalleryPhoto({
      title,
      caption,
      category,
      altText,
      imageData,
      mimeType,
      published,
    });
    return NextResponse.json(
      {
        ok: true,
        message: published
          ? "Photo published to the academy gallery."
          : "Photo saved as a draft. Publish it when you are ready.",
        item,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[gallery] could not save uploaded photo", error);
    return NextResponse.json(
      { ok: false, message: "The photo could not be saved. Please try again." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
