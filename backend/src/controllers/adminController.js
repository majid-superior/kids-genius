import prisma from "../lib/prisma.js";
import {
  hashPassword,
  normalizeEmail,
  signToken,
  SOLE_ADMIN_EMAIL,
} from "../lib/auth.js";
import { buildLeaderboard } from "../lib/leaderboard.js";
import { getUtcDateKey } from "../lib/visitor.js";
import {
  DB_RESET_CONFIRMATION,
  resetAndSeedDatabase,
} from "../lib/databaseReset.js";

let isDatabaseResetInProgress = false;

function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// 1. ANALYTICS & LEADERBOARD
export const getAdminAnalytics = async (_req, res, next) => {
  try {
    const now = new Date();
    const todayKey = getUtcDateKey(now);

    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setUTCHours(0, 0, 0, 0);
    sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);
    const sevenDaysStartKey = getUtcDateKey(sevenDaysAgo);

    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setUTCHours(0, 0, 0, 0);
    thirtyDaysAgo.setUTCDate(thirtyDaysAgo.getUTCDate() - 29);
    const thirtyDaysStartKey = getUtcDateKey(thirtyDaysAgo);

    const [
      totalUsers,
      activeUsers,
      totalCategories,
      activeCategories,
      totalQuestions,
      activeQuestions,
      attemptAgg,
      registeredAttempts,
      guestAttempts,
      allCategories,
      activeQuestionsByCategory,
      attemptsByCategory,
      mixedAgg,
      allAttemptsScores,
      recentAttemptsRaw,
      last7DaysAttempts,
      last7DaysVisits,
      mauVisitorGroups,
      allTimeVisitorGroups,
      allTimeVisitsAgg,
      recentVisitorsRaw,
      leaderboardData,
    ] = await Promise.all([
      prisma.user.count({ where: { role: "USER" } }),
      prisma.user.count({ where: { role: "USER", isActive: true } }),
      prisma.category.count(),
      prisma.category.count({ where: { isActive: true } }),
      prisma.question.count(),
      prisma.question.count({ where: { isActive: true } }),
      prisma.quizAttempt.aggregate({
        _count: { id: true },
        _sum: { score: true, totalQuestions: true },
        _avg: { percentage: true, durationSec: true },
      }),
      prisma.quizAttempt.count({ where: { userEmail: { not: null } } }),
      prisma.quizAttempt.count({ where: { userEmail: null } }),
      prisma.category.findMany({
        orderBy: { id: "asc" },
        include: {
          _count: { select: { questions: true } },
        },
      }),
      prisma.question.groupBy({
        by: ["categoryId"],
        where: { isActive: true },
        _count: { id: true },
      }),
      prisma.quizAttempt.groupBy({
        by: ["categoryId"],
        where: { categoryId: { not: null } },
        _count: { id: true },
        _avg: { percentage: true },
      }),
      prisma.quizAttempt.aggregate({
        where: { categoryId: null },
        _count: { id: true },
        _avg: { percentage: true },
      }),
      prisma.quizAttempt.findMany({
        select: { percentage: true },
      }),
      prisma.quizAttempt.findMany({
        orderBy: { createdAt: "desc" },
        take: 12,
        include: {
          user: { select: { name: true, email: true } },
        },
      }),
      prisma.quizAttempt.findMany({
        where: { createdAt: { gte: sevenDaysAgo } },
        select: { createdAt: true, percentage: true, userEmail: true },
      }),
      prisma.dailyVisitor.findMany({
        where: { visitDate: { gte: sevenDaysStartKey } },
        select: {
          visitDate: true,
          visitorId: true,
          userEmail: true,
          pageViews: true,
        },
      }),
      prisma.dailyVisitor.groupBy({
        by: ["visitorId"],
        where: { visitDate: { gte: thirtyDaysStartKey } },
      }),
      prisma.dailyVisitor.groupBy({
        by: ["visitorId"],
      }),
      prisma.dailyVisitor.aggregate({
        _sum: { pageViews: true },
      }),
      prisma.dailyVisitor.findMany({
        orderBy: { lastSeenAt: "desc" },
        take: 30,
        include: {
          user: { select: { name: true, email: true } },
        },
      }),
      buildLeaderboard(),
    ]);

    const catAttemptMap = new Map(
      attemptsByCategory.map((item) => [
        item.categoryId,
        {
          attemptsCount: item._count.id || 0,
          avgPercentage: Math.round((item._avg.percentage || 0) * 10) / 10,
        },
      ])
    );

    const activeQCountMap = new Map(
      activeQuestionsByCategory.map((item) => [
        item.categoryId,
        item._count.id || 0,
      ])
    );

    const topicPerformance = [
      {
        id: "all",
        name: "All Topics (Mixed)",
        icon: "🎲",
        isActive: true,
        totalQuestions: totalQuestions,
        activeQuestions: activeQuestions,
        attemptsCount: mixedAgg._count.id || 0,
        avgPercentage: Math.round((mixedAgg._avg.percentage || 0) * 10) / 10,
      },
      ...allCategories.map((cat) => {
        const stats = catAttemptMap.get(cat.id) || {
          attemptsCount: 0,
          avgPercentage: 0,
        };
        return {
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
          icon: cat.icon || "📚",
          isActive: cat.isActive,
          totalQuestions: cat._count.questions,
          activeQuestions: activeQCountMap.get(cat.id) || 0,
          attemptsCount: stats.attemptsCount,
          avgPercentage: stats.avgPercentage,
        };
      }),
    ];

    // 7-day trend (DAU + Quiz Attempts)
    const dayBuckets = new Map();
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setUTCDate(sevenDaysAgo.getUTCDate() + i);
      const key = getUtcDateKey(d);
      const label = d.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
      dayBuckets.set(key, {
        date: key,
        label,
        dau: 0,
        registeredDau: 0,
        guestDau: 0,
        pageViews: 0,
        attempts: 0,
        registeredAttempts: 0,
        guestAttempts: 0,
        sumPct: 0,
      });
    }

    const wauVisitorSet = new Set();
    let todayDAU = 0;
    let todayRegisteredDAU = 0;
    let todayGuestDAU = 0;
    let todayPageViews = 0;

    for (const visit of last7DaysVisits) {
      wauVisitorSet.add(visit.visitorId);
      const views = visit.pageViews || 0;
      const isReg = Boolean(visit.userEmail);

      if (visit.visitDate === todayKey) {
        todayDAU += 1;
        if (isReg) todayRegisteredDAU += 1;
        else todayGuestDAU += 1;
        todayPageViews += views;
      }

      const bucket = dayBuckets.get(visit.visitDate);
      if (bucket) {
        bucket.dau += 1;
        if (isReg) bucket.registeredDau += 1;
        else bucket.guestDau += 1;
        bucket.pageViews += views;
      }
    }

    for (const row of last7DaysAttempts) {
      const key = getUtcDateKey(row.createdAt);
      const bucket = dayBuckets.get(key);
      if (bucket) {
        bucket.attempts += 1;
        if (row.userEmail) bucket.registeredAttempts += 1;
        else bucket.guestAttempts += 1;
        bucket.sumPct += row.percentage;
      }
    }

    const dailyActivity = Array.from(dayBuckets.values()).map((b) => ({
      date: b.date,
      label: b.label,
      dau: b.dau,
      registeredDau: b.registeredDau,
      guestDau: b.guestDau,
      pageViews: b.pageViews,
      attempts: b.attempts,
      registeredAttempts: b.registeredAttempts,
      guestAttempts: b.guestAttempts,
      avgPercentage:
        b.attempts > 0 ? Math.round((b.sumPct / b.attempts) * 10) / 10 : 0,
    }));

    // Score distribution
    const dist = {
      genius: 0, // 90-100%
      great: 0, // 70-89%
      good: 0, // 50-69%
      practice: 0, // <50%
    };
    for (const a of allAttemptsScores) {
      if (a.percentage >= 90) dist.genius++;
      else if (a.percentage >= 70) dist.great++;
      else if (a.percentage >= 50) dist.good++;
      else dist.practice++;
    }
    const totalAttempts = attemptAgg._count.id || 0;
    const scoreDistribution = [
      {
        tier: "Genius Star (90–100%)",
        count: dist.genius,
        share:
          totalAttempts > 0
            ? Math.round((dist.genius / totalAttempts) * 100)
            : 0,
      },
      {
        tier: "Great Job (70–89%)",
        count: dist.great,
        share:
          totalAttempts > 0
            ? Math.round((dist.great / totalAttempts) * 100)
            : 0,
      },
      {
        tier: "Good Effort (50–69%)",
        count: dist.good,
        share:
          totalAttempts > 0 ? Math.round((dist.good / totalAttempts) * 100) : 0,
      },
      {
        tier: "Keep Practicing (<50%)",
        count: dist.practice,
        share:
          totalAttempts > 0
            ? Math.round((dist.practice / totalAttempts) * 100)
            : 0,
      },
    ];

    const recentAttempts = recentAttemptsRaw.map((item) => ({
      id: item.id,
      isGuest: !item.userEmail,
      userName: item.user?.name || item.userEmail || "Guest Learner",
      userEmail: item.userEmail,
      topicName: item.topicName,
      topicIcon: item.topicIcon || "📚",
      score: item.score,
      totalQuestions: item.totalQuestions,
      percentage: item.percentage,
      durationSec: item.durationSec,
      createdAt: item.createdAt,
    }));

    const recentVisitors = recentVisitorsRaw.map((row) => {
      const cleanId = String(row.visitorId || "").replace(/[^a-zA-Z0-9]/g, "");
      const visitorTag = cleanId ? cleanId.slice(-6).toUpperCase() : "GUEST";
      return {
        id: row.id,
        visitDate: row.visitDate,
        visitorTag,
        isGuest: !row.userEmail,
        userName: row.user?.name || row.userEmail || `Guest #${visitorTag}`,
        userEmail: row.userEmail,
        pageViews: row.pageViews || 0,
        quizzesDone: row.quizzesDone || 0,
        lastPath: row.lastPath || "/",
        firstSeenAt: row.firstSeenAt,
        lastSeenAt: row.lastSeenAt,
      };
    });

    const wau = wauVisitorSet.size;
    const mau = mauVisitorGroups.length;
    const totalUniqueVisitors = allTimeVisitorGroups.length;
    const totalPageViews = allTimeVisitsAgg._sum.pageViews || 0;
    const avgDurationSec = attemptAgg._avg.durationSec
      ? Math.round(attemptAgg._avg.durationSec)
      : 0;

    return res.status(200).json({
      success: true,
      data: {
        kpis: {
          totalUsers,
          activeUsers,
          inactiveUsers: totalUsers - activeUsers,
          totalCategories,
          activeCategories,
          totalQuestions,
          activeQuestions,
          totalAttempts,
          registeredAttempts,
          guestAttempts,
          avgDurationSec,
          totalPointsEarned: attemptAgg._sum.score || 0,
          overallAvgPercentage:
            Math.round((attemptAgg._avg.percentage || 0) * 10) / 10,
          todayDAU,
          todayRegisteredDAU,
          todayGuestDAU,
          todayPageViews,
          wau,
          mau,
          totalUniqueVisitors,
          totalPageViews,
        },
        leaderboard: leaderboardData.entries.slice(0, 25),
        leaderboardMeta: {
          mode: leaderboardData.mode,
          defaultMode: leaderboardData.defaultMode,
          minQuizzes: leaderboardData.minQuizzes,
          qualifiedCount: leaderboardData.qualifiedCount,
          totalPlayers: leaderboardData.totalPlayers,
        },
        topicPerformance,
        dailyActivity,
        scoreDistribution,
        recentAttempts,
        recentVisitors,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// 2. USER MANAGEMENT (NO HARD DELETE — ACTIVE/DEACTIVE ONLY, PASSWORD RESET)
export const listUsers = async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim();
    const status = String(req.query.status || "all")
      .trim()
      .toLowerCase();

    const where = {};
    if (status === "active") where.isActive = true;
    else if (status === "inactive") where.isActive = false;

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    const [users, attemptGroups] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: [{ role: "desc" }, { createdAt: "desc" }],
        select: {
          email: true,
          name: true,
          role: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.quizAttempt.groupBy({
        by: ["userEmail"],
        where: { userEmail: { not: null } },
        _count: { id: true },
        _sum: { score: true, totalQuestions: true },
        _avg: { percentage: true },
      }),
    ]);

    const statsMap = new Map(
      attemptGroups.map((g) => [
        g.userEmail,
        {
          quizzesPlayed: g._count.id || 0,
          totalScore: g._sum.score || 0,
          totalQuestions: g._sum.totalQuestions || 0,
          avgPercentage: Math.round((g._avg.percentage || 0) * 10) / 10,
        },
      ])
    );

    const formatted = users.map((u) => {
      const s = statsMap.get(u.email) || {
        quizzesPlayed: 0,
        totalScore: 0,
        totalQuestions: 0,
        avgPercentage: 0,
      };
      return {
        ...u,
        ...s,
      };
    });

    return res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateUserByAdmin = async (req, res, next) => {
  try {
    const targetEmail = normalizeEmail(req.params.email);
    const name = String(req.body?.name || "").trim();

    if (req.body?.role && req.body.role !== "USER" && targetEmail !== SOLE_ADMIN_EMAIL) {
      return res.status(403).json({
        success: false,
        message: "Only the default Admin account can hold the Admin role.",
      });
    }

    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({
        success: false,
        message: "Full name must be between 2 and 80 characters.",
      });
    }

    const existing = await prisma.user.findUnique({
      where: { email: targetEmail },
    });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const updated = await prisma.user.update({
      where: { email: targetEmail },
      data: { name },
      select: {
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const setUserStatusByAdmin = async (req, res, next) => {
  try {
    const targetEmail = normalizeEmail(req.params.email);
    const isActive = Boolean(req.body?.isActive);

    if (targetEmail === SOLE_ADMIN_EMAIL && !isActive) {
      return res.status(400).json({
        success: false,
        message: "The primary Admin account cannot be deactivated.",
      });
    }

    const existing = await prisma.user.findUnique({
      where: { email: targetEmail },
    });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const updated = await prisma.user.update({
      where: { email: targetEmail },
      data: { isActive },
      select: {
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const resetUserPasswordByAdmin = async (req, res, next) => {
  try {
    const targetEmail = normalizeEmail(req.params.email);
    const newPassword = String(req.body?.newPassword || "");

    if (newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters long.",
      });
    }

    const existing = await prisma.user.findUnique({
      where: { email: targetEmail },
    });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    await prisma.user.update({
      where: { email: targetEmail },
      data: { passwordHash: hashPassword(newPassword) },
    });

    return res.status(200).json({
      success: true,
      data: {
        message: `Password reset successfully for ${existing.name} (${existing.email}).`,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// 3. QUIZ TOPIC (CATEGORY) MANAGEMENT — SOFT ACTIVE/DEACTIVE ONLY
export const listAdminCategories = async (_req, res, next) => {
  try {
    const [categories, activeCounts] = await Promise.all([
      prisma.category.findMany({
        orderBy: { id: "asc" },
        include: {
          _count: {
            select: { questions: true, attempts: true },
          },
        },
      }),
      prisma.question.groupBy({
        by: ["categoryId"],
        where: { isActive: true },
        _count: { id: true },
      }),
    ]);

    const activeCountMap = new Map(
      activeCounts.map((row) => [row.categoryId, row._count.id || 0])
    );

    const formatted = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      icon: cat.icon || "📚",
      isActive: cat.isActive,
      totalQuestions: cat._count.questions,
      activeQuestions: activeCountMap.get(cat.id) || 0,
      attemptsCount: cat._count.attempts,
      createdAt: cat.createdAt,
      updatedAt: cat.updatedAt,
    }));

    return res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    return next(error);
  }
};

export const createAdminCategory = async (req, res, next) => {
  try {
    const name = String(req.body?.name || "").trim();
    const rawSlug = req.body?.slug ? slugify(req.body.slug) : slugify(name);
    const icon = String(req.body?.icon || "📚").trim() || "📚";

    if (name.length < 2 || name.length > 60) {
      return res.status(400).json({
        success: false,
        message: "Topic name must be between 2 and 60 characters.",
      });
    }

    if (!rawSlug || rawSlug === "all" || !/^[a-z0-9-]+$/.test(rawSlug)) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid topic slug. Use letters, numbers, and hyphens (cannot be 'all').",
      });
    }

    const duplicate = await prisma.category.findFirst({
      where: {
        OR: [
          { name: { equals: name, mode: "insensitive" } },
          { slug: rawSlug },
        ],
      },
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "A quiz topic with that name or slug already exists.",
      });
    }

    const created = await prisma.category.create({
      data: {
        name,
        slug: rawSlug,
        icon,
        isActive: true,
      },
    });

    return res.status(201).json({
      success: true,
      data: created,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAdminCategory = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid topic ID.",
      });
    }

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Topic not found.",
      });
    }

    const name = String(req.body?.name ?? existing.name).trim();
    const slug = req.body?.slug ? slugify(req.body.slug) : slugify(name);
    const icon = String(req.body?.icon ?? existing.icon ?? "📚").trim() || "📚";

    if (name.length < 2 || name.length > 60) {
      return res.status(400).json({
        success: false,
        message: "Topic name must be between 2 and 60 characters.",
      });
    }

    if (!slug || slug === "all" || !/^[a-z0-9-]+$/.test(slug)) {
      return res.status(400).json({
        success: false,
        message: "Invalid topic slug.",
      });
    }

    const conflict = await prisma.category.findFirst({
      where: {
        id: { not: id },
        OR: [{ name: { equals: name, mode: "insensitive" } }, { slug }],
      },
    });

    if (conflict) {
      return res.status(409).json({
        success: false,
        message: "Another topic already uses that name or slug.",
      });
    }

    const updated = await prisma.category.update({
      where: { id },
      data: { name, slug, icon },
    });

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const setCategoryStatusByAdmin = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid topic ID.",
      });
    }

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Topic not found.",
      });
    }

    const nextActive =
      req.body?.isActive !== undefined
        ? Boolean(req.body.isActive)
        : !existing.isActive;

    const updated = await prisma.category.update({
      where: { id },
      data: { isActive: nextActive },
    });

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

