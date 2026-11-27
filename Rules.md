# Project Rules

## 1. Kid-First Content & Privacy
- All questions, options, and explanations must be **age-appropriate (6–12 years)**, accurate, and encouraging.
- Never collect personal data from kids or add third-party ad/tracking scripts.

## 2. Frontend Rules
- Use functional React components, Hooks, and Tailwind CSS v4 utility classes.
- Centralize all backend calls in a dedicated API helper (`src/services/api.js`) using `import.meta.env.VITE_API_URL`.
- Every API-driven screen **must** handle `loading`, `error` (with a Retry button), and `empty` states gracefully.
- Keep tap targets large and text readable (`text-xl` to `text-4xl`) across mobile and desktop.

## 3. Backend Rules (Node.js + Express)
- Keep routes thin: put business/database logic inside controllers.
- Validate query parameters (`limit` capped between `1` and `50`, valid `category` slug).
- Return consistent JSON responses:
  - Success: `{ success: true, data: ... }`
  - Error: `{ success: false, message: "..." }`
- Restrict CORS to the configured `CORS_ORIGIN`.

## 4. Database Rules (PostgreSQL + Prisma)
- Track all schema changes with `npx prisma migrate dev` — never edit production tables manually.
- `ans` must always be an integer between `1` and `4` matching `option1`–`option4`.
- Keep `prisma/seed.js` **idempotent** (`upsert`) so running it multiple times does not duplicate categories or questions.

## 5. Git & Security Rules
- Never commit `.env` files or database credentials; commit `.env.example` templates instead.
- Run `npm run lint` and verify both frontend build and API health before pushing.
