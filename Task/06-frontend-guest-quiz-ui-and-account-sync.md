# Task 06: Frontend Guest Quiz Progress UI & Automatic Account Sync

- **Status:** `[x] Completed`
- **Depends On:** Task 05

## Objective
Give signed-out visitors a full **Guest Progress Tracking experience** on `/quiz` (mid-round refresh recovery, saved guest stats & recent rounds, and clear save-to-account prompts) and **automatically merge guest progress** when they Register or Sign In.

## Files to Create / Modify
- Modify: `frontend/src/pages/Quiz.jsx`
- Modify: `frontend/src/context/AuthProvider.jsx`
- Modify: `frontend/src/pages/UserDashboard.jsx`

## Implementation Checklist
- [x] **Mid-Quiz Session Resume in `Quiz.jsx`**:
  - On mount, check `loadActiveQuizSession()` — if an unfinished round exists, offer a kid-friendly banner/action to **Resume Round (Question X of Y)** or start fresh, and keep `sessionStorage` updated as answers are clicked; clear on round completion or "Change Topic".
- [x] **Save & Display Guest Attempts on Quiz Completion (`Quiz.jsx`)**:
  - When `!user` completes a round:
    - Save attempt immediately to `guestStorage` (`addGuestAttempt`) and send `recordGuestQuizAttemptApi` in the background (marking `serverSaved: true` when acknowledged).
    - Show a green/blue Guest Progress status box on the Results screen: e.g. *"Saved to Guest Progress on this device! (X quizzes played · Best: Y/10) — Register or Sign In to save forever & join the Leaderboard!"*
- [x] **Guest Progress Card on `/quiz` Topic Selection (`Quiz.jsx`)**:
  - When `!user` has `guestStats.quizzesPlayed > 0`, render a **"Your Guest Progress"** summary card above/below topics showing:
    - Quizzes Played, Total Points, Best Score, and Average Accuracy %
    - Toggleable list of recent guest rounds
    - Prominent **Register Free** / **Sign In** links explaining that guest rounds will automatically transfer to their account!
- [x] **Automatic Guest Sync on Register & Login (`AuthProvider.jsx` + `UserDashboard.jsx`)**:
  - Inside `AuthProvider.jsx` (`login` and `register` flows), if the user's role is `USER`, call `syncGuestProgressApi({ visitorId, localAttempts: unsyncedLocalAttempts })` in a non-blocking `try/catch`, clear local guest attempts once synced, and store the synced count in `sessionStorage` (`kids_genius_just_synced`) so `UserDashboard.jsx` displays a celebratory banner (e.g., *"🎉 Welcome! We synced X guest quiz round(s) to your account!"*).

## Acceptance & Verification Criteria
1. Guest plays a quiz -> sees Guest Progress card on `/quiz` -> refreshes mid-quiz -> can resume -> registers a new account -> lands on `/dashboard` with guest quiz rounds merged into their History and Leaderboard!
2. Large tap targets and accessible labels follow `Rules.md`.
