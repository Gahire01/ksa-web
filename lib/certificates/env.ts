function preferredSecret(value: string | undefined): string {
  return value?.trim() ?? "";
}

/** Secret for the short-lived certificate search selection token. */
export function selectionSecret(): string {
  const primary = preferredSecret(process.env.SESSION_SECRET);
  if (primary.length >= 32) return primary;
  return preferredSecret(process.env.GALLERY_SESSION_SECRET);
}

/** Connection string for the KSA certificate database (separate from the gallery DB). */
export function certificateDatabaseUrl(): string {
  return preferredSecret(process.env.KSA_DATABASE_URL);
}
