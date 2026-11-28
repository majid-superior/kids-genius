import prisma from "./prisma.js";

export async function buildLeaderboard() {
  const grouped = await prisma.quizAttempt.groupBy({
    by: ["userEmail"],
    where: { userEmail: { not: null } },
    _count: { id: true },
    _sum: { score: true, totalQuestions: true },
    _avg: { percentage: true },
    _max: { score: true, createdAt: true },
  });

  if (grouped.length === 0) {
    return { entries: [], byEmail: new Map() };
  }

  const users = await prisma.user.findMany({
    where: {
      email: { in: grouped.map((g) => g.userEmail) },
      isActive: true,
      role: "USER",
    },
    select: {
      email: true,
      name: true,
    },
  });

  const userMap = new Map(users.map((u) => [u.email, u]));

  const rawEntries = [];
  for (const row of grouped) {
    const user = userMap.get(row.userEmail);
    if (!user) continue;
    rawEntries.push({
      email: user.email,
      name: user.name,
      quizzesPlayed: row._count.id || 0,
      totalScore: row._sum.score || 0,
      totalQuestions: row._sum.totalQuestions || 0,
      avgPercentage: Math.round((row._avg.percentage || 0) * 10) / 10,
      bestScore: row._max.score || 0,
      lastPlayedAt: row._max.createdAt || null,
    });
  }

  rawEntries.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.avgPercentage !== a.avgPercentage)
      return b.avgPercentage - a.avgPercentage;
    if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
    if (b.quizzesPlayed !== a.quizzesPlayed)
      return b.quizzesPlayed - a.quizzesPlayed;
    return a.name.localeCompare(b.name);
  });

  const entries = rawEntries.map((entry, idx) => ({
    rank: idx + 1,
    ...entry,
  }));

  const byEmail = new Map(entries.map((e) => [e.email, e]));
  return { entries, byEmail };
}
