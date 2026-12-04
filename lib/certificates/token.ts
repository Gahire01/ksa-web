const TOKEN_SHAPE = /^[A-Za-z0-9_-]{43}$/;

export function looksLikeVerificationToken(value: string) {
  return TOKEN_SHAPE.test(value.trim());
}

export function extractToken(input: string) {
  const value = input.trim();
  const fromUrl = value.match(/\/verify\/([A-Za-z0-9_-]+)/);
  return (fromUrl?.[1] ?? value).trim();
}
