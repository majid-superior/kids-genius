# Guest Progress Tracking & Visitor / DAU Analytics — Task Plan

This folder breaks down **Guest Progress Tracking** and **Visitor / Daily Active User (DAU) Analytics** into **7 small, sequential tasks** so we can implement, test, and verify them **one by one**.

## Kid-First Privacy Guardrails (`Rules.md`)
- **Zero Personal Data from Guests:** Uses a random client-generated UUID (`visitorId` in `localStorage`) — **no IP addresses, no cookies, no device fingerprinting, and no third-party ad/tracking scripts**.
- **Non-Destructive Database Changes:** Preserves all existing `User`, `Category`, `Question`, and `QuizAttempt` records via tracked Prisma SQL migrations.

---

## Execution Checklist (One by One)

| # | Task File | Scope | Status |
| :--- | :--- | :--- | :--- |
| **01** | [01-database-schema-and-migration.md](./01-database-schema-and-migration.md) | Prisma schema (`DailyVisitor`, nullable `QuizAttempt.userEmail` + `visitorId`, `User.lastLoginAt`) & SQL migration | `[x] Completed` |
| **02** | [02-backend-visitor-and-guest-attempt-api.md](./02-backend-visitor-and-guest-attempt-api.md) | `POST /api/analytics/visit`, `POST /api/analytics/guest-attempt`, and `lastLoginAt` updates | `[x] Completed` |
| **03** | [03-backend-guest-to-user-sync-api.md](./03-backend-guest-to-user-sync-api.md) | `POST /api/user/sync-guest` to merge guest attempts & visits into user account on Register / Login | `[x] Completed` |
| **04** | [04-backend-admin-analytics-dau-metrics.md](./04-backend-admin-analytics-dau-metrics.md) | Upgrade `GET /api/admin/analytics` & `GET /api/admin/users` with DAU, WAU, MAU, page views, and guest vs. user stats | `[x] Completed` |
| **05** | [05-frontend-visitor-tracker-and-guest-storage.md](./05-frontend-visitor-tracker-and-guest-storage.md) | `guestStorage.js` (`visitorId`, local guest history, mid-quiz reload recovery), `api.js` helpers, and automatic route visit tracker | `[x] Completed` |
| **06** | [06-frontend-guest-quiz-ui-and-account-sync.md](./06-frontend-guest-quiz-ui-and-account-sync.md) | Guest progress banner/history on `/quiz`, mid-quiz resume, and auto-sync upon Register / Login | `[x] Completed` |
| **07** | [07-frontend-admin-dau-dashboard-and-verification.md](./07-frontend-admin-dau-dashboard-and-verification.md) | Admin DAU / Visitor KPI cards, 7-day DAU + Attempts chart, Guest badges, duration display, and full lint/build verification | `[x] Completed` |

---

## How We Work Through These Tasks
1. Pick the next `[ ] Pending` task in order (`01` -> `07`).
2. Implement only the files scoped for that task.
3. Run the task's verification checks.
4. Mark the task `[x] Completed` in both its file and this `README.md` before moving to the next task.
