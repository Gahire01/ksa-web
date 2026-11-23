import { NextResponse } from "next/server";
import { isGalleryAdmin } from "@/lib/gallery-auth";
import { deleteGalleryPhoto, updateGalleryPublished } from "@/lib/gallery";

export const runtime = "nodejs";

const ID_PATTERN = /^[a-zA-Z0-9-]{1,80}$/;

function unauthorized() {
  return NextResponse.json(
    { ok: false, message: "Please sign in to manage the gallery." },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  );
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isGalleryAdmin())) return unauthorized();

  const { id } = await params;
  if (!ID_PATTERN.test(id)) {
    return NextResponse.json({ ok: false, message: "That gallery item was not found." }, { status: 400 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, message: "The request could not be read." }, { status: 400 });
  }

  if (typeof payload.published !== "boolean") {
    return NextResponse.json(
      { ok: false, message: "Choose whether the photo should be published." },
      { status: 400 },
    );
  }

  try {
    const item = await updateGalleryPublished(id, payload.published);
    if (!item) {
      return NextResponse.json({ ok: false, message: "That gallery item was not found." }, { status: 404 });
    }
    return NextResponse.json(
      {
        ok: true,
        message: item.published ? "Photo is now visible in the public gallery." : "Photo moved to drafts.",
        item,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[gallery] could not update photo", error);
    return NextResponse.json(
      { ok: false, message: "The photo status could not be updated." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isGalleryAdmin())) return unauthorized();

  const { id } = await params;
  if (!ID_PATTERN.test(id)) {
    return NextResponse.json({ ok: false, message: "That gallery item was not found." }, { status: 400 });
  }

  try {
    const removed = await deleteGalleryPhoto(id);
    if (!removed) {
      return NextResponse.json({ ok: false, message: "That gallery item was not found." }, { status: 404 });
    }
    return NextResponse.json(
      { ok: true, message: "Photo removed from the gallery." },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[gallery] could not delete photo", error);
    return NextResponse.json(
      { ok: false, message: "The photo could not be removed." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
