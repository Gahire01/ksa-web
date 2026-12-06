/** A 32-byte token in base64url is exactly 43 characters. */
const TOKEN_SHAPE = /^[A-Za-z0-9_-]{43}$/;

export function looksLikeVerificationToken(value: string): boolean {
  return TOKEN_SHAPE.test(value.trim());
}

/**
 * Pulls a bare token out of whatever the user pasted: a bare token, a full
 * verification link, or a link trailing a stray period.
 */
export function extractToken(input: string): string {
  const trimmed = input.trim();
  const fromUrl = trimmed.match(/\/verify\/([A-Za-z0-9_-]+)/);
  return (fromUrl ? fromUrl[1] : trimmed).trim();
}
