# Task 02: Backend Visitor, DAU & Guest Attempt Endpoints

- **Status:** `[x] Completed`
- **Depends On:** Task 01

## Objective
Build privacy-safe Express API endpoints to record **page visits / DAU** (for both guests and logged-in users) and **completed guest quiz attempts**, plus track `lastLoginAt` for registered users.

## Files to Create / Modify
- Create: `backend/src/lib/visitor.js`
- Create: `backend/src/controllers/analyticsController.js`
- Create: `backend/src/routes/analyticsRoutes.js`
- Modify: `backend/src/app.js`
- Modify: `backend/src/controllers/authController.js`
- Modify: `backend/src/controllers/userController.js`

## Implementation Checklist
- [x] **Add `visitorId` validator helper**:
  - Accept trimmed alphanumeric/hyphen/underscore strings of length `12`–`64` (e.g., UUID v4); reject invalid payloads with `400` (`{ success: false, message: "..." }`).
  - Never log or persist client IP addresses or User-Agent strings (`Rules.md` Kid-First Privacy).
- [x] **Create `POST /api/analytics/visit`** in `analyticsController.js`:
  - Accepts `{ visitorId, path }`.
  - Optionally inspects `Authorization: Bearer <token>` if present (non-blocking if missing/expired) to identify signed-in `USER` accounts (`userEmail`).
  - Computes current UTC date string `YYYY-MM-DD`.
  - Upserts `DailyVisitor` by `visitDate_visitorId`:
    - `create`: `pageViews: 1`, `lastPath`, `userEmail`
    - `update`: `pageViews: { increment: 1 }`, `lastPath`, and sets `userEmail` if authenticated.
  - If authenticated user is present, updates `User.lastLoginAt = new Date()`.
- [x] **Create `POST /api/analytics/guest-attempt`** in `analyticsController.js`:
  - Validates `visitorId`, `categorySlug`, `score` (`0..totalQuestions`), `totalQuestions` (`1..50`), and optional `durationSec` (`0..7200`).
  - Resolves `categoryId`, `topicName`, and `topicIcon` (same rules as `recordQuizAttempt`).
  - Creates a `QuizAttempt` with `userEmail: null` and `visitorId`.
  - Upserts `DailyVisitor` for `(todayUTC, visitorId)` incrementing `quizzesDone: { increment: 1 }`.
  - Returns guest summary stats for that `visitorId` (`quizzesPlayed`, `totalScore`, `bestScore`, `avgPercentage`).
- [x] **Update `authController.js` (`register` & `login`)**:
  - Set `lastLoginAt: new Date()` when a user registers or logs in.
- [x] **Update `userController.js` (`recordQuizAttempt`)**:
  - Accept optional `visitorId` in request body; store `visitorId` on `QuizAttempt` and upsert `DailyVisitor` (`quizzesDone: { increment: 1 }`, `userEmail: req.user.email`).
- [x] **Mount `/api/analytics`** in `backend/src/app.js`.

## Acceptance & Verification Criteria
1. All new endpoints follow `{ success: true, data: ... }` / `{ success: false, message: "..." }` conventions.
2. Invalid `visitorId`, `score`, or `totalQuestions` return `400` validation errors.
3. Syntax & module imports pass (`node --check` across backend controllers and routes).
