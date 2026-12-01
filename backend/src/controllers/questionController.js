import prisma from "../lib/prisma.js";

function pickRandomIds(ids, limit) {
  const copy = [...ids];
  const take = Math.min(limit, copy.length);
  for (let i = 0; i < take; i++) {
    const j = i + Math.floor(Math.random() * (copy.length - i));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, take);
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

    // Fetch only lightweight integer IDs first, then load full data for only the selected round
    const idRows = await prisma.question.findMany({
      where,
      select: { id: true },
    });

    if (idRows.length === 0) {
      return res.status(200).json({
        success: true,
        data: [],
      });
    }

    const pickedIds = pickRandomIds(
      idRows.map((r) => r.id),
      limit
    );

    const fetched = await prisma.question.findMany({
      where: { id: { in: pickedIds } },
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

    // Preserve randomized order
    const byId = new Map(fetched.map((q) => [q.id, q]));
    const selected = pickedIds.map((id) => byId.get(id)).filter(Boolean);

    return res.status(200).json({
      success: true,
      data: selected,
    });
  } catch (error) {
    return next(error);
  }
};
