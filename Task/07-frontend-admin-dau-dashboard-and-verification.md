# Task 07: Frontend Admin DAU / Visitor Dashboard & Final Verification

- **Status:** `[x] Completed`
- **Depends On:** Task 04, Task 06

## Objective
Surface all new **Visitor, DAU / WAU / MAU, Page Views, Quiz Duration, and Guest vs. Registered** analytics on the Admin & User Dashboards, update project docs, and run full end-to-end verification.

## Files to Create / Modify
- Create: `frontend/src/utils/formatDuration.js`
- Modify: `frontend/src/pages/admin/AdminOverview.jsx`
- Modify: `frontend/src/pages/admin/AdminUsers.jsx`
- Modify: `frontend/src/pages/UserDashboard.jsx`
- Modify: `Schema.md`
- Modify: `Task.md`

## Implementation Checklist
- [x] **Upgrade `AdminOverview.jsx` (`/` under `/admin`)**:
  - Add **Visitor & Active User Analytics KPI Cards**:
    - **Today's DAU (Unique Visitors):** Total today, with `Registered` vs. `Guest` breakdown
    - **7-Day WAU / 30-Day MAU:** Weekly & Monthly unique active visitors
    - **Site Visits (Page Views):** Today's page views + All-time page views & unique visitors
    - **Quiz Attempts Breakdown:** Total attempts split into `Registered` vs. `Guest` rounds + Avg Quiz Duration (`durationSec` formatted as `Xm Ys` or `Xs`)
    - Clarify existing **Registered Accounts** card (`Enabled` vs. `Deactivated` accounts) so it's never confused with DAU.
  - **Upgrade 7-Day Activity Section**:
    - Display daily **DAU (Unique Visitors)** alongside **Quiz Attempts** for each of the last 7 UTC days, with clear legend and detailed hover/text summaries (`DAU`, `Reg/Guest`, `Page Views`, `Attempts`, `Avg %`).
  - **Upgrade Recent Quiz Activity Feed**:
    - Display a `"Guest"` pill badge when `item.isGuest` is true, plus completion duration (`durationSec`) when available.
- [x] **Upgrade `AdminUsers.jsx` & `UserDashboard.jsx`**:
  - Show `Last Active` column/detail (`lastLoginAt` fallback to `"Never"` / join date) in `AdminUsers.jsx`.
  - Show quiz `Duration` (`durationSec`) in `UserDashboard.jsx` Quiz Participation History table.
- [x] **Update Documentation (`Schema.md` & `Task.md`)**:
  - Document `DailyVisitor`, updated `QuizAttempt`, and new `/api/analytics/*` & `/api/user/sync-guest` endpoints.
- [x] **Run Full Verification Suite**:
  - `npm --prefix frontend run lint`
  - `npm --prefix frontend run build`
  - `npx --prefix backend prisma validate` and backend module/API smoke tests.

## Acceptance & Verification Criteria
1. Admin Overview clearly separates **Registered Accounts (Enabled/Deactivated)** from **Live Traffic (Today's DAU, WAU, MAU, Unique Visitors, Page Views)** and **Guest vs. Registered Quiz Attempts**.
2. Frontend ESLint (`npm run lint`) and Vite production build (`npm run build`) pass with `0` errors.
