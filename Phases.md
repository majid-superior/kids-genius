# Project Phases

## Phase 1–3: Static Quiz App Foundation (Completed)
- Vite + React 19 + Tailwind CSS v4 + React Router setup.
- 100 general-knowledge questions, Fisher-Yates quiz flow, WhatsApp contact, and Netlify SPA setup.

## Phase 4: All-in-One Netlify Backend & PostgreSQL (Current)
- Add `@netlify/database`, `@netlify/functions`, and `@netlify/vite-plugin`.
- Create PostgreSQL schema (`users`, `questions`, `quiz_attempts`) and seed all 100 questions via SQL migrations.
- Build serverless API endpoints for authentication, quiz rounds, score saving, and admin management.

## Phase 5: User Login, Student History & Admin Dashboard (Current)
- Add Login & Register pages with `AuthContext` and protected routes.
- Build Student Dashboard (`/dashboard`) for personal high scores and past quiz attempts.
- Build Admin Dashboard (`/admin`) with platform stats, question CRUD + category filters, and user role management.

## Phase 6: Future Enhancements (Next)
- Timed challenge mode, sound effects, and printable classroom progress reports.
