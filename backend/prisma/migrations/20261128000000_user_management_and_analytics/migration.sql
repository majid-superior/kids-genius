-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- AlterTable: Category (soft-delete only, preserve existing rows)
ALTER TABLE "Category"
  ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable: Question (soft-delete only, restrict category deletion)
ALTER TABLE "Question"
  ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "Question" DROP CONSTRAINT "Question_categoryId_fkey";
ALTER TABLE "Question"
  ADD CONSTRAINT "Question_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "Question_isActive_categoryId_idx" ON "Question"("isActive", "categoryId");

-- CreateTable: User (email is immutable Primary Key)
CREATE TABLE "User" (
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("email")
);

-- CreateTable: QuizAttempt
CREATE TABLE "QuizAttempt" (
    "id" SERIAL NOT NULL,
    "userEmail" TEXT NOT NULL,
    "categoryId" INTEGER,
    "topicName" TEXT NOT NULL,
    "topicIcon" TEXT,
    "score" INTEGER NOT NULL,
    "totalQuestions" INTEGER NOT NULL,
    "percentage" DOUBLE PRECISION NOT NULL,
    "durationSec" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuizAttempt_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "QuizAttempt_userEmail_createdAt_idx" ON "QuizAttempt"("userEmail", "createdAt");
CREATE INDEX "QuizAttempt_categoryId_idx" ON "QuizAttempt"("categoryId");
CREATE INDEX "QuizAttempt_score_idx" ON "QuizAttempt"("score");

ALTER TABLE "QuizAttempt"
  ADD CONSTRAINT "QuizAttempt_userEmail_fkey"
  FOREIGN KEY ("userEmail") REFERENCES "User"("email") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "QuizAttempt"
  ADD CONSTRAINT "QuizAttempt_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
