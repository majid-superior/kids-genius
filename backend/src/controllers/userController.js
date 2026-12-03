import prisma from "../lib/prisma.js";
import { hashPassword, verifyPassword, normalizeEmail } from "../lib/auth.js";
import { buildLeaderboard } from "../lib/leaderboard.js";
import { normalizeVisitorId, getUtcDateKey } from "../lib/visitor.js";

export const getUserDashboard = async (req, res, next) => {
  try {
    const email = req.user.email;

    const [history, leaderboardData] = await Promise.all([
      prisma.quizAttempt.findMany({
        where: { userEmail: email },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      buildLeaderboard(),
    ]);

    const {
      entries,
      byEmail,
      mode: leaderboardMode,
      defaultMode: leaderboardDefaultMode,
      minQuizzes: leaderboardMinQuizzes,
      qualifiedCount,
    } = leaderboardData;

    const rankedSelf = byEmail.get(email);
    let quizzesPlayed = 0;
    let totalScore = 0;
    let totalQuestions = 0;
    let bestScore = 0;
    let avgPercentage = 0;
    let geniusRating = 0;

    if (rankedSelf) {
      quizzesPlayed = rankedSelf.quizzesPlayed;
      totalScore = rankedSelf.totalScore;
      totalQuestions = rankedSelf.totalQuestions;
      bestScore = rankedSelf.bestScore;
      avgPercentage = rankedSelf.avgPercentage;
      geniusRating = rankedSelf.geniusRating;
    } else if (history.length > 0) {
      const agg = await prisma.quizAttempt.aggregate({
        where: { userEmail: email },
        _count: { id: true },
        _sum: { score: true, totalQuestions: true },
        _avg: { percentage: true },
        _max: { score: true },
      });
      quizzesPlayed = agg._count.id || 0;
      totalScore = agg._sum.score || 0;
      totalQuestions = agg._sum.totalQuestions || 0;
      bestScore = agg._max.score || 0;
      avgPercentage =
        totalQuestions > 0
          ? Math.round((totalScore / totalQuestions) * 1000) / 10
          : Math.round((agg._avg.percentage || 0) * 10) / 10;
    }

    const publicLeaderboard = entries.slice(0, 20).map((item) => ({
      rank: item.rank,
      qualified: item.qualified,
      quizzesNeeded: item.quizzesNeeded,
      name: item.name,
      isCurrentUser: item.email === email,
      quizzesPlayed: item.quizzesPlayed,
      totalScore: item.totalScore,
      totalQuestions: item.totalQuestions,
      avgPercentage: item.avgPercentage,
      geniusRating: item.geniusRating,
      bestScore: item.bestScore,
    }));

    return res.status(200).json({
      success: true,
      data: {
        profile: req.user,
        stats: {
          rank: rankedSelf ? rankedSelf.rank : null,
          qualified: rankedSelf ? rankedSelf.qualified : false,
          quizzesNeeded: rankedSelf ? rankedSelf.quizzesNeeded : 0,
          totalRankedPlayers: qualifiedCount,
          totalPlayers: entries.length,
          leaderboardMode,
          leaderboardDefaultMode,
          leaderboardMinQuizzes,
          quizzesPlayed,
          totalScore,
          totalQuestions,
          avgPercentage,
          geniusRating,
          bestScore,
        },
        history,
        leaderboard: publicLeaderboard,
        leaderboardMeta: {
          mode: leaderboardMode,
          defaultMode: leaderboardDefaultMode,
          minQuizzes: leaderboardMinQuizzes,
          qualifiedCount,
          totalPlayers: entries.length,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const recordQuizAttempt = async (req, res, next) => {
  try {
    const rawSlug = String(req.body?.categorySlug || "all")
      .trim()
      .toLowerCase();
    const score = Number(req.body?.score);
    const totalQuestions = Number(req.body?.totalQuestions);
    const rawDuration = req.body?.durationSec;

    if (
      !Number.isInteger(totalQuestions) ||
      totalQuestions < 1 ||
      totalQuestions > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "totalQuestions must be an integer between 1 and 50.",
      });
    }

    if (!Number.isInteger(score) || score < 0 || score > totalQuestions) {
      return res.status(400).json({
        success: false,
        message: "score must be an integer between 0 and totalQuestions.",
      });
    }

    let durationSec = null;
    if (rawDuration !== undefined && rawDuration !== null) {
      const parsedDuration = Math.round(Number(rawDuration));
      if (Number.isFinite(parsedDuration) && parsedDuration >= 0 && parsedDuration <= 7200) {
        durationSec = parsedDuration;
      }
    }

    let categoryId = null;
    let topicName = "All Topics";
    let topicIcon = "🎲";

    if (rawSlug && rawSlug !== "all") {
      const category = await prisma.category.findUnique({
        where: { slug: rawSlug },
      });
      if (category) {
        categoryId = category.id;
        topicName = category.name;
        topicIcon = category.icon || "📚";
      }
    }

    const percentage = Math.round((score / totalQuestions) * 1000) / 10;
    const visitorId = normalizeVisitorId(req.body?.visitorId) || null;
    const visitDate = getUtcDateKey();

    const [attempt] = await Promise.all([
      prisma.quizAttempt.create({
        data: {
          userEmail: req.user.email,
          visitorId,
          categoryId,
          topicName,
          topicIcon,
          score,
          totalQuestions,
          percentage,
          durationSec,
        },
      }),
      visitorId && req.user.role === "USER"
        ? prisma.dailyVisitor.upsert({
            where: {
              visitDate_visitorId: {
                visitDate,
                visitorId,
              },
            },
            create: {
              visitDate,
              visitorId,
              userEmail: req.user.email,
              pageViews: 1,
              quizzesDone: 1,
              lastPath: "/quiz",
            },
            update: {
              quizzesDone: { increment: 1 },
              userEmail: req.user.email,
              lastPath: "/quiz",
            },
          })
        : Promise.resolve(null),
    ]);

    const { byEmail, qualifiedCount, mode, minQuizzes } = await buildLeaderboard();
    const selfRank = byEmail.get(req.user.email);

    return res.status(201).json({
      success: true,
      data: {
        attempt,
        rank: selfRank ? selfRank.rank : null,
        qualified: selfRank ? selfRank.qualified : false,
        quizzesNeeded: selfRank ? selfRank.quizzesNeeded : 0,
        leaderboardMode: mode,
        leaderboardMinQuizzes: minQuizzes,
        totalRankedPlayers: qualifiedCount,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    if (
      req.body?.email !== undefined &&
      normalizeEmail(req.body.email) !== req.user.email
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Email address is your unique primary key and cannot be changed.",
      });
    }

    const name = String(req.body?.name || "").trim();
    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({
        success: false,
        message: "Full name must be between 2 and 80 characters.",
      });
    }

    const updated = await prisma.user.update({
      where: { email: req.user.email },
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
      data: { user: updated },
    });
  } catch (error) {
    return next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const currentPassword = String(req.body?.currentPassword || "");
    const newPassword = String(req.body?.newPassword || "");

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password and new password are required.",
      });
    }

    if (newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters long.",
      });
    }

    const record = await prisma.user.findUnique({
      where: { email: req.user.email },
    });

    if (!record || !verifyPassword(currentPassword, record.passwordHash)) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    await prisma.user.update({
      where: { email: req.user.email },
      data: { passwordHash: hashPassword(newPassword) },
    });

    return res.status(200).json({
      success: true,
      data: { message: "Password updated successfully." },
    });
  } catch (error) {
    return next(error);
  }
};

export const syncGuestProgress = async (req, res, next) => {
  try {
    const visitorId = normalizeVisitorId(req.body?.visitorId);
    if (!visitorId) {
      return res.status(400).json({
        success: false,
        message:
          "Valid visitorId is required (12–64 alphanumeric, hyphen, or underscore characters).",
      });
    }

    if (req.user.role !== "USER") {
      return res.status(200).json({
        success: true,
        data: {
          syncedCount: 0,
          rank: null,
          totalRankedPlayers: 0,
        },
      });
    }

    // 1. Claim existing server-saved guest attempts for this visitorId
    const claimed = await prisma.quizAttempt.updateMany({
      where: {
        visitorId,
        userEmail: null,
      },
      data: {
        userEmail: req.user.email,
      },
    });

    let syncedCount = claimed.count || 0;

    // 2. Import any offline/unsaved local guest attempts (fallback)
    const rawLocal = Array.isArray(req.body?.localAttempts)
      ? req.body.localAttempts.slice(0, 25)
      : [];
    const unsavedCandidates = rawLocal.filter(
      (item) => item && typeof item === "object" && !item.serverSaved
    );

    if (unsavedCandidates.length > 0) {
      const categories = await prisma.category.findMany({
        select: { id: true, slug: true, name: true, icon: true },
      });
      const catBySlug = new Map(categories.map((c) => [c.slug, c]));

      const nowMs = Date.now();
      const oneYearAgoMs = nowMs - 365 * 24 * 60 * 60 * 1000;
      const validOfflineRows = [];

      for (const item of unsavedCandidates) {
        const totalQuestions = Number(item.totalQuestions);
        const score = Number(item.score);
        if (
          !Number.isInteger(totalQuestions) ||
          totalQuestions < 1 ||
          totalQuestions > 50
        ) {
          continue;
        }
        if (!Number.isInteger(score) || score < 0 || score > totalQuestions) {
          continue;
        }

        let durationSec = null;
        if (item.durationSec !== undefined && item.durationSec !== null) {
          const parsedDur = Math.round(Number(item.durationSec));
          if (
            Number.isFinite(parsedDur) &&
            parsedDur >= 0 &&
            parsedDur <= 7200
          ) {
            durationSec = parsedDur;
          }
        }

        const rawSlug = String(item.categorySlug || "all")
          .trim()
          .toLowerCase();
        let categoryId = null;
        let topicName = "All Topics";
        let topicIcon = "🎲";

        if (rawSlug && rawSlug !== "all") {
          const cat = catBySlug.get(rawSlug);
          if (cat) {
            categoryId = cat.id;
            topicName = cat.name;
            topicIcon = cat.icon || "📚";
          }
        }

        let createdAt = new Date();
        if (item.createdAt) {
          const parsedDate = new Date(item.createdAt);
          const ts = parsedDate.getTime();
          if (
            Number.isFinite(ts) &&
            ts >= oneYearAgoMs &&
            ts <= nowMs + 5 * 60 * 1000
          ) {
            createdAt = parsedDate;
          }
        }

        const percentage = Math.round((score / totalQuestions) * 1000) / 10;
        validOfflineRows.push({
          userEmail: req.user.email,
          visitorId,
          categoryId,
          topicName,
          topicIcon,
          score,
          totalQuestions,
          percentage,
          durationSec,
          createdAt,
        });
      }

      if (validOfflineRows.length > 0) {
        const inserted = await prisma.quizAttempt.createMany({
          data: validOfflineRows,
        });
        syncedCount += inserted.count || 0;
      }
    }

    // 3. Link anonymous DailyVisitor rows for this browser to the user account
    //    and ensure today's signed-in DailyVisitor row exists
    const todayKey = getUtcDateKey();
    await Promise.all([
      prisma.dailyVisitor.updateMany({
        where: {
          visitorId,
          userEmail: null,
        },
        data: {
          userEmail: req.user.email,
        },
      }),
      prisma.dailyVisitor.upsert({
        where: {
          visitDate_visitorId: {
            visitDate: todayKey,
            visitorId,
          },
        },
        create: {
          visitDate: todayKey,
          visitorId,
          userEmail: req.user.email,
          pageViews: 1,
          quizzesDone: 0,
          lastPath: "/dashboard",
        },
        update: {
          userEmail: req.user.email,
        },
      }),
    ]);

    // 4. Recompute leaderboard rank
    const { byEmail, qualifiedCount } = await buildLeaderboard();
    const selfRank = byEmail.get(req.user.email);

    return res.status(200).json({
      success: true,
      data: {
        syncedCount,
        rank: selfRank ? selfRank.rank : null,
        qualified: selfRank ? selfRank.qualified : false,
        quizzesNeeded: selfRank ? selfRank.quizzesNeeded : 0,
        totalRankedPlayers: qualifiedCount,
      },
    });
  } catch (error) {
    return next(error);
  }
};