// 4. QUESTION MANAGEMENT — ADD, UPDATE, SOFT ACTIVE/DEACTIVE ONLY
export const listAdminQuestions = async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim();
    const status = String(req.query.status || "all")
      .trim()
      .toLowerCase();
    const rawCategoryId = req.query.categoryId;
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(50, Math.max(5, Number(req.query.pageSize) || 15));

    const where = {};
    if (status === "active") where.isActive = true;
    else if (status === "inactive") where.isActive = false;

    if (rawCategoryId && rawCategoryId !== "all") {
      const parsedCat = Number(rawCategoryId);
      if (Number.isInteger(parsedCat) && parsedCat > 0) {
        where.categoryId = parsedCat;
      }
    }

    if (search) {
      where.OR = [
        { question: { contains: search, mode: "insensitive" } },
        { definition: { contains: search, mode: "insensitive" } },
        { option1: { contains: search, mode: "insensitive" } },
        { option2: { contains: search, mode: "insensitive" } },
        { option3: { contains: search, mode: "insensitive" } },
        { option4: { contains: search, mode: "insensitive" } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.question.count({ where }),
      prisma.question.findMany({
        where,
        orderBy: { id: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          category: {
            select: { id: true, name: true, slug: true, icon: true, isActive: true },
          },
        },
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        items,
        total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
  } catch (error) {
    return next(error);
  }
};

function validateQuestionPayload(body) {
  const question = String(body?.question || "").trim();
  const option1 = String(body?.option1 || "").trim();
  const option2 = String(body?.option2 || "").trim();
  const option3 = String(body?.option3 || "").trim();
  const option4 = String(body?.option4 || "").trim();
  const ans = Number(body?.ans);
  const definition = String(body?.definition || "").trim();
  const categoryId = Number(body?.categoryId);

  if (question.length < 5 || question.length > 500) {
    return { error: "Question text must be between 5 and 500 characters." };
  }
  if (!option1 || !option2 || !option3 || !option4) {
    return { error: "All four answer options (1–4) are required." };
  }
  if (!Number.isInteger(ans) || ans < 1 || ans > 4) {
    return { error: "Correct answer (ans) must be 1, 2, 3, or 4." };
  }
  if (definition.length < 5 || definition.length > 600) {
    return {
      error: "Explanation must be between 5 and 600 characters.",
    };
  }
  if (!Number.isInteger(categoryId) || categoryId < 1) {
    return { error: "Please select a valid quiz topic." };
  }

  return {
    data: {
      question,
      option1,
      option2,
      option3,
      option4,
      ans,
      definition,
      categoryId,
    },
  };
}

export const createAdminQuestion = async (req, res, next) => {
  try {
    const parsed = validateQuestionPayload(req.body);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    const category = await prisma.category.findUnique({
      where: { id: parsed.data.categoryId },
    });
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Selected quiz topic does not exist.",
      });
    }

    const duplicate = await prisma.question.findFirst({
      where: {
        question: { equals: parsed.data.question, mode: "insensitive" },
      },
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "This exact question already exists in the question bank.",
      });
    }

    const created = await prisma.question.create({
      data: {
        ...parsed.data,
        isActive: true,
      },
      include: {
        category: {
          select: { id: true, name: true, slug: true, icon: true, isActive: true },
        },
      },
    });

    return res.status(201).json({
      success: true,
      data: created,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAdminQuestion = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID.",
      });
    }

    const existing = await prisma.question.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    const parsed = validateQuestionPayload(req.body);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    const category = await prisma.category.findUnique({
      where: { id: parsed.data.categoryId },
    });
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Selected quiz topic does not exist.",
      });
    }

    const conflict = await prisma.question.findFirst({
      where: {
        id: { not: id },
        question: { equals: parsed.data.question, mode: "insensitive" },
      },
    });
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: "Another question already has this exact text.",
      });
    }

    const updated = await prisma.question.update({
      where: { id },
      data: parsed.data,
      include: {
        category: {
          select: { id: true, name: true, slug: true, icon: true, isActive: true },
        },
      },
    });

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const setQuestionStatusByAdmin = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID.",
      });
    }

    const existing = await prisma.question.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    const nextActive =
      req.body?.isActive !== undefined
        ? Boolean(req.body.isActive)
        : !existing.isActive;

    const updated = await prisma.question.update({
      where: { id },
      data: { isActive: nextActive },
      include: {
        category: {
          select: { id: true, name: true, slug: true, icon: true, isActive: true },
        },
      },
    });

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

// 5. FULL DATABASE RESET & RE-SEED (PROTECTED BY "DB RESET" CONFIRMATION)
export const resetDatabaseByAdmin = async (req, res, next) => {
  const confirmation =
    typeof req.body?.confirmation === "string" ? req.body.confirmation : "";

  if (confirmation !== DB_RESET_CONFIRMATION) {
    return res.status(400).json({
      success: false,
      message: `Confirmation text must match "${DB_RESET_CONFIRMATION}" exactly.`,
    });
  }

  if (isDatabaseResetInProgress) {
    return res.status(409).json({
      success: false,
      message: "A database reset is already in progress. Please wait.",
    });
  }

  isDatabaseResetInProgress = true;
  try {
    const summary = await resetAndSeedDatabase(prisma);
    const token = signToken({
      email: summary.admin.email,
      role: summary.admin.role,
    });

    return res.status(200).json({
      success: true,
      data: {
        message: `Database reset complete. Re-seeded Admin (${summary.admin.email}), ${summary.categoriesSeeded} categories, and ${summary.questionsSeeded} questions.`,
        token,
        ...summary,
      },
    });
  } catch (error) {
    return next(error);
  } finally {
    isDatabaseResetInProgress = false;
  }
};
