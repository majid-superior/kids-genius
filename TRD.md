# Technical Requirements Document (TRD)

## 1. Full-Stack Tech Stack
- **Frontend:** React 19, Vite 7, Tailwind CSS v4 (`@tailwindcss/vite`), React Router DOM v7, Heroicons
- **Backend:** Node.js, Express.js, `cors`, `dotenv`
- **Database:** PostgreSQL + **Prisma ORM**
- **Deployment Targets:** Frontend on Netlify; Backend + PostgreSQL on Render / Railway / Neon

## 2. Target Project Structure
```text
kids-genius/
├── frontend/                 # React + Vite SPA (current root app)
│   ├── public/
│   │   └── _redirects        # SPA routing fallback
│   ├── src/
│   │   ├── components/       # Layout, Logo, Navigation
│   │   ├── pages/            # Home, Quiz, About, Contact, NotFound
│   │   ├── services/         # api.js (fetch categories & questions)
│   │   └── main.jsx
│   └── .env                  # VITE_API_URL
└── backend/                  # Node.js + Express API
    ├── prisma/
    │   ├── schema.prisma     # PostgreSQL models
    │   └── seed.js           # Seeds initial 100 questions & categories
    ├── src/
    │   ├── routes/           # categoryRoutes.js, questionRoutes.js
    │   ├── controllers/      # categoryController.js, questionController.js
    │   ├── lib/prisma.js     # Shared PrismaClient instance
    │   └── index.js          # Express app entry
    └── .env                  # PORT, DATABASE_URL, CORS_ORIGIN
```

## 3. REST API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Check API and PostgreSQL connection status. |
| `GET` | `/api/categories` | Return all quiz categories with question counts. |
| `GET` | `/api/questions?category=<slug>&limit=10` | Return `limit` (default `10`) randomized questions, optionally filtered by category slug. |

## 4. Environment Variables
- **Frontend (`frontend/.env`):**
  - `VITE_API_URL=http://localhost:5000/api`
- **Backend (`backend/.env`):**
  - `PORT=5000`
  - `DATABASE_URL="postgresql://user:password@localhost:5432/kids_genius"`
  - `CORS_ORIGIN="http://localhost:5173"`
