# Technical Requirements Document (TRD)

## 1. Tech Stack
- **Framework:** React 19 (JavaScript / JSX)
- **Build Tool:** Vite 7
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Routing:** React Router DOM v7 (`createBrowserRouter`)
- **Icons:** Heroicons (`@heroicons/react`)
- **Linting:** ESLint 9
- **Hosting:** Static SPA (Netlify-ready via `public/_redirects`)

## 2. Project Structure
```text
kids-genius/
├── public/
│   ├── _redirects        # SPA fallback routing for Netlify
│   ├── favicon.png
│   └── logo.png
├── src/
│   ├── assets/
│   │   └── data.js       # Static bank of ~100 quiz questions
│   ├── components/
│   │   ├── Layout/       # Shared Header, Outlet, and Footer
│   │   ├── Logo/         # Clickable site logo
│   │   └── Navigation/   # Desktop links + mobile slide-out drawer
│   ├── pages/
│   │   ├── Home.jsx
│   │   ├── Quiz.jsx
│   │   ├── About.jsx
│   │   ├── Contact.jsx
│   │   └── NotFound.jsx
│   ├── index.css         # Tailwind CSS entry
│   └── main.jsx          # App entry & router setup
└── vite.config.js
```

## 3. Key Technical Decisions
- **Client-Side Only:** All quiz logic and question shuffling (Fisher-Yates algorithm) run in the browser for instant response times and zero server cost.
- **SPA Routing:** Configured in `src/main.jsx` with `Layout` wrapping all routes and `NotFound` handling unknown paths.
- **WhatsApp Integration:** `Contact.jsx` uses `https://wa.me/<phone>?text=<encoded>` to send feedback without requiring a backend mail server.

## 4. Scripts
- `npm run dev` — Start local development server.
- `npm run build` — Build production bundle into `dist/`.
- `npm run lint` — Run ESLint checks.
- `npm run preview` — Preview production build locally.
