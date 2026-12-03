import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { categoriesData, loadQuestionsData } from "./questionsData.js";
import { hashPassword, SOLE_ADMIN_EMAIL } from "../src/lib/auth.js";

const prisma = new PrismaClient();
const BATCH_SIZE = 500;

async function main() {
  console.log("Seeding default Admin user...");
  await prisma.user.upsert({
    where: { email: SOLE_ADMIN_EMAIL },
    update: {
      role: "ADMIN",
      isActive: true,
    },
    create: {
      email: SOLE_ADMIN_EMAIL,
      name: "Majid Riaz",
      passwordHash: hashPassword("P@ssw0rd"),
      role: "ADMIN",
      isActive: true,
    },
  });

  // Enforce business rule: only majid.superior@gmail.com may hold ADMIN role
  await prisma.user.updateMany({
    where: {
      email: { not: SOLE_ADMIN_EMAIL },
      role: "ADMIN",
    },
    data: { role: "USER" },
  });
  console.log(`Ensured sole Admin account: ${SOLE_ADMIN_EMAIL}`);

  await prisma.appSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      autoNextEnabled: true,
      autoNextDelaySec: 3,
      leaderboardRankingMode: "accuracy",
      leaderboardMinQuizzes: 3,
    },
  });
  console.log(
    "Ensured default quiz settings (autoNextEnabled=true, autoNextDelaySec=3, leaderboardRankingMode=accuracy, leaderboardMinQuizzes=3)."
  );

  console.log(`Seeding ${categoriesData.length} categories...`);
  const categoryMap = new Map();

  for (const cat of categoriesData) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, icon: cat.icon },
      create: { ...cat, isActive: true },
    });
    categoryMap.set(saved.slug, saved.id);
  }

  console.log(`Seeded ${categoryMap.size} categories.`);
  const questionsData = loadQuestionsData();
  console.log(`Seeding ${questionsData.length} questions in batches of ${BATCH_SIZE}...`);

  const rows = [];
  for (const item of questionsData) {
    const categoryId = categoryMap.get(item.categorySlug);
    if (!categoryId) {
      throw new Error(`Unknown categorySlug: ${item.categorySlug}`);
    }
    rows.push({
      question: item.question,
      option1: item.option1,
      option2: item.option2,
      option3: item.option3,
      option4: item.option4,
      ans: item.ans,
      definition: item.definition,
      isActive: true,
      categoryId,
    });
  }

  let insertedTotal = 0;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    const result = await prisma.question.createMany({
      data: batch,
      skipDuplicates: true,
    });
    insertedTotal += result.count || 0;
  }

  const totalInDb = await prisma.question.count();
  console.log(
    `Seeding complete: ${insertedTotal} new question(s) added (${totalInDb} total in DB across ${categoryMap.size} categories).`
  );
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
