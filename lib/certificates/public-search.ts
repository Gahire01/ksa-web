export type PublicCertificateSearchInput =
  | { type: "name"; query: string }
  | { type: "number"; query: string };

export interface PublicCertificateSearchHit {
  selectionToken: string;
  traineeName: string;
  courseName: string;
  certificateReference: string;
}

export function parsePublicCertificateSearch(
  value: unknown,
):
  | { success: true; data: PublicCertificateSearchInput }
  | { success: false; error: string } {
  if (typeof value !== "object" || value === null || !("type" in value) || !("query" in value)) {
    return { success: false, error: "Enter a certificate number or holder name." };
  }
  const { type, query } = value as { type: unknown; query: unknown };
  if (typeof query !== "string") {
    return { success: false, error: "Enter a valid search." };
  }
  const normalized = query.trim().replace(/\s+/g, " ");
  if (type === "number") {
    if (!/^\d{1,10}$/.test(normalized) || Number(normalized) > 2_147_483_647) {
      return { success: false, error: "Enter a valid certificate number." };
    }
    return { success: true, data: { type, query: normalized } };
  }
  if (type === "name") {
    if (
      normalized.length < 3 ||
      normalized.length > 100 ||
      !/^[\p{L}\p{M}\p{N}\s.'’\-]+$/u.test(normalized) ||
      (normalized.match(/[\p{L}\p{N}]/gu) ?? []).length < 3
    ) {
      return {
        success: false,
        error: "Enter at least three letters or numbers. Use only letters, numbers, spaces, apostrophes, or hyphens.",
      };
    }
    return { success: true, data: { type, query: normalized } };
  }
  return { success: false, error: "Choose a certificate number or holder name." };
}
