export type CertificateSearchInput =
  | { ok: true; type: "name" | "number"; query: string }
  | { ok: false; error: string };

/**
 * Mirrors the KSA portal's search validation rules: a holder name of 3–100
 * characters (letters, numbers, spaces, apostrophes, hyphens) or a numeric
 * certificate number of at most ten digits.
 */
export function parseCertificateSearch(value: unknown): CertificateSearchInput {
  if (typeof value !== "object" || value === null) {
    return { ok: false, error: "Enter a certificate number or holder name." };
  }

  const record = value as Record<string, unknown>;
  const type = record.type;
  const raw = record.query;

  if (type === "name") {
    if (typeof raw !== "string") {
      return { ok: false, error: "Enter at least three letters or numbers." };
    }
    const trimmed = raw.trim();
    if (trimmed.length < 3) {
      return { ok: false, error: "Enter at least three letters or numbers." };
    }
    if (trimmed.length > 100) {
      return { ok: false, error: "Search is limited to 100 characters." };
    }
    if (!/^[\p{L}\p{M}\p{N}\s.'’\-]+$/u.test(trimmed)) {
      return { ok: false, error: "Use letters, numbers, spaces, apostrophes, or hyphens." };
    }
    const normalized = trimmed.replace(/\s+/g, " ");
    if ((normalized.match(/[\p{L}\p{N}]/gu) ?? []).length < 3) {
      return { ok: false, error: "Enter at least three letters or numbers." };
    }
    return { ok: true, type: "name", query: normalized };
  }

  if (type === "number") {
    if (typeof raw !== "string") {
      return { ok: false, error: "Enter a valid certificate number." };
    }
    const trimmed = raw.trim();
    if (!/^\d{1,10}$/.test(trimmed) || Number(trimmed) > 2_147_483_647) {
      return { ok: false, error: "Enter a valid certificate number." };
    }
    return { ok: true, type: "number", query: trimmed };
  }

  return { ok: false, error: "Enter a certificate number or holder name." };
}

export function limitedCertificateReference(studentNumber: number): string {
  return `***${String(studentNumber).slice(-2)}`;
}
