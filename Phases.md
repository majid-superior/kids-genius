# Project Phases

## Phase 1: Foundation & Layout (Completed)
- Initialize Vite + React + Tailwind CSS v4 project.
- Build shared `Layout`, `Logo`, desktop navigation, and mobile drawer menu.
- Set up React Router pages (`Home`, `About`, `Contact`, `Quiz`, `NotFound`).

## Phase 2: Core Quiz & Question Bank (Completed)
- Create 100-question bank (`src/assets/data.js`) with simple definitions.
- Implement Fisher-Yates random 10-question selection per quiz round.
- Build score calculation, wrong-answer review (mobile cards + desktop table), and quiz restart.

## Phase 3: Contact & Deployment (Completed)
- Add direct WhatsApp feedback form on `Contact` page.
- Add Netlify SPA routing rules (`public/_redirects`) and deploy live build.

## Phase 4: Categories & Progress (Planned)
- Add topic categories (Science, Animals, Geography, Math, Pakistan GK).
- Add visual progress bar during the quiz.
- Save best scores locally using `localStorage`.

## Phase 5: Gamification & Audio (Future)
- Add optional sound effects for right/wrong answers and quiz completion.
- Add difficulty levels (Easy / Medium / Hard) and achievement badges.
