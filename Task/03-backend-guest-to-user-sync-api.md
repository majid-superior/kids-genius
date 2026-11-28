# Task 03: Backend Guest-to-User Progress Sync API

- **Status:** `[x] Completed`
- **Depends On:** Task 02

## Objective
Allow a guest visitor who played quizzes before signing up (or signing in) to **automatically claim and merge their guest quiz history** into their registered `User` account so their scores appear on their Dashboard and Leaderboard.

## Files to Create / Modify
- Modify: `backend/src/controllers/userController.js`
- Modify: `backend/src/routes/userRoutes.js`

## Implementation Checklist
- [x] **Create `syncGuestProgress` controller (`POST /api/user/sync-guest`)** protected by `requireAuth`:
  - Accepts `{ visitorId, localAttempts }` where:
    - `visitorId` is the browser's anonymous ID.
    - `localAttempts` (optional array, capped at 25 items) acts as a fallback for any offline/unsaved guest rounds that did not get a server `attemptId` yet.
  - **Step 1 (Claim DB Guest Attempts):**
    - Run `prisma.quizAttempt.updateMany` where `visitorId = validVisitorId` and `userEmail = null`, setting `userEmail = req.user.email`.
  - **Step 2 (Import Unsaved Offline Guest Attempts, if any):**
    - For any valid item in `localAttempts` without a `serverSaved` flag, validate `score`, `totalQuestions`, `categorySlug`, `durationSec` and insert into `QuizAttempt` under `req.user.email` + `visitorId`.
  - **Step 3 (Link `DailyVisitor` rows):**
    - Run `prisma.dailyVisitor.updateMany` where `visitorId = validVisitorId` and `userEmail = null`, setting `userEmail = req.user.email`.
  - **Step 4 (Recompute Leaderboard Rank):**
    - Call `buildLeaderboard()` and return `{ syncedCount, rank, totalRankedPlayers }`.
- [x] **Register route** `router.post("/sync-guest", syncGuestProgress)` in `backend/src/routes/userRoutes.js`.

## Acceptance & Verification Criteria
1. Calling `POST /api/user/sync-guest` twice with the same `visitorId` is **idempotent** (second call claims `0` duplicate rows).
2. Attempts already owned by another `userEmail` are never overwritten (`where: { visitorId, userEmail: null }`).
3. Admin accounts (`role === "ADMIN"`) or invalid payloads are handled safely.
