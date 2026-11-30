import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import type { TestimonialItem } from "@/lib/types";

type SqlClient = ReturnType<typeof neon>;

interface TestimonialRow {
  id: string;
  name: string;
  role: string;
  rating: number;
  message: string;
  has_avatar: boolean;
  created_at: string | Date;
}

interface TestimonialAvatarRow {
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
        CREATE TABLE IF NOT EXISTS testimonials (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'Learner',
          rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
          message TEXT NOT NULL,
          image_data TEXT,
          mime_type TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS testimonials_created_at_idx
        ON testimonials (created_at DESC)
      `;
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
}

function toTestimonial(row: TestimonialRow): TestimonialItem {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    rating: row.rating,
    message: row.message,
    avatarUrl: row.has_avatar ? `/api/testimonials/${row.id}/image` : null,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export function isTestimonialsDatabaseConfigured() {
  return Boolean(databaseUrl());
}

export async function getTestimonials(): Promise<TestimonialItem[]> {
  const sql = getSql();
  if (!sql) throw new Error("Testimonials database is not configured.");
  await ensureSchema(sql);

  const rows = (await sql`
    SELECT id, name, role, rating, message, image_data IS NOT NULL AS has_avatar, created_at
    FROM testimonials
    ORDER BY created_at DESC
    LIMIT 12
  `) as TestimonialRow[];
  return rows.map(toTestimonial);
}

export interface NewTestimonialInput {
  name: string;
  rating: number;
  message: string;
  imageData: string | null;
  mimeType: string | null;
}

export async function insertTestimonial(input: NewTestimonialInput): Promise<TestimonialItem> {
  const sql = getSql();
  if (!sql) throw new Error("Testimonials database is not configured.");
  await ensureSchema(sql);

  const id = randomUUID();
  const rows = (await sql`
    INSERT INTO testimonials (id, name, role, rating, message, image_data, mime_type)
    VALUES (
      ${id},
      ${input.name},
      'Learner',
      ${input.rating},
      ${input.message},
      ${input.imageData},
      ${input.mimeType}
    )
    RETURNING id, name, role, rating, message, image_data IS NOT NULL AS has_avatar, created_at
  `) as TestimonialRow[];
  return toTestimonial(rows[0]);
}

export async function getTestimonialAvatar(id: string): Promise<{ data: string; mimeType: string } | null> {
  const sql = getSql();
  if (!sql) return null;
  await ensureSchema(sql);

  const rows = (await sql`
    SELECT image_data, mime_type
    FROM testimonials
    WHERE id = ${id} AND image_data IS NOT NULL
    LIMIT 1
  `) as TestimonialAvatarRow[];
  const row = rows[0];
  if (!row) return null;
  return { data: row.image_data, mimeType: row.mime_type };
}
