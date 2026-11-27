# Technical Requirements Document (TRD)

## 1. All-in-One Netlify Stack
- **Frontend:** React 19, Vite 7, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, Heroicons.
- **Local Dev Emulation:** `@netlify/vite-plugin` (emulates Netlify Functions and local PostgreSQL inside `npm run dev`).
- **Backend API:** Netlify Functions v2 (`netlify/functions/*.mts`) using Web `Request` / `Response` and `config.path` (`/api/*`).
- **Database:** **Netlify Database** (`@netlify/database` managed PostgreSQL) with SQL migrations in `netlify/database/migrations/`.
- **Authentication:** PostgreSQL `users` table + `crypto.scrypt` password hashing + `HttpOnly` signed session cookie (`kg_session`).
- **Deployment:** Netlify (`netlify.toml` + `public/_redirects`), auto-applying DB migrations on deploy.

## 2. Project Structure
```text
kids-genius/
├── netlify/
│   ├── database/migrations/   # Auto-applied PostgreSQL schema & 100-question seed
│   └── functions/             # Serverless API endpoints (/api/auth/*, /api/quiz/*, /api/admin/*)
│       └── _lib/              # Shared DB & session auth helpers
├── public/
│   └── _redirects             # SPA fallback
├── src/
│   ├── context/               # AuthContext (current user, login, register, logout)
│   ├── components/            # Layout, Logo, Navigation, ProtectedRoute
│   └── pages/                 # Home, Quiz, Login, Register, Dashboard, Admin, About, Contact, NotFound
├── netlify.toml               # Netlify build, functions, and routing config
└── vite.config.js
```

## 3. API Endpoints
- `POST /api/auth/register` | `POST /api/auth/login` | `POST /api/auth/logout` | `GET /api/auth/me`
- `GET /api/quiz/questions` (10 random active questions) | `POST /api/quiz/attempts` | `GET /api/quiz/history`
- `GET /api/admin/stats` | `GET|POST /api/admin/questions` | `PUT|DELETE /api/admin/questions/:id`
- `GET /api/admin/users` | `PATCH /api/admin/users/:id/role`

## 4. Environment Variables
- `NETLIFY_DB_URL` — Automatically injected by Netlify Database (and locally by `@netlify/vite-plugin`).
- `AUTH_SECRET` — Secret key set in Netlify UI (`netlify env:set AUTH_SECRET <secret> --secret`) to sign session cookies.
