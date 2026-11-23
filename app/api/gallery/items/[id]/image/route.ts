import { getGalleryImage } from "@/lib/gallery";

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
    const image = await getGalleryImage(id);
    if (!image) {
      return new Response("Image not found", { status: 404 });
    }
    if (!image.mimeType.startsWith("image/")) {
      return new Response("Unsupported image", { status: 415 });
    }

    return new Response(Buffer.from(image.data, "base64"), {
      headers: {
        "Content-Type": image.mimeType,
        "Content-Length": String(Buffer.byteLength(image.data, "base64")),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[gallery] could not serve image", error);
    return new Response("Image unavailable", { status: 503 });
  }
}
