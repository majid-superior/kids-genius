import prisma from "../lib/prisma.js";

export const getCategories = async (_req, res, next) => {
  try {
    const [categories, activeCounts] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { id: "asc" },
        select: {
          id: true,
          name: true,
          slug: true,
          icon: true,
        },
      }),
      prisma.question.groupBy({
        by: ["categoryId"],
        where: { isActive: true },
        _count: { id: true },
      }),
    ]);

    const countMap = new Map(
      activeCounts.map((row) => [row.categoryId, row._count.id || 0])
    );

    const formatted = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      icon: cat.icon,
      questionCount: countMap.get(cat.id) || 0,
    }));

    return res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    return next(error);
  }
};
