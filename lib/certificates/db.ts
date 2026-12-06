import { createHmac } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import type { PublicCertificate } from "@/lib/certificates/types";
import { certificateDatabaseUrl, selectionSecret } from "@/lib/certificates/env";
import { extractToken, looksLikeVerificationToken } from "@/lib/certificates/token";

type SqlClient = ReturnType<typeof neon>;

const DIRECTOR_NAME = "Fredson Niyoniringiye";
const DIRECTOR_TITLE = "Director";

let cachedClient: SqlClient | null = null;
let cachedUrl = "";
const memoryRateLimit = new Map<string, { startedAt: number; count: number }>();

export class CertificateServiceError extends Error {
  readonly configured: boolean;

  constructor(message: string, configured: boolean) {
    super(message);
    this.name = "CertificateServiceError";
    this.configured = configured;
  }
}

export function isCertificateDatabaseConfigured(): boolean {
  return Boolean(certificateDatabaseUrl());
}

function getSql(): SqlClient {
  const url = certificateDatabaseUrl();
  if (!url) {
    throw new CertificateServiceError(
      "Certificate verification is not configured yet. Add KSA_DATABASE_URL to the environment.",
      false,
    );
  }
  if (!cachedClient || cachedUrl !== url) {
    cachedClient = neon(url);
    cachedUrl = url;
  }
  return cachedClient;
}

interface CertificateDetailRow {
  studentNumber: number;
  contentHash: string;
  topicsSnapshot: string[] | null;
  durationSnapshot: string;
  trainerNameSnapshot: string;
  trainerTitleSnapshot: string;
  signerNameSnapshot: string | null;
  signerTitleSnapshot: string | null;
  issuanceMethod: string | null;
  courseId: string;
  issuedAt: string | Date;
  revokedAt: string | Date | null;
  revokedReason: string | null;
  traineeName: string;
  courseName: string;
  courseCode: string;
  scheduleCourseId: string | null;
  scheduleCompletedAt: string | Date | null;
}

interface CertificateSearchRow {
  id: string;
  studentNumber: number;
  traineeName: string;
  courseName: string;
}

interface RateLimitRow {
  requestCount: number;
}

function toIso(value: string | Date | null): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * Public projection copied from the KSA portal: only what an employer needs to
 * check a certificate. No email, phone, internal id, or trainee number.
 */
function toPublicCertificate(row: CertificateDetailRow): PublicCertificate {
  const status = row.revokedAt ? "REVOKED" : "VALID";
  const trainingUnconfirmed =
    ["OWNER_EARLY_AUTHORIZED", "ADMIN_AUTHORIZED"].includes(row.issuanceMethod ?? "") &&
    !(row.scheduleCourseId === row.courseId && row.scheduleCompletedAt);

  return {
    ...(trainingUnconfirmed && status === "VALID" ? { trainingCompletion: "UNCONFIRMED" as const } : {}),
    status,
    studentNumber: row.studentNumber,
    contentHash: row.contentHash,
    traineeName: row.traineeName,
    courseName: row.courseName,
    courseCode: row.courseCode,
    topics: Array.isArray(row.topicsSnapshot) ? row.topicsSnapshot : [],
    duration: row.durationSnapshot,
    issuedAt: toIso(row.issuedAt) ?? "",
    trainerName: row.trainerNameSnapshot,
    trainerTitle: row.trainerTitleSnapshot,
    signerName: row.signerNameSnapshot ?? DIRECTOR_NAME,
    signerTitle: row.signerTitleSnapshot ?? DIRECTOR_TITLE,
    revokedAt: toIso(row.revokedAt),
    revokedReason: row.revokedReason,
  };
}

export async function getPublicCertificate(token: string): Promise<PublicCertificate | null> {
  const candidate = extractToken(token);
  if (!looksLikeVerificationToken(candidate)) return null;

  const sql = getSql();
  const rows = (await sql`
    SELECT
      c."studentNumber", c."contentHash", c."topicsSnapshot", c."durationSnapshot",
      c."trainerNameSnapshot", c."trainerTitleSnapshot",
      c."signerNameSnapshot", c."signerTitleSnapshot",
      c."issuanceMethod", c."courseId", c."issuedAt", c."revokedAt", c."revokedReason",
      t."fullName" AS "traineeName",
      co."name" AS "courseName", co."code" AS "courseCode",
      ts."courseId" AS "scheduleCourseId", ts."completedAt" AS "scheduleCompletedAt"
    FROM "Certificate" c
    JOIN "Trainee" t ON t."id" = c."traineeId"
    JOIN "Course" co ON co."id" = c."courseId"
    LEFT JOIN "TrainingSchedule" ts ON ts."traineeId" = t."id"
    WHERE c."verificationToken" = ${candidate}
    LIMIT 1
  `) as CertificateDetailRow[];

  return rows[0] ? toPublicCertificate(rows[0]) : null;
}

