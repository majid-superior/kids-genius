# Database & API Schema

Kids Genius uses **PostgreSQL** managed via **Prisma ORM** to store quiz categories and questions.

## 1. Prisma Schema (`backend/prisma/schema.prisma`)
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model Category {
  id        Int        @id @default(autoincrement())
  name      String     @unique          // e.g. "Science"
  slug      String     @unique          // e.g. "science"
  icon      String?                     // e.g. "🚀"
  questions Question[]
  createdAt DateTime   @default(now())
}

model Question {
  id         Int      @id @default(autoincrement())
  question   String   @unique
  option1    String
  option2    String
  option3    String
  option4    String
  ans        Int                        // 1 to 4 (matches option1..option4)
  definition String                     // Kid-friendly explanation
  categoryId Int
  category   Category @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@index([categoryId])
}
```

## 2. API Response Shapes

### `GET /api/categories`
```json
{
  "success": true,
  "data": [
    { "id": 1, "name": "Science", "slug": "science", "icon": "🚀", "questionCount": 22 },
    { "id": 2, "name": "Animals", "slug": "animals", "icon": "🐾", "questionCount": 18 }
  ]
}
```

### `GET /api/questions?category=science&limit=10`
```json
{
  "success": true,
  "data": [
    {
      "id": 7,
      "question": "Which is the smallest planet in our solar system?",
      "option1": "Mars",
      "option2": "Mercury",
      "option3": "Venus",
      "option4": "Earth",
      "ans": 2,
      "definition": "Mercury is the smallest planet in our solar system and closest to the Sun.",
      "category": { "name": "Science", "slug": "science" }
    }
  ]
}
```
