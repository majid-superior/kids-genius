import prisma from "./prisma.js";
import { hashPassword, SOLE_ADMIN_EMAIL } from "./auth.js";
import { DEFAULT_QUIZ_SETTINGS } from "./settings.js";

export const DB_RESET_CONFIRMATION = "DB RESET";
export const DEFAULT_ADMIN_NAME = "Majid Riaz";
export const DEFAULT_ADMIN_PASSWORD = "P@ssw0rd";

const BATCH_SIZE = 1000;

const TRUNCATE_ALL_TABLES_SQL = `
  TRUNCATE TABLE
    "EventShareVisit",
    "EventParticipant",
    "EventWinner",
    "EventShareImage",
    "Event",
    "QuizAttempt",
    "DailyVisitor",
    "Question",
    "Category",
    "AppSetting",
    "User"
  RESTART IDENTITY CASCADE
`;

export async function resetAndSeedDatabase(client = prisma) {
  // Load and validate seed data before starting the transaction
  const { categoriesData, loadQuestionsData } = await import(
    "../../prisma/questionsData.js"
  );
  const questionsData = loadQuestionsData();

  if (!Array.isArray(categoriesData) || categoriesData.length === 0) {
    throw new Error("Category seed data is missing or empty.");
  }
  if (!Array.isArray(questionsData) || questionsData.length === 0) {
    throw new Error("Question bank seed data is missing or empty.");
  }

  const categorySlugSet = new Set(categoriesData.map((cat) => cat.slug));
  for (const item of questionsData) {
    if (!categorySlugSet.has(item.categorySlug)) {
      throw new Error(`Unknown categorySlug in question bank: ${item.categorySlug}`);
    }
  }

  const adminPasswordHash = hashPassword(DEFAULT_ADMIN_PASSWORD);

  return client.$transaction(
    async (tx) => {
      // 1. Wipe all data across all tables and reset identity sequences
      await tx.$executeRawUnsafe(TRUNCATE_ALL_TABLES_SQL);

      // 2. Re-seed sole Admin account
      const adminUser = await tx.user.create({
        data: {
          email: SOLE_ADMIN_EMAIL,
          name: DEFAULT_ADMIN_NAME,
          passwordHash: adminPasswordHash,
          role: "ADMIN",
          isActive: true,
        },
        select: {
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      });

      // 3. Re-seed default quiz & leaderboard settings
      await tx.appSetting.create({
        data: {
          id: 1,
          autoNextEnabled: DEFAULT_QUIZ_SETTINGS.autoNextEnabled,
          autoNextDelaySec: DEFAULT_QUIZ_SETTINGS.autoNextDelaySec,
          questionTimerEnabled: DEFAULT_QUIZ_SETTINGS.questionTimerEnabled,
          questionTimeLimitSec: DEFAULT_QUIZ_SETTINGS.questionTimeLimitSec,
          leaderboardRankingMode: DEFAULT_QUIZ_SETTINGS.leaderboardRankingMode,
          leaderboardMinQuizzes: DEFAULT_QUIZ_SETTINGS.leaderboardMinQuizzes,
        },
      });

      // 4. Re-seed all 50 categories
      await tx.category.createMany({
        data: categoriesData.map((cat) => ({
          name: cat.name,
          slug: cat.slug,
          icon: cat.icon,
          isActive: true,
        })),
      });

      const seededCategories = await tx.category.findMany({
        select: { id: true, slug: true },
      });
      const categoryMap = new Map(
        seededCategories.map((cat) => [cat.slug, cat.id])
      );

      // 5. Re-seed all questions in batches
      const rows = questionsData.map((item) => {
        const categoryId = categoryMap.get(item.categorySlug);
        if (!categoryId) {
          throw new Error(`Unknown categorySlug: ${item.categorySlug}`);
        }
        return {
          question: item.question,
          option1: item.option1,
          option2: item.option2,
          option3: item.option3,
          option4: item.option4,
          ans: item.ans,
          definition: item.definition,
          isActive: true,
          categoryId,
        };
      });

      let insertedTotal = 0;
      for (let i = 0; i < rows.length; i += BATCH_SIZE) {
        const batch = rows.slice(i, i + BATCH_SIZE);
        const batchResult = await tx.question.createMany({
          data: batch,
          skipDuplicates: true,
        });
        insertedTotal += batchResult.count || 0;
      }

      return {
        admin: adminUser,
        categoriesSeeded: seededCategories.length,
        questionsSeeded: insertedTotal,
        resetAt: new Date().toISOString(),
      };
    },
    {
      maxWait: 15000,
      timeout: 120000,
    }
  );
}
