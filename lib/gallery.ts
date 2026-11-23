import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { seedGalleryPhotos } from "@/lib/data/gallery";
import type { GalleryAdminItem, GalleryPhoto } from "@/lib/types";

/**
 * The gallery is the first part of the site backed by PostgreSQL.
 * Public pages combine the curated academy images with published uploads.
 * Admin uploads are stored in Neon so they remain available in production.
 */

type SqlClient = ReturnType<typeof neon>;

interface GalleryRow {
  id: string;
  title: string;
  caption: string | null;
  category: string | null;
  alt_text: string;
  published: boolean;
  created_at: string | Date;
}

interface GalleryImageRow {
  image_data: string;
  mime_type: string;
}

let cachedClient: SqlClient | null = null;
let cachedUrl = "";
let schemaReady: Promise<void> | null = null;

function databaseUrl() {
  return process.env.DATABASE_URL?.trim() || process.env.Database_URL?.trim() || "";
}

function getSql(): SqlClient | null {
  const url = databaseUrl();
  if (!url) return null;
  if (!cachedClient || cachedUrl !== url) {
    cachedClient = neon(url);
    cachedUrl = url;
  }
  return cachedClient;
}

async function ensureSchema(sql: SqlClient) {
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS gallery_photos (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          caption TEXT NOT NULL DEFAULT '',
          category TEXT NOT NULL DEFAULT 'Training',
          alt_text TEXT NOT NULL,
          image_data TEXT NOT NULL,
          mime_type TEXT NOT NULL,
          published BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS gallery_photos_published_idx
        ON gallery_photos (published, created_at DESC)
      `;
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
}

function toAdminItem(row: GalleryRow): GalleryAdminItem {
  return {
    id: row.id,
    title: row.title,
    caption: row.caption ?? "",
    category: row.category ?? "Training",
    altText: row.alt_text,
    imageUrl: `/api/gallery/items/${row.id}/image`,
    source: "upload",
    published: row.published,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export function isGalleryDatabaseConfigured() {
  return Boolean(databaseUrl());
}

export async function getPublishedGalleryPhotos(): Promise<GalleryPhoto[]> {
  const sql = getSql();
  if (!sql) return [...seedGalleryPhotos];

  try {
    await ensureSchema(sql);
    const rows = await sql`
      SELECT id, title, caption, category, alt_text, published, created_at
      FROM gallery_photos
      WHERE published = TRUE
      ORDER BY created_at DESC
      LIMIT 120
    `;
    const uploads: GalleryPhoto[] = (rows as GalleryRow[]).map((row) => {
      const item = toAdminItem(row);
      return {
        id: item.id,
        title: item.title,
        caption: item.caption,
        category: item.category,
        altText: item.altText,
        imageUrl: item.imageUrl,
        source: "upload",
      };
    });
    return [...uploads, ...seedGalleryPhotos];
  } catch (error) {
    console.error("[gallery] could not load published photos", error);
    return [...seedGalleryPhotos];
  }
}

export async function getAdminGalleryState(): Promise<{
  configured: boolean;
  items: GalleryAdminItem[];
  error?: string;
}> {
  const sql = getSql();
  if (!sql) {
    return {
      configured: false,
      items: [],
      error:
        "The gallery database is not configured. Add DATABASE_URL to the deployment environment.",
    };
  }

  try {
    await ensureSchema(sql);
    const rows = await sql`
      SELECT id, title, caption, category, alt_text, published, created_at
      FROM gallery_photos
      ORDER BY created_at DESC
      LIMIT 120
    `;
    return {
      configured: true,
      items: (rows as GalleryRow[]).map(toAdminItem),
    };
  } catch (error) {
    console.error("[gallery] could not load admin gallery", error);
    return {
      configured: true,
      items: [],
      error: "The gallery database could not be reached. Check the connection and try again.",
    };
  }
}

export interface NewGalleryPhotoInput {
  title: string;
  caption: string;
  category: string;
  altText: string;
  imageData: string;
  mimeType: string;
  published: boolean;
}

export async function insertGalleryPhoto(input: NewGalleryPhotoInput): Promise<GalleryAdminItem> {
  const sql = getSql();
  if (!sql) throw new Error("Gallery database is not configured.");
  await ensureSchema(sql);

  const id = randomUUID();
  const rows = (await sql`
    INSERT INTO gallery_photos (id, title, caption, category, alt_text, image_data, mime_type, published)
    VALUES (
      ${id},
      ${input.title},
      ${input.caption},
      ${input.category},
      ${input.altText},
      ${input.imageData},
      ${input.mimeType},
      ${input.published}
    )
    RETURNING id, title, caption, category, alt_text, published, created_at
  `) as GalleryRow[];
  return toAdminItem(rows[0]);
}

export async function updateGalleryPublished(id: string, published: boolean): Promise<GalleryAdminItem | null> {
  const sql = getSql();
  if (!sql) throw new Error("Gallery database is not configured.");
  await ensureSchema(sql);

  const rows = (await sql`
    UPDATE gallery_photos
    SET published = ${published}
    WHERE id = ${id}
    RETURNING id, title, caption, category, alt_text, published, created_at
  `) as GalleryRow[];
  return rows[0] ? toAdminItem(rows[0]) : null;
}

export async function deleteGalleryPhoto(id: string): Promise<boolean> {
  const sql = getSql();
  if (!sql) throw new Error("Gallery database is not configured.");
  await ensureSchema(sql);

  const rows = (await sql`DELETE FROM gallery_photos WHERE id = ${id} RETURNING id`) as { id: string }[];
  return rows.length > 0;
}

export async function getGalleryImage(
  id: string,
): Promise<{ data: string; mimeType: string } | null> {
  const sql = getSql();
  if (!sql) return null;
  await ensureSchema(sql);

  const rows = (await sql`
    SELECT image_data, mime_type
    FROM gallery_photos
    WHERE id = ${id}
    LIMIT 1
  `) as GalleryImageRow[];
  const row = rows[0];
  if (!row) return null;
  return { data: row.image_data, mimeType: row.mime_type };
}
