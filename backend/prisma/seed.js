import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { categoriesData, questionsData } from "./questionsData.js";
import { hashPassword, SOLE_ADMIN_EMAIL } from "../src/lib/auth.js";

const prisma = new PrismaClient();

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

  console.log("Seeding categories...");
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
  console.log("Seeding questions...");

  let count = 0;
  for (const item of questionsData) {
    const categoryId = categoryMap.get(item.categorySlug);
    if (!categoryId) {
      throw new Error(`Unknown categorySlug: ${item.categorySlug}`);
    }

    await prisma.question.upsert({
      where: { question: item.question },
      update: {
        option1: item.option1,
        option2: item.option2,
        option3: item.option3,
        option4: item.option4,
        ans: item.ans,
        definition: item.definition,
        categoryId,
      },
      create: {
        question: item.question,
        option1: item.option1,
        option2: item.option2,
        option3: item.option3,
        option4: item.option4,
        ans: item.ans,
        definition: item.definition,
        isActive: true,
        categoryId,
      },
    });
    count++;
  }

  console.log(
    `Successfully seeded ${count} questions across ${categoryMap.size} categories.`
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
