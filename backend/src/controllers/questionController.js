import prisma from "../lib/prisma.js";

function shuffleQuestions(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const getQuestions = async (req, res, next) => {
  try {
    const rawLimit = req.query.limit;
    const rawCategory = req.query.category?.trim().toLowerCase();

    let limit = 10;
    if (rawLimit !== undefined) {
      const parsed = Number(rawLimit);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 50) {
        return res.status(400).json({
          success: false,
          message: "Invalid limit parameter. Must be an integer between 1 and 50.",
        });
      }
      limit = parsed;
    }

    const where = {
      isActive: true,
      category: { isActive: true },
    };

    if (rawCategory && rawCategory !== "all") {
      if (!/^[a-z0-9-]+$/.test(rawCategory)) {
        return res.status(400).json({
          success: false,
          message: "Invalid category slug format.",
        });
      }

      const category = await prisma.category.findUnique({
        where: { slug: rawCategory },
      });

      if (!category || !category.isActive) {
        return res.status(404).json({
          success: false,
          message: `Category '${rawCategory}' not found or inactive.`,
        });
      }

      where.categoryId = category.id;
    }

    const questions = await prisma.question.findMany({
      where,
      select: {
        id: true,
        question: true,
        option1: true,
        option2: true,
        option3: true,
        option4: true,
        ans: true,
        definition: true,
        category: {
          select: {
            name: true,
            slug: true,
            icon: true,
          },
        },
      },
    });

    const selected = shuffleQuestions(questions).slice(0, limit);

    return res.status(200).json({
      success: true,
      data: selected,
    });
  } catch (error) {
    return next(error);
  }
};
