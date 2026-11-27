# Project Tasks

## Completed (Phase 1 — Static Frontend)
- [x] Set up Vite + React 19 + Tailwind CSS v4 frontend
- [x] Build `Layout`, `Logo`, and responsive `Navigation`
- [x] Create `Home`, `About`, `Contact` (WhatsApp), and `NotFound` pages
- [x] Build initial `Quiz` flow and 100 static questions
- [x] Configure Netlify SPA redirects (`frontend/public/_redirects`)

## Database Tasks (Phase 2 — PostgreSQL + Prisma)
- [x] Restructure project into `frontend/` and `backend/` folders
- [x] Initialize Prisma (`backend/prisma/schema.prisma`) with PostgreSQL connection & generate Prisma Client
- [x] Define `Category` and `Question` models and generate initial SQL migration (`20261127000000_init`)
- [x] Write `prisma/seed.js` & `prisma/questionsData.js` categorizing 100 unique questions
- [ ] Set PostgreSQL credentials in `backend/.env` and run `npm run db:migrate` + `npm run db:seed`

## Backend Tasks (Phase 3 — Node.js + Express)
- [x] Install Express dependencies (`express`, `cors`) in `backend/`
- [x] Create `/api/health` endpoint (`backend/src/app.js`)
- [x] Create `GET /api/categories` endpoint with question counts (`categoryController.js`)
- [x] Create `GET /api/questions` endpoint with random shuffle + `category` & `limit` validation (`questionController.js`)
- [x] Add query validation, 404 handler, and central error middleware (`errorHandler.js`)

## Frontend Tasks (Phase 4 — React Integration)
- [x] Add `frontend/.env` (`VITE_API_URL`) and `frontend/src/services/api.js`
- [x] Add Category Picker UI on `/quiz` before starting a round
- [x] Update `Quiz.jsx` to fetch questions from `GET /api/questions`
- [x] Add loading state and "Try Again" error state in `Quiz.jsx`
- [x] Add "Quiz" link to top `Navigation` and remove retired static `data.js`
