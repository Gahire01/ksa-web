import type { ScanReference } from "@/lib/certificates/types";

const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const TRUSTED_ORIGINS = [
  "https://kigalisafetyacademy.com",
  "https://www.kigalisafetyacademy.com",
  "https://kigalisafetyaacademyportal.vercel.app",
  "https://ksa-rw.vercel.app",
];

/** Read a reference, never navigate to a QR destination. */
export function parseScanReference(raw: string, currentOrigin?: string): ScanReference | null {
  const value = raw.trim();
  if (value.length > 2048) return null;
  if (TOKEN.test(value)) return { type: "token", value };
  if (/^[1-9]\d{0,9}$/.test(value) && Number(value) <= 2147483647) return { type: "number", value };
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
    /* Untrusted URLs and malformed input are not references. */
  }
  return null;
}
