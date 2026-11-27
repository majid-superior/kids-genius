# Project Memories

Key facts, architecture decisions, and gotchas for **Kids Genius (All-in-One Netlify Stack)**:

- **Netlify Database Auto-Provisioning:** `@netlify/database` **must** stay in `dependencies` in `package.json`; Netlify uses its presence to provision PostgreSQL and apply `netlify/database/migrations/` on deploy.
- **Env Variable Name:** `@netlify/database` reads `NETLIFY_DB_URL` (not `NETLIFY_DATABASE_URL`). Locally, `@netlify/vite-plugin` provides an embedded Postgres database automatically in `.netlify/` during `npm run dev`.
- **Local Migrations:** Hosted deploys apply migrations automatically, but locally you must run `npx netlify database migrations apply` after adding a new `.sql` file. Never edit or delete an applied migration.
- **First User = Admin Bootstrap:** When registering via `/api/auth/register`, if no `admin` exists yet in `users`, the first account is automatically granted `role = 'admin'`. Admins can promote/demote other users from `/admin`.
- **Session Auth:** Uses `HttpOnly` signed cookies (`kg_session`) rather than `localStorage` tokens, keeping sessions safe from XSS and working identically in local dev (`npm run dev`) and Netlify production. Set `AUTH_SECRET` in Netlify Environment Variables for production.
- **1-Indexed Answers:** `questions.ans` is `1`–`4` matching `option1`–`option4`.
- **Fallback Resilience:** `Quiz.jsx` fetches questions from `/api/quiz/questions` (PostgreSQL) and gracefully falls back to `src/assets/data.js` if the local database hasn't had migrations applied yet.
