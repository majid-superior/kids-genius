# Task 01: Database Schema & Migration (`DailyVisitor` & Guest `QuizAttempt`)

- **Status:** `[x] Completed`
- **Depends On:** None

## Objective
Extend the PostgreSQL + Prisma schema so the database can store anonymous **guest quiz attempts**, **daily visitor / DAU records**, and **registered user last-active timestamps** without breaking any existing user or leaderboard queries.

## Files to Create / Modify
- Modify: `backend/prisma/schema.prisma`
- Create: `backend/prisma/migrations/20261129000000_guest_progress_and_visitor_analytics/migration.sql`
- Modify: `backend/src/lib/leaderboard.js`
- Modify: `backend/src/controllers/adminController.js` (`listUsers` groupBy filter)

## Implementation Checklist
- [x] **Update `User` model** in `backend/prisma/schema.prisma`:
  - Add `lastLoginAt DateTime?`
  - Add relation `dailyVisits DailyVisitor[]`
- [x] **Update `QuizAttempt` model** in `backend/prisma/schema.prisma`:
  - Change `userEmail` from `String` to `String?` (nullable so guest attempts can be stored before registration).
  - Change `user` relation to optional (`User?`).
  - Add `visitorId String?` for anonymous guest tracking and later account claiming.
  - Add indexes `@@index([visitorId, createdAt])` and `@@index([createdAt])`.
- [x] **Add `DailyVisitor` model** in `backend/prisma/schema.prisma`:
  - Fields:
    - `id Int @id @default(autoincrement())`
    - `visitDate String` (UTC date `YYYY-MM-DD`)
    - `visitorId String` (anonymous UUID)
    - `userEmail String?` (optional relation to `User.email`, `onDelete: Restrict`)
    - `pageViews Int @default(1)`
    - `quizzesDone Int @default(0)`
    - `lastPath String?`
    - `firstSeenAt DateTime @default(now())`
    - `lastSeenAt DateTime @updatedAt`
  - Constraints & Indexes:
    - `@@unique([visitDate, visitorId])` (1 row per browser per UTC day — prevents table bloat and makes DAU exact)
    - `@@index([visitDate])`
    - `@@index([visitorId])`
    - `@@index([userEmail, visitDate])`
- [x] **Write idempotent/safe SQL migration** (`migration.sql`) matching `schema.prisma`.
- [x] **Guard existing `groupBy(["userEmail"])` queries**:
  - In `backend/src/lib/leaderboard.js` and `backend/src/controllers/adminController.js` (`listUsers`), add `where: { userEmail: { not: null } }` so guest rows (`userEmail: null`) are cleanly excluded from registered-user rankings.
- [x] Run `npx prisma validate` and `npx prisma generate` in `backend/`.

## Acceptance & Verification Criteria
1. `npx prisma validate` and `npx prisma generate` succeed with zero warnings/errors.
2. Existing backend files import Prisma client cleanly (`node --check src/index.js`).
3. Guest `QuizAttempt` rows (`userEmail = null`) cannot cause null-key issues in `buildLeaderboard()` or `listUsers()`.
