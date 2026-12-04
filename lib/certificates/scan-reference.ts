export type ScanReference = { type: "token" | "number"; value: string };

const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const TRUSTED_ORIGINS = [
  "https://kigalisafetyaacademyportal.vercel.app",
  "https://ksa-rw.vercel.app",
];

export function parseScanReference(raw: string, currentOrigin?: string): ScanReference | null {
  const value = raw.trim();
  if (value.length > 2048) return null;
  if (TOKEN.test(value)) return { type: "token", value };
  if (/^[1-9]\d{0,9}$/.test(value) && Number(value) <= 2_147_483_647) {
    return { type: "number", value };
  }
  try {
    const url = new URL(value);
    const origins = new Set([...TRUSTED_ORIGINS, ...(currentOrigin ? [currentOrigin] : [])]);
    if (!origins.has(url.origin) || url.username || url.password || url.hash) return null;
    const match = /^\/verify\/([A-Za-z0-9_-]{43})\/?$/.exec(url.pathname);
    if (match && !url.search) return { type: "token", value: match[1] };
    if (url.pathname === "/verify" && [...url.searchParams.keys()].length === 1) {
      const token = url.searchParams.get("token") ?? "";
      if (TOKEN.test(token)) return { type: "token", value: token };
    }
  } catch {
    return null;
  }
  return null;
}
