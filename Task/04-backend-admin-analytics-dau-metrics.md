# Task 04: Backend Admin Analytics Upgrade (Visitors, DAU, WAU, MAU & Guest Breakdown)

- **Status:** `[x] Completed`
- **Depends On:** Task 01, Task 02

## Objective
Upgrade the Admin Analytics & User Management endpoints so administrators can monitor **website visits, Daily Active Users (DAU), 7-day WAU, 30-day MAU, Guest vs. Registered activity, quiz duration**, and **each user's last active date**.

## Files to Create / Modify
- Modify: `backend/src/controllers/adminController.js`

## Implementation Checklist
- [x] **Expand `getAdminAnalytics` (`GET /api/admin/analytics`)** in `adminController.js`:
  - Query `DailyVisitor` and `QuizAttempt` aggregates in parallel:
    - **Today's Metrics (UTC today):**
      - `todayDAU`: total unique visitors today (`DailyVisitor` count for `todayKey`)
      - `todayRegisteredDAU`: unique visitors today with `userEmail != null`
      - `todayGuestDAU`: unique visitors today with `userEmail == null`
      - `todayPageViews`: sum of `pageViews` for `todayKey`
    - **Windowed & All-Time Traffic Metrics:**
      - `wau`: distinct `visitorId` count over the last 7 UTC days
      - `mau`: distinct `visitorId` count over the last 30 UTC days
      - `totalUniqueVisitors`: distinct `visitorId` count all-time
      - `totalPageViews`: all-time sum of `DailyVisitor.pageViews`
    - **Quiz Attempt Breakdown:**
      - `totalAttempts`: all completed quiz rounds (Registered + Guest)
      - `registeredAttempts`: count where `userEmail != null`
      - `guestAttempts`: count where `userEmail == null`
      - `avgDurationSec`: rounded average of `QuizAttempt.durationSec`
  - **Upgrade `dailyActivity` (7-Day Trend Array)**:
    - Include per-day fields: `date`, `label`, `dau` (unique visitors), `registeredDau`, `guestDau`, `pageViews`, `attempts`, `registeredAttempts`, `guestAttempts`, and `avgPercentage`.
  - **Upgrade `recentAttempts` (Latest 12 Rounds)**:
    - Support guest attempts cleanly (`isGuest: !item.userEmail`, `userName: item.user?.name || "Guest Learner"`, `durationSec`).
- [x] **Expand `listUsers` (`GET /api/admin/users`)** in `adminController.js`:
  - Include `lastLoginAt` in `prisma.user.findMany` select so the Admin Users table can display when each user was last active.

## Acceptance & Verification Criteria
1. `GET /api/admin/analytics` returns backwards-compatible `kpis`, `dailyActivity`, `scoreDistribution`, `topicPerformance`, `leaderboard`, and `recentAttempts` plus the new `traffic` / DAU metrics.
2. Works cleanly even when `DailyVisitor` or `QuizAttempt` tables have `0` rows (returns `0` defaults, no `NaN` or `null` crashes).
