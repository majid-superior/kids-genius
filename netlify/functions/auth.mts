import type { Config, Context } from "@netlify/functions";
import { getDb } from "../lib/db.mts";
import {
  type AuthUser,
  buildLogoutCookie,
  buildSessionCookie,
  createSessionToken,
  getCurrentUser,
  hashPassword,
  verifyPassword,
} from "../lib/session.mts";

interface DbUserRow extends AuthUser {
  password_hash: string;
}

export default async (req: Request, context: Context) => {
  const action = context.params.action;

  try {
    if (action === "me" && req.method === "GET") {
      const user = await getCurrentUser(req);
      return Response.json({ user });
    }

    if (action === "logout" && req.method === "POST") {
      return Response.json(
        { ok: true },
        { headers: { "Set-Cookie": buildLogoutCookie(req) } }
      );
    }

    if (action === "register" && req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      const name = String(body.name ?? "").trim();
      const email = String(body.email ?? "").trim().toLowerCase();
      const password = String(body.password ?? "");

      if (!name || name.length < 2) {
        return Response.json({ error: "Please enter your name (at least 2 characters)." }, { status: 400 });
      }
      if (!email || !email.includes("@")) {
        return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
      }
      if (password.length < 6) {
        return Response.json({ error: "Password must be at least 6 characters long." }, { status: 400 });
      }

      const db = getDb();
      const existing = await db.sql<{ id: number }>`
        SELECT id FROM users WHERE email = ${email} LIMIT 1
      `;
      if (existing.length > 0) {
        return Response.json({ error: "An account with this email already exists." }, { status: 409 });
      }

      // First registered user becomes admin if no admin exists yet
      const [{ admin_count }] = await db.sql<{ admin_count: number }>`
        SELECT COUNT(*)::int AS admin_count FROM users WHERE role = 'admin'
      `;
      const role = admin_count === 0 ? "admin" : "student";

      const passwordHash = await hashPassword(password);
      const [user] = await db.sql<AuthUser>`
        INSERT INTO users (name, email, password_hash, role)
        VALUES (${name}, ${email}, ${passwordHash}, ${role})
        RETURNING id, name, email, role, created_at
      `;

      const token = createSessionToken(user.id);
      return Response.json(
        { user },
        {
          status: 201,
          headers: { "Set-Cookie": buildSessionCookie(req, token) },
        }
      );
    }

    if (action === "login" && req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      const email = String(body.email ?? "").trim().toLowerCase();
      const password = String(body.password ?? "");

      if (!email || !password) {
        return Response.json({ error: "Email and password are required." }, { status: 400 });
      }

      const db = getDb();
      const [row] = await db.sql<DbUserRow>`
        SELECT id, name, email, password_hash, role, created_at
        FROM users
        WHERE email = ${email}
        LIMIT 1
      `;

      if (!row || !(await verifyPassword(password, row.password_hash))) {
        return Response.json({ error: "Invalid email or password." }, { status: 401 });
      }

      const user: AuthUser = {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
        created_at: row.created_at,
      };
      const token = createSessionToken(user.id);

      return Response.json(
        { user },
        { headers: { "Set-Cookie": buildSessionCookie(req, token) } }
      );
    }

    return Response.json({ error: "Not found" }, { status: 404 });
  } catch (err) {
    console.error("Auth API error:", err);
    return Response.json(
      { error: "Database or server error. Ensure local migrations are applied." },
      { status: 500 }
    );
  }
};

export const config: Config = {
  path: "/api/auth/:action",
};
