import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from "node:crypto";

const TOKEN_LIFETIME_MS = 10 * 60 * 1_000;
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function encryptionKey(secret: string): Buffer {
  return createHmac("sha256", secret)
    .update("ksa-public-certificate-search-selection:v1")
    .digest();
}

export function createSearchSelectionToken(
  certificateId: string,
  secret: string,
  now = Date.now(),
): string {
  if (secret.length < 32) throw new Error("Search selection signing is not configured.");
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(secret), iv);
  const payload = JSON.stringify({
    certificateId,
    expiresAt: now + TOKEN_LIFETIME_MS,
  });
  const encrypted = Buffer.concat([
    cipher.update(payload, "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString(
    "base64url",
  );
}

export function readSearchSelectionToken(
  token: string,
  secret: string,
  now = Date.now(),
): string | null {
  if (secret.length < 32 || !/^[A-Za-z0-9_-]{40,512}$/.test(token)) return null;

  try {
    const bytes = Buffer.from(token, "base64url");
    if (bytes.length <= IV_LENGTH + AUTH_TAG_LENGTH) return null;

    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey(secret),
      bytes.subarray(0, IV_LENGTH),
    );
    decipher.setAuthTag(
      bytes.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH),
    );
    const plaintext = Buffer.concat([
      decipher.update(bytes.subarray(IV_LENGTH + AUTH_TAG_LENGTH)),
      decipher.final(),
    ]).toString("utf8");
    const payload: unknown = JSON.parse(plaintext);
    if (
      typeof payload !== "object" ||
      payload === null ||
      !("certificateId" in payload) ||
      typeof payload.certificateId !== "string" ||
      !/^[A-Za-z0-9_-]{1,64}$/.test(payload.certificateId) ||
      !("expiresAt" in payload) ||
      typeof payload.expiresAt !== "number" ||
      !Number.isSafeInteger(payload.expiresAt) ||
      payload.expiresAt <= now ||
      payload.expiresAt > now + TOKEN_LIFETIME_MS
    ) {
      return null;
    }

    return payload.certificateId;
  } catch {
    return null;
  }
}
