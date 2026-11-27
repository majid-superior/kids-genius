import prisma from "../lib/prisma.js";
import { hashPassword, verifyPassword, normalizeEmail } from "../lib/auth.js";
import { buildLeaderboard } from "../lib/leaderboard.js";

export const getUserDashboard = async (req, res, next) => {
  try {
    const email = req.user.email;

    const [history, { entries, byEmail }] = await Promise.all([
      prisma.quizAttempt.findMany({
        where: { userEmail: email },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      buildLeaderboard(),
    ]);

    const rankedSelf = byEmail.get(email);
    let quizzesPlayed = 0;
    let totalScore = 0;
    let totalQuestions = 0;
    let bestScore = 0;
    let avgPercentage = 0;

    if (rankedSelf) {
      quizzesPlayed = rankedSelf.quizzesPlayed;
      totalScore = rankedSelf.totalScore;
      totalQuestions = rankedSelf.totalQuestions;
      bestScore = rankedSelf.bestScore;
      avgPercentage = rankedSelf.avgPercentage;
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
      avgPercentage = Math.round((agg._avg.percentage || 0) * 10) / 10;
    }

    const publicLeaderboard = entries.slice(0, 20).map((item) => ({
      rank: item.rank,
      name: item.name,
      isCurrentUser: item.email === email,
      quizzesPlayed: item.quizzesPlayed,
      totalScore: item.totalScore,
      totalQuestions: item.totalQuestions,
      avgPercentage: item.avgPercentage,
      bestScore: item.bestScore,
    }));

    return res.status(200).json({
      success: true,
      data: {
        profile: req.user,
        stats: {
          rank: rankedSelf ? rankedSelf.rank : null,
          totalRankedPlayers: entries.length,
          quizzesPlayed,
          totalScore,
          totalQuestions,
          avgPercentage,
          bestScore,
        },
        history,
        leaderboard: publicLeaderboard,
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

    const attempt = await prisma.quizAttempt.create({
      data: {
        userEmail: req.user.email,
        categoryId,
        topicName,
        topicIcon,
        score,
        totalQuestions,
        percentage,
        durationSec,
      },
    });

    const { entries, byEmail } = await buildLeaderboard();
    const selfRank = byEmail.get(req.user.email);

    return res.status(201).json({
      success: true,
      data: {
        attempt,
        rank: selfRank ? selfRank.rank : null,
        totalRankedPlayers: entries.length,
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
