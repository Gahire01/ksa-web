import { createHmac } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { DIRECTOR_NAME, DIRECTOR_TITLE } from "@/lib/certificates/signer";
import type { PublicCertificateSearchHit, PublicCertificateSearchInput } from "@/lib/certificates/public-search";
import { createSearchSelectionToken } from "@/lib/certificates/search-selection-token";

type SqlClient = ReturnType<typeof neon>;

interface CertificateRow {
  id: string;
  issuanceMethod: string;
  courseId: string;
  studentNumber: number;
  contentHash: string;
  issuedAt: string | Date;
  revokedAt: string | Date | null;
  revokedReason: string | null;
  topicsSnapshot: string[];
  durationSnapshot: string;
  trainerNameSnapshot: string;
  trainerTitleSnapshot: string;
  signerNameSnapshot: string | null;
  signerTitleSnapshot: string | null;
  traineeName: string;
  scheduledCourseId: string | null;
  trainingCompletedAt: string | Date | null;
  courseName: string;
  courseCode: string;
}

interface SearchRow {
  id: string;
  studentNumber: number;
  traineeName: string;
  courseName: string;
}

interface RateLimitRow {
  requestCount: number;
}

export interface PublicCertificate {
  trainingCompletion?: "UNCONFIRMED";
  status: "VALID" | "REVOKED";
  studentNumber: number;
  contentHash: string;
  traineeName: string;
  courseName: string;
  courseCode: string;
  topics: string[];
  duration: string;
  issuedAt: string;
  trainerName: string;
  trainerTitle: string;
  signerName: string;
  signerTitle: string;
  revokedAt: string | null;
  revokedReason: string | null;
}

let cachedClient: SqlClient | null = null;
let cachedUrl = "";
let schemaReady: Promise<void> | null = null;

function databaseUrl() {
  return process.env.CERTIFICATE_DATABASE_URL?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    process.env.Database_URL?.trim() ||
    "";
}

function getSql(): SqlClient {
  const url = databaseUrl();
  if (!url) {
    throw new Error("Certificate verification database is not configured.");
  }
  if (!cachedClient || cachedUrl !== url) {
    cachedClient = neon(url);
    cachedUrl = url;
    schemaReady = null;
  }
  return cachedClient;
}

async function ensureRateLimitSchema(sql: SqlClient) {
  if (!schemaReady) {
    schemaReady = sql`
      CREATE TABLE IF NOT EXISTS "PublicCertificateSearchRateLimit" (
        "id" TEXT PRIMARY KEY,
        "windowStartedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "requestCount" INTEGER NOT NULL DEFAULT 1
      )
    `.then(() => undefined).catch((error) => {
      schemaReady = null;
      throw error;
    });
    schemaReady = schemaReady.then(() => sql`
      CREATE INDEX IF NOT EXISTS "PublicCertificateSearchRateLimit_windowStartedAt_idx"
      ON "PublicCertificateSearchRateLimit" ("windowStartedAt")
    `).then(() => undefined).catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
}

function toPublicCertificate(row: CertificateRow): PublicCertificate {
  const revokedAt = row.revokedAt ? new Date(row.revokedAt) : null;
  const trainingConfirmed =
    row.scheduledCourseId === row.courseId && Boolean(row.trainingCompletedAt);
  const trainingUnconfirmed =
    ["OWNER_EARLY_AUTHORIZED", "ADMIN_AUTHORIZED"].includes(row.issuanceMethod) &&
    !trainingConfirmed;

  return {
    status: revokedAt ? "REVOKED" : "VALID",
    ...(trainingUnconfirmed && !revokedAt ? { trainingCompletion: "UNCONFIRMED" } : {}),
    studentNumber: row.studentNumber,
    contentHash: row.contentHash,
    traineeName: row.traineeName,
    courseName: row.courseName,
    courseCode: row.courseCode,
    topics: row.topicsSnapshot,
    duration: row.durationSnapshot,
    issuedAt: new Date(row.issuedAt).toISOString(),
    trainerName: row.trainerNameSnapshot,
    trainerTitle: row.trainerTitleSnapshot,
    signerName: row.signerNameSnapshot ?? DIRECTOR_NAME,
    signerTitle: row.signerTitleSnapshot ?? DIRECTOR_TITLE,
    revokedAt: revokedAt?.toISOString() ?? null,
    revokedReason: row.revokedReason,
  };
}

const publicCertificateSelect = `
  c."id",
  c."issuanceMethod",
  c."courseId",
  c."studentNumber",
  c."contentHash",
  c."issuedAt",
  c."revokedAt",
  c."revokedReason",
  c."topicsSnapshot",
  c."durationSnapshot",
  c."trainerNameSnapshot",
  c."trainerTitleSnapshot",
  c."signerNameSnapshot",
  c."signerTitleSnapshot",
  t."fullName" AS "traineeName",
  ts."courseId" AS "scheduledCourseId",
  ts."completedAt" AS "trainingCompletedAt",
  co."name" AS "courseName",
  co."code" AS "courseCode"
`;

const publicCertificateJoins = `
  FROM "Certificate" c
  JOIN "Trainee" t ON t."id" = c."traineeId"
  JOIN "Course" co ON co."id" = c."courseId"
  LEFT JOIN "TrainingSchedule" ts ON ts."traineeId" = t."id"
`;

export async function getPublicCertificate(token: string): Promise<PublicCertificate | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const sql = getSql();
  const rows = await sql.query(
    `SELECT ${publicCertificateSelect} ${publicCertificateJoins} WHERE c."verificationToken" = $1 LIMIT 1`,
    [token],
  );
  const row = (rows as CertificateRow[])[0];
  return row ? toPublicCertificate(row) : null;
}

