import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "ksa_gallery_admin";
const SESSION_SECONDS = 60 * 60 * 8;

function configuredPassword() {
  return process.env.GALLERY_ADMIN_PASSWORD ?? "";
}

function sessionSecret() {
  return process.env.GALLERY_SESSION_SECRET ?? "";
}

export function isGalleryAuthConfigured() {
  return Boolean(configuredPassword() && sessionSecret());
}

function digest(value: string) {
  return createHmac("sha256", sessionSecret()).update(value).digest();
}

export function checkGalleryPassword(candidate: string) {
  if (!isGalleryAuthConfigured()) return false;
  const supplied = digest(candidate);
  const expected = digest(configuredPassword());
  return timingSafeEqual(supplied, expected);
}

function createToken() {
  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  const signature = createHmac("sha256", sessionSecret()).update(expires).digest("base64url");
  return `${expires}.${signature}`;
}

function verifyToken(token: string) {
  if (!isGalleryAuthConfigured()) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature) return false;
  const expiresAt = Number(expires);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return false;

  const supplied = Buffer.from(signature, "base64url");
  const expected = Buffer.from(
    createHmac("sha256", sessionSecret()).update(expires).digest("base64url"),
    "base64url",
  );
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export async function isGalleryAdmin() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  return token ? verifyToken(token) : false;
}

export async function startGalleryAdminSession() {
  const store = await cookies();
  store.set(COOKIE_NAME, createToken(), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function endGalleryAdminSession() {
  const store = await cookies();
  store.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
