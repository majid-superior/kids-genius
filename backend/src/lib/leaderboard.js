import prisma from "./prisma.js";
import {
  DEFAULT_QUIZ_SETTINGS,
  MIN_LEADERBOARD_QUIZZES,
  MAX_LEADERBOARD_QUIZZES,
  getOrCreateQuizSettings,
  normalizeLeaderboardMode,
} from "./settings.js";

const BAYESIAN_PRIOR_ACCURACY = 0.25; // 4-option random guess baseline

export async function buildLeaderboard({ mode, minQuizzes } = {}) {
  const settings = await getOrCreateQuizSettings().catch(
    () => DEFAULT_QUIZ_SETTINGS
  );

  const defaultMode = normalizeLeaderboardMode(
    settings?.leaderboardRankingMode,
    DEFAULT_QUIZ_SETTINGS.leaderboardRankingMode
  );
  const activeMode = mode
    ? normalizeLeaderboardMode(mode, defaultMode)
    : defaultMode;

  const parsedMin =
    minQuizzes !== undefined ? Number(minQuizzes) : settings.leaderboardMinQuizzes;
  const activeMinQuizzes =
    Number.isInteger(parsedMin) &&
    parsedMin >= MIN_LEADERBOARD_QUIZZES &&
    parsedMin <= MAX_LEADERBOARD_QUIZZES
      ? parsedMin
      : DEFAULT_QUIZ_SETTINGS.leaderboardMinQuizzes;

  const grouped = await prisma.quizAttempt.groupBy({
    by: ["userEmail"],
    where: { userEmail: { not: null } },
    _count: { id: true },
    _sum: { score: true, totalQuestions: true },
    _avg: { percentage: true },
    _max: { score: true, createdAt: true },
  });

  if (grouped.length === 0) {
    return {
      mode: activeMode,
      defaultMode,
      minQuizzes: activeMinQuizzes,
      qualifiedCount: 0,
      totalPlayers: 0,
      entries: [],
      byEmail: new Map(),
    };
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
  const smoothingQuestions = Math.max(10, activeMinQuizzes * 10);

  const rawEntries = [];
  for (const row of grouped) {
    const user = userMap.get(row.userEmail);
    if (!user) continue;

    const quizzesPlayed = row._count.id || 0;
    const totalScore = row._sum.score || 0;
    const totalQuestions = row._sum.totalQuestions || 0;
    const avgPercentage =
      totalQuestions > 0
        ? Math.round((totalScore / totalQuestions) * 1000) / 10
        : Math.round((row._avg.percentage || 0) * 10) / 10;

    const geniusRating =
      Math.round(
        ((totalScore + smoothingQuestions * BAYESIAN_PRIOR_ACCURACY) /
          (totalQuestions + smoothingQuestions)) *
          1000
      ) / 10;

    const qualified =
      activeMode === "accuracy" ? quizzesPlayed >= activeMinQuizzes : true;
    const quizzesNeeded = qualified
      ? 0
      : Math.max(0, activeMinQuizzes - quizzesPlayed);

    rawEntries.push({
      email: user.email,
      name: user.name,
      quizzesPlayed,
      totalScore,
      totalQuestions,
      avgPercentage,
      geniusRating,
      bestScore: row._max.score || 0,
      lastPlayedAt: row._max.createdAt || null,
      qualified,
      quizzesNeeded,
    });
  }

  rawEntries.sort((a, b) => {
    // Qualified players always appear before unqualified players
    if (a.qualified !== b.qualified) return a.qualified ? -1 : 1;

    if (activeMode === "accuracy") {
      if (b.avgPercentage !== a.avgPercentage)
        return b.avgPercentage - a.avgPercentage;
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
      if (b.quizzesPlayed !== a.quizzesPlayed)
        return b.quizzesPlayed - a.quizzesPlayed;
      return a.name.localeCompare(b.name);
    }

    if (activeMode === "rating") {
      if (b.geniusRating !== a.geniusRating)
        return b.geniusRating - a.geniusRating;
      if (b.avgPercentage !== a.avgPercentage)
        return b.avgPercentage - a.avgPercentage;
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
      return a.name.localeCompare(b.name);
    }

    // "points" mode
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.avgPercentage !== a.avgPercentage)
      return b.avgPercentage - a.avgPercentage;
    if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
    if (b.quizzesPlayed !== a.quizzesPlayed)
      return b.quizzesPlayed - a.quizzesPlayed;
    return a.name.localeCompare(b.name);
  });

  let nextRank = 1;
  const entries = rawEntries.map((entry) => ({
    rank: entry.qualified ? nextRank++ : null,
    ...entry,
  }));

  const qualifiedCount = nextRank - 1;
  const byEmail = new Map(entries.map((e) => [e.email, e]));

  return {
    mode: activeMode,
    defaultMode,
    minQuizzes: activeMinQuizzes,
    qualifiedCount,
    totalPlayers: entries.length,
    entries,
    byEmail,
  };
}
