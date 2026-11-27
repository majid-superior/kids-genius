# Project Memories

Key facts, decisions, and gotchas to remember when working on **Kids Genius**:

- **1-Indexed Answers:** In `src/assets/data.js`, `ans` uses **1-based numbers (`1`–`4`)** corresponding to `option1` through `option4` (not `0`–`3`).
- **Tailwind CSS v4 Setup:** Uses `@tailwindcss/vite` in `vite.config.js` and `@import "tailwindcss";` in `src/index.css` — no legacy `tailwind.config.js` is needed.
- **Quiz Round Size:** Each round serves **10 random questions** shuffled with Fisher-Yates from the ~100-item `data` array.
- **Fixed Footer Spacing:** `Layout.jsx` uses a `fixed bottom-0` footer, so long pages (like `Home` and `Quiz` results) need bottom padding/margin (`pb-30`, `mb-10`) so content isn't hidden behind the footer.
- **SPA Hosting:** `public/_redirects` (`/* /index.html 200`) is required so direct refreshes on `/quiz`, `/about`, or `/contact` don't 404 on Netlify.
- **Contact Flow:** `Contact.jsx` opens WhatsApp (`https://wa.me/923224726890`) in a new tab; `Enter` submits and `Shift+Enter` adds a newline.
