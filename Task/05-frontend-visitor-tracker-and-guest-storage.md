# Task 05: Frontend Visitor Tracker & Guest Storage Service

- **Status:** `[x] Completed`
- **Depends On:** Task 02, Task 03

## Objective
Create the centralized frontend utilities for **anonymous `visitorId` generation**, **local guest quiz progress & mid-quiz reload recovery**, **API client functions**, and **automatic route page-view tracking**.

## Files to Create / Modify
- Create: `frontend/src/services/guestStorage.js`
- Modify: `frontend/src/services/api.js`
- Modify: `frontend/src/components/Layout/Layout.jsx`

## Implementation Checklist
- [x] **Create `frontend/src/services/guestStorage.js`**:
  - `getOrCreateVisitorId()`: generates a UUID via `crypto.randomUUID()` (with safe fallback) and persists in `localStorage` under `kids_genius_visitor_id`.
  - `getGuestAttempts()` / `addGuestAttempt(attempt)` / `markGuestAttemptServerSaved()` / `clearGuestAttempts()`:
    - Stores up to `50` guest quiz rounds in `localStorage` (`kids_genius_guest_attempts`) with `{ localId, categorySlug, topicName, topicIcon, score, totalQuestions, percentage, durationSec, createdAt, serverSaved }`.
  - `getGuestStats()`: computes `{ quizzesPlayed, unsyncedCount, totalScore, totalQuestions, bestScore, avgPercentage }` from stored guest rounds.
  - `saveActiveQuizSession(session)` / `loadActiveQuizSession()` / `clearActiveQuizSession()`:
    - Persists in-progress quiz state (`selectedCategory`, `quizQuestions`, `currentQuestion`, `score`, `wrongAnswers`, `startedAt`) in `sessionStorage` (`kids_genius_active_quiz`) so refreshing `/quiz` mid-round doesn't wipe progress.
- [x] **Add API client functions in `frontend/src/services/api.js`**:
  - `trackVisitApi({ visitorId, path })` -> `POST /api/analytics/visit` (attaches auth token automatically if present).
  - `recordGuestQuizAttemptApi({ visitorId, categorySlug, score, totalQuestions, durationSec })` -> `POST /api/analytics/guest-attempt`.
  - `syncGuestProgressApi({ visitorId, localAttempts })` -> `POST /api/user/sync-guest` (`auth: true`).
  - Update `recordQuizAttempt(...)` to also pass `visitorId: getOrCreateVisitorId()`.
- [x] **Wire non-blocking route visit tracking in `Layout.jsx`**:
  - On `useLocation().pathname` change, call `trackVisitApi({ visitorId, path: location.pathname })` silently in the background (deduplicated against React 19 `StrictMode` double-effect mount for the same path).

## Acceptance & Verification Criteria
1. Visiting any route sends a single non-blocking `POST /api/analytics/visit` per route change (even in React `StrictMode`) and never blocks UI rendering if offline.
2. `guestStorage.js` handles `localStorage` / `sessionStorage` errors (private browsing / quota exceeded) gracefully without throwing.