export async function getPublicCertificateById(id: string): Promise<PublicCertificate | null> {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return null;
  const sql = getSql();
  const rows = await sql.query(
    `SELECT ${publicCertificateSelect} ${publicCertificateJoins} WHERE c."id" = $1 LIMIT 1`,
    [id],
  );
  const row = (rows as CertificateRow[])[0];
  return row ? toPublicCertificate(row) : null;
}

export async function consumePublicCertificateSearch(ipAddress: string): Promise<boolean> {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters.");
  }

  const sql = getSql();
  await ensureRateLimitSchema(sql);
  const key = createHmac("sha256", secret).update(ipAddress).digest("hex");
  const now = new Date();
  const windowCutoff = new Date(now.getTime() - 60_000);
  const retentionCutoff = new Date(now.getTime() - 24 * 60 * 60_000);

  await sql`
    DELETE FROM "PublicCertificateSearchRateLimit"
    WHERE "windowStartedAt" < ${retentionCutoff}
  `;
  const rows = await sql`
    INSERT INTO "PublicCertificateSearchRateLimit"
      ("id", "windowStartedAt", "requestCount")
    VALUES (${key}, ${now}, 1)
    ON CONFLICT ("id") DO UPDATE SET
      "windowStartedAt" = CASE
        WHEN "PublicCertificateSearchRateLimit"."windowStartedAt" <= ${windowCutoff}
          THEN ${now}
        ELSE "PublicCertificateSearchRateLimit"."windowStartedAt"
      END,
      "requestCount" = CASE
        WHEN "PublicCertificateSearchRateLimit"."windowStartedAt" <= ${windowCutoff}
          THEN 1
        WHEN "PublicCertificateSearchRateLimit"."requestCount" <= 8
          THEN "PublicCertificateSearchRateLimit"."requestCount" + 1
        ELSE 9
      END
    RETURNING "requestCount"
  ` as RateLimitRow[];

  return (rows[0]?.requestCount ?? 9) <= 8;
}

export async function searchPublicCertificates(
  input: PublicCertificateSearchInput,
): Promise<PublicCertificateSearchHit[]> {
  const sql = getSql();
  const rows = input.type === "name"
    ? await sql`
        SELECT c."id", c."studentNumber",
          t."fullName" AS "traineeName", co."name" AS "courseName"
        FROM "Certificate" c
        JOIN "Trainee" t ON t."id" = c."traineeId"
        JOIN "Course" co ON co."id" = c."courseId"
        WHERE t."fullName" ILIKE ${`%${input.query}%`}
        ORDER BY c."issuedAt" DESC
        LIMIT 5
      `
    : await sql`
        SELECT c."id", c."studentNumber",
          t."fullName" AS "traineeName", co."name" AS "courseName"
        FROM "Certificate" c
        JOIN "Trainee" t ON t."id" = c."traineeId"
        JOIN "Course" co ON co."id" = c."courseId"
        WHERE c."studentNumber" = ${Number(input.query)}
        ORDER BY c."issuedAt" DESC
        LIMIT 1
      `;
  const secret = process.env.SESSION_SECRET ?? "";
  if (secret.length < 32) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters.");
  }

  return (rows as SearchRow[]).map((row) => ({
    selectionToken: createSearchSelectionToken(row.id, secret),
    traineeName: row.traineeName,
    courseName: row.courseName,
    certificateReference: `***${String(row.studentNumber).slice(-2)}`,
  }));
}
