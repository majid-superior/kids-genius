-- CreateTable: AppSetting (singleton row id = 1 for global quiz & leaderboard settings)
CREATE TABLE "AppSetting" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "autoNextEnabled" BOOLEAN NOT NULL DEFAULT true,
    "autoNextDelaySec" INTEGER NOT NULL DEFAULT 3,
    "leaderboardRankingMode" TEXT NOT NULL DEFAULT 'accuracy',
    "leaderboardMinQuizzes" INTEGER NOT NULL DEFAULT 3,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppSetting_pkey" PRIMARY KEY ("id")
);

-- Seed default singleton settings row if not already present
INSERT INTO "AppSetting" ("id", "autoNextEnabled", "autoNextDelaySec", "leaderboardRankingMode", "leaderboardMinQuizzes")
VALUES (1, true, 3, 'accuracy', 3)
ON CONFLICT ("id") DO NOTHING;
