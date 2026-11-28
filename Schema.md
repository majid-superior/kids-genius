# Database & API Schema

Kids Genius uses **PostgreSQL** managed via **Prisma ORM** to store users, quiz categories, questions, quiz attempts (both signed-in and anonymous guests), and privacy-safe daily visitor analytics.

## 1. Prisma Schema (`backend/prisma/schema.prisma`)
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  USER
  ADMIN
}

model User {
  email        String         @id
  name         String
  passwordHash String
  role         Role           @default(USER)
  isActive     Boolean        @default(true)
  lastLoginAt  DateTime?
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt
  attempts     QuizAttempt[]
  dailyVisits  DailyVisitor[]
}

model Category {
  id        Int           @id @default(autoincrement())
  name      String        @unique
  slug      String        @unique
  icon      String?
  isActive  Boolean       @default(true)
  questions Question[]
  attempts  QuizAttempt[]
  createdAt DateTime      @default(now())
  updatedAt DateTime      @default(now()) @updatedAt
}

model Question {
  id         Int      @id @default(autoincrement())
  question   String   @unique
  option1    String
  option2    String
  option3    String
  option4    String
  ans        Int      // 1 to 4 (matches option1..option4)
  definition String
  isActive   Boolean  @default(true)
  categoryId Int
  category   Category @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@index([categoryId])
  @@index([isActive, categoryId])
}

model QuizAttempt {
  id             Int       @id @default(autoincrement())
  userEmail      String?   // Nullable for anonymous guest quiz rounds
  user           User?     @relation(fields: [userEmail], references: [email], onDelete: Restrict)
  visitorId      String?   // Anonymous client UUID (used to claim guest rounds on signup/login)
  categoryId     Int?
  category       Category? @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  topicName      String
  topicIcon      String?
  score          Int
  totalQuestions Int
  percentage     Float
  durationSec    Int?
  createdAt      DateTime  @default(now())

  @@index([userEmail, createdAt])
  @@index([visitorId, createdAt])
  @@index([createdAt])
  @@index([categoryId])
  @@index([score])
}

model DailyVisitor {
  id          Int      @id @default(autoincrement())
  visitDate   String   // UTC date "YYYY-MM-DD"
  visitorId   String   // Anonymous client UUID (no IP or device fingerprint stored)
  userEmail   String?
  user        User?    @relation(fields: [userEmail], references: [email], onDelete: Restrict)
  pageViews   Int      @default(1)
  quizzesDone Int      @default(0)
  lastPath    String?
  firstSeenAt DateTime @default(now())
  lastSeenAt  DateTime @updatedAt

  @@unique([visitDate, visitorId])
  @@index([visitDate])
  @@index([visitorId])
  @@index([userEmail, visitDate])
}
```

## 2. Key API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | Public | Active quiz categories with active question counts |
| `GET` | `/api/questions?category=<slug>&limit=10` | Public | Randomized active questions |
| `POST` | `/api/analytics/visit` | Optional Bearer | Upserts `DailyVisitor` for `(visitDate, visitorId)` and increments `pageViews` |
| `POST` | `/api/analytics/guest-attempt` | Public | Records an anonymous guest `QuizAttempt` (`userEmail: null, visitorId`) |
| `POST` | `/api/auth/register` | Public | Creates `USER` account and sets `lastLoginAt` |
| `POST` | `/api/auth/login` | Public | Signs in `USER` or `ADMIN` and updates `lastLoginAt` |
| `GET` | `/api/user/dashboard` | `USER` | Personal stats, rank, last 50 attempts, and top 20 leaderboard |
| `POST` | `/api/user/attempts` | Authenticated | Records signed-in `QuizAttempt` + `visitorId` |
| `POST` | `/api/user/sync-guest` | `USER` | Claims DB guest attempts + imports offline local attempts into `req.user.email` |
| `GET` | `/api/admin/analytics` | `ADMIN` | DAU, WAU, MAU, page views, avg duration, guest vs. user attempts, 7-day trend, leaderboard |
| `GET` | `/api/admin/users` | `ADMIN` | Registered users list with `lastLoginAt` and quiz stats |
