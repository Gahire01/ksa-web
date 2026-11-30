import { getTestimonialAvatar } from "@/lib/testimonials";

export const runtime = "nodejs";

const ID_PATTERN = /^[a-zA-Z0-9-]{1,80}$/;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!ID_PATTERN.test(id)) {
    return new Response("Image not found", { status: 404 });
  }

  try {
    const image = await getTestimonialAvatar(id);
    if (!image) return new Response("Image not found", { status: 404 });
    if (!["image/jpeg", "image/png", "image/webp"].includes(image.mimeType)) {
      return new Response("Unsupported image", { status: 415 });
    }

    const data = Buffer.from(image.data, "base64");
    return new Response(data, {
      headers: {
        "Content-Type": image.mimeType,
        "Content-Length": String(data.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[testimonials] could not serve profile image", error);
    return new Response("Image unavailable", { status: 503 });
  }
}
