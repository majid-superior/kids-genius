-- AlterTable: User (add optional lastLoginAt timestamp)
ALTER TABLE "User"
  ADD COLUMN "lastLoginAt" TIMESTAMP(3);

-- AlterTable: QuizAttempt (allow anonymous guest attempts and store visitorId)
ALTER TABLE "QuizAttempt"
  ALTER COLUMN "userEmail" DROP NOT NULL,
  ADD COLUMN "visitorId" TEXT;

CREATE INDEX "QuizAttempt_visitorId_createdAt_idx" ON "QuizAttempt"("visitorId", "createdAt");
CREATE INDEX "QuizAttempt_createdAt_idx" ON "QuizAttempt"("createdAt");

-- CreateTable: DailyVisitor (1 row per anonymous browser per UTC day for exact DAU & page views)
CREATE TABLE "DailyVisitor" (
    "id" SERIAL NOT NULL,
    "visitDate" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "userEmail" TEXT,
    "pageViews" INTEGER NOT NULL DEFAULT 1,
    "quizzesDone" INTEGER NOT NULL DEFAULT 0,
    "lastPath" TEXT,
    "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyVisitor_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DailyVisitor_visitDate_visitorId_key" ON "DailyVisitor"("visitDate", "visitorId");
CREATE INDEX "DailyVisitor_visitDate_idx" ON "DailyVisitor"("visitDate");
CREATE INDEX "DailyVisitor_visitorId_idx" ON "DailyVisitor"("visitorId");
CREATE INDEX "DailyVisitor_userEmail_visitDate_idx" ON "DailyVisitor"("userEmail", "visitDate");

ALTER TABLE "DailyVisitor"
  ADD CONSTRAINT "DailyVisitor_userEmail_fkey"
  FOREIGN KEY ("userEmail") REFERENCES "User"("email") ON DELETE RESTRICT ON UPDATE CASCADE;
