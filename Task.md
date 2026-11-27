# Project Tasks

## Completed
- [x] Vite + React 19 + Tailwind CSS v4 + React Router SPA
- [x] Project documentation (`PRD`, `TRD`, `Rules`, `Phases`, `Design`, `Schema`, `Task`, `Memories`)
- [x] Install `@netlify/database`, `@netlify/functions`, and `@netlify/vite-plugin`
- [x] Configure `netlify.toml` and `vite.config.js`
- [x] Create PostgreSQL schema migration (`users`, `questions`, `quiz_attempts`)
- [x] Create seed migration importing all 100 questions into PostgreSQL with categories
- [x] Build Netlify Functions for Auth (`/api/auth/*`), Quiz (`/api/quiz/*`), and Admin (`/api/admin/*`)
- [x] Build `AuthContext`, `Login`, `Register`, and role-based `ProtectedRoute`
- [x] Upgrade `Quiz` page to fetch from PostgreSQL, filter by category, and save user scores
- [x] Build Student `Dashboard` (`/dashboard`) for score history and missed-question review
- [x] Build `Admin` Dashboard (`/admin`) for stats, question CRUD, and user role management

## Next Steps (Deployment)
- [ ] Link repository to Netlify (`netlify init` or connect GitHub repo in Netlify UI)
- [ ] Set `AUTH_SECRET` in Netlify Environment Variables (`netlify env:set AUTH_SECRET <random-secret> --secret`)
- [ ] Deploy to Netlify (auto-provisions Netlify Database PostgreSQL and applies migrations)
- [ ] Register the first account on the live site to claim `admin` access
