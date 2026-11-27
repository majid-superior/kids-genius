# Project Memories

Key architectural facts and gotchas for **Kids Genius**:

- **Full-Stack Architecture:** React 19 + Vite + Tailwind v4 frontend (`frontend/`) talking via `frontend/src/services/api.js` to a **Node.js + Express 5** REST API (`backend/`) backed by **PostgreSQL + Prisma 6 ORM**.
- **1-Indexed Answers (`1`–`4`):** The PostgreSQL `Question.ans` column and API payload use **1-based numbers (`1`–`4`)** matching `option1`–`option4`. Keep this convention consistent across DB, API, and Frontend.
- **Seed Source:** All 100 categorized questions live in `backend/prisma/questionsData.js` and are seeded idempotently via `backend/prisma/seed.js` (`npm run db:seed`); legacy `frontend/src/assets/data.js` has been retired.
- **Modern Web Patterns (`frontend/src/index.css`):**
  - Indeterminate `<progress class="loading-spinner">` handles busy state announcements, `forced-colors: active`, `prefers-reduced-motion: reduce`, and `mask-image` fallback when `background-clip: border-area` is unavailable.
  - `.wrong-answers-table-wrapper` uses a single semantic `<table>` with `@container (width < 700px)` stacked layout and sticky headers.
- **Tailwind CSS v4:** Uses `@tailwindcss/vite` in `frontend/vite.config.js` and `@import "tailwindcss";` in `frontend/src/index.css` (no `tailwind.config.js`).
- **Fixed Footer Spacing:** `Layout.jsx` uses a `fixed bottom-0` footer, so scrollable pages (`Home`, `Quiz` stages) include `pb-24` / `pb-30` so buttons aren't covered.
- **SPA Hosting & Env Vars:** Netlify needs `frontend/public/_redirects` (`/* /index.html 200`) and `VITE_API_URL` set in Netlify UI/CLI pointing to the deployed API URL.
