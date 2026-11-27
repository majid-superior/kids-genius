# Project Rules

## 1. Security & Secrets
- **Never** expose secrets in `VITE_*` variables or `netlify.toml`. Read runtime secrets in functions via `Netlify.env.get()`.
- Always parameterize SQL queries using `db.sql\`...\`` from `@netlify/database` — never interpolate user input into raw SQL.
- Hash passwords with `scrypt` + random salt; store session tokens in `HttpOnly`, `SameSite=Lax` cookies.
- Enforce `role === 'admin'` on the server inside every `/api/admin/*` Netlify Function (never rely on frontend checks alone).

## 2. Netlify Database Migration Rules
- Keep all schema and seed changes in `netlify/database/migrations/<timestamp>_<slug>.sql`.
- **Never** edit, rename, or delete an already-applied migration — always create a new migration file.
- Locally, apply new migrations with `npx netlify database migrations apply`.

## 3. Netlify Functions Rules
- Write v2 ES module handlers (`.mts`) exporting `default async (req: Request, context: Context) => Response` and `export const config: Config = { path: ... }`.
- Keep shared helpers inside `netlify/functions/_lib/` (or outside top-level function entry names) so they aren't deployed as standalone endpoints.

## 4. Frontend & Kid-Friendly UX
- Maintain large, readable typography, high contrast, and mobile-friendly layouts.
- Use accessible HTML `<form>` semantics (`<label>`, `autocomplete`, native `<dialog>` for confirmations).
- Keep guest quiz play open so kids can play immediately even without an account.
