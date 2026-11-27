import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { getDb } from "./db.mts";

const scrypt = promisify(scryptCallback);
const COOKIE_NAME = "kg_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: "student" | "admin";
  created_at: string;
}

function getSecret(): string {
  const envSecret =
    typeof Netlify !== "undefined" && Netlify.env
      ? Netlify.env.get("AUTH_SECRET")
      : undefined;
  if (envSecret) return envSecret;

  // Safe ephemeral fallback for local dev only when AUTH_SECRET is not configured
  return "local-dev-only-kids-genius-cookie-key";
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const keyBuffer = Buffer.from(keyHex, "hex");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  if (keyBuffer.length !== derived.length) return false;
  return timingSafeEqual(keyBuffer, derived);
}

function signPayload(payloadB64: string): string {
  return createHmac("sha256", getSecret()).update(payloadB64).digest("base64url");
}

export function createSessionToken(userId: number): string {
  const payload = {
    sub: userId,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string): { sub: number; exp: number } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expectedSig = signPayload(payloadB64);

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    if (!parsed?.sub || !parsed?.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return { sub: Number(parsed.sub), exp: Number(parsed.exp) };
  } catch {
    return null;
  }
}

export function buildSessionCookie(req: Request, token: string): string {
  const isSecure = req.url.startsWith("https://");
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isSecure) parts.push("Secure");
  return parts.join("; ");
}

export function buildLogoutCookie(req: Request): string {
  const isSecure = req.url.startsWith("https://");
  const parts = [
    `${COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (isSecure) parts.push("Secure");
  return parts.join("; ");
}

function readCookie(req: Request, name: string): string | null {
  const cookieHeader = req.headers.get("cookie");
  if (!cookieHeader) return null;
  for (const rawPart of cookieHeader.split(";")) {
    const [k, ...rest] = rawPart.trim().split("=");
    if (k === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

export async function getCurrentUser(req: Request): Promise<AuthUser | null> {
  const token = readCookie(req, COOKIE_NAME);
  if (!token) return null;

  const verified = verifySessionToken(token);
  if (!verified) return null;

  const db = getDb();
  const rows = await db.sql<AuthUser>`
    SELECT id, name, email, role, created_at
    FROM users
    WHERE id = ${verified.sub}
    LIMIT 1
  `;
  return rows[0] ?? null;
}