/** Server-only selection after validating the short-lived encrypted search token. */
export async function getPublicCertificateById(id: string): Promise<PublicCertificate | null> {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return null;

  const sql = getSql();
  const rows = (await sql`
    SELECT
      c."studentNumber", c."contentHash", c."topicsSnapshot", c."durationSnapshot",
      c."trainerNameSnapshot", c."trainerTitleSnapshot",
      c."signerNameSnapshot", c."signerTitleSnapshot",
      c."issuanceMethod", c."courseId", c."issuedAt", c."revokedAt", c."revokedReason",
      t."fullName" AS "traineeName",
      co."name" AS "courseName", co."code" AS "courseCode",
      ts."courseId" AS "scheduleCourseId", ts."completedAt" AS "scheduleCompletedAt"
    FROM "Certificate" c
    JOIN "Trainee" t ON t."id" = c."traineeId"
    JOIN "Course" co ON co."id" = c."courseId"
    LEFT JOIN "TrainingSchedule" ts ON ts."traineeId" = t."id"
    WHERE c."id" = ${id}
    LIMIT 1
  `) as CertificateDetailRow[];

  return rows[0] ? toPublicCertificate(rows[0]) : null;
}

export async function searchCertificates(
  type: "name" | "number",
  query: string,
): Promise<CertificateSearchRow[]> {
  const sql = getSql();

  if (type === "name") {
    return (await sql`
      SELECT c."id", c."studentNumber",
             t."fullName" AS "traineeName",
             co."name" AS "courseName"
      FROM "Certificate" c
      JOIN "Trainee" t ON t."id" = c."traineeId"
      JOIN "Course" co ON co."id" = c."courseId"
      WHERE t."fullName" ILIKE ${`%${query}%`}
      ORDER BY c."issuedAt" DESC
      LIMIT 5
    `) as CertificateSearchRow[];
  }

  return (await sql`
    SELECT c."id", c."studentNumber",
           t."fullName" AS "traineeName",
           co."name" AS "courseName"
    FROM "Certificate" c
    JOIN "Trainee" t ON t."id" = c."traineeId"
    JOIN "Course" co ON co."id" = c."courseId"
    WHERE c."studentNumber" = ${Number(query)}
    LIMIT 1
  `) as CertificateSearchRow[];
}

const WINDOW_MS = 60_000;
const RETENTION_MS = 24 * 60 * 60 * 1_000;
const MAX_SEARCHES_PER_WINDOW = 8;

/**
 * Counts public searches in a shared database bucket so limits apply across
 * serverless instances. Only a keyed fingerprint of the client IP is stored.
 * Falls back to a per-instance counter if the rate-limit table is unavailable.
 */
export async function consumePublicCertificateSearch(ipAddress: string): Promise<boolean> {
  const secret = selectionSecret();
  if (!secret || secret.length < 32) return true;

  const key = createHmac("sha256", secret).update(ipAddress).digest("hex");

  try {
    const sql = getSql();
    const now = Date.now();
    const windowCutoff = new Date(now - WINDOW_MS).toISOString();
    const retentionCutoff = new Date(now - RETENTION_MS).toISOString();
    const nowIso = new Date(now).toISOString();

    await sql`
      DELETE FROM "PublicCertificateSearchRateLimit"
      WHERE "windowStartedAt" < ${retentionCutoff}
    `;

    const rows = (await sql`
      INSERT INTO "PublicCertificateSearchRateLimit"
        ("id", "windowStartedAt", "requestCount")
      VALUES (${key}, ${nowIso}, 1)
      ON CONFLICT ("id") DO UPDATE SET
        "windowStartedAt" = CASE
          WHEN "PublicCertificateSearchRateLimit"."windowStartedAt" <= ${windowCutoff}
            THEN ${nowIso}
          ELSE "PublicCertificateSearchRateLimit"."windowStartedAt"
        END,
        "requestCount" = CASE
          WHEN "PublicCertificateSearchRateLimit"."windowStartedAt" <= ${windowCutoff}
            THEN 1
          WHEN "PublicCertificateSearchRateLimit"."requestCount" <= ${MAX_SEARCHES_PER_WINDOW}
            THEN "PublicCertificateSearchRateLimit"."requestCount" + 1
          ELSE ${MAX_SEARCHES_PER_WINDOW + 1}
        END
      RETURNING "requestCount"
    `) as RateLimitRow[];

    return (rows[0]?.requestCount ?? MAX_SEARCHES_PER_WINDOW + 1) <= MAX_SEARCHES_PER_WINDOW;
  } catch (error) {
    console.error("[verify] shared search rate limit unavailable, using memory fallback", error);

    const now = Date.now();
    const entry = memoryRateLimit.get(key);
    if (!entry || now - entry.startedAt > WINDOW_MS) {
      memoryRateLimit.set(key, { startedAt: now, count: 1 });
      return true;
    }
    entry.count += 1;
    if (memoryRateLimit.size > 5000) {
      for (const [entryKey, value] of memoryRateLimit) {
        if (now - value.startedAt > RETENTION_MS) memoryRateLimit.delete(entryKey);
      }
    }
    return entry.count <= MAX_SEARCHES_PER_WINDOW;
  }
}
