import { randomBytes, scryptSync, timingSafeEqual, createHmac } from "node:crypto";

export const SOLE_ADMIN_EMAIL = "majid.superior@gmail.com";

const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

function getJwtSecret() {
  return (
    process.env.JWT_SECRET ||
    "kids-genius-dev-jwt-secret-change-in-production-2026"
  );
}

export function normalizeEmail(rawEmail) {
  return String(rawEmail || "")
    .trim()
    .toLowerCase();
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(String(password), salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== "string") return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexHash] = parts;
  const expected = Buffer.from(hexHash, "hex");
  const actual = scryptSync(String(password), salt, 64);
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

function toBase64Url(input) {
  return Buffer.from(input).toString("base64url");
}

export function signToken({ email, role }) {
  const header = toBase64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const payload = toBase64Url(
    JSON.stringify({
      sub: email,
      role,
      iat: now,
      exp: now + TOKEN_TTL_SECONDS,
    })
  );
  const unsigned = `${header}.${payload}`;
  const signature = createHmac("sha256", getJwtSecret())
    .update(unsigned)
    .digest("base64url");
  return `${unsigned}.${signature}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const unsigned = `${header}.${payload}`;
  const expectedSig = createHmac("sha256", getJwtSecret())
    .update(unsigned)
    .digest();
  let actualSig;
  try {
    actualSig = Buffer.from(signature, "base64url");
  } catch {
    return null;
  }
  if (
    expectedSig.length !== actualSig.length ||
    !timingSafeEqual(expectedSig, actualSig)
  ) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const now = Math.floor(Date.now() / 1000);
    if (!decoded?.sub || typeof decoded.exp !== "number" || decoded.exp <= now) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}
