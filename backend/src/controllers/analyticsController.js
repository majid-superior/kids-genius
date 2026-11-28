import prisma from "../lib/prisma.js";
import { verifyToken } from "../lib/auth.js";
import {
  normalizeVisitorId,
  sanitizeVisitPath,
  getUtcDateKey,
} from "../lib/visitor.js";

async function resolveOptionalActiveUserEmail(req) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) return null;

  const token = authHeader.slice(7).trim();
  const decoded = verifyToken(token);
  if (!decoded?.sub) return null;

  const user = await prisma.user.findUnique({
    where: { email: decoded.sub },
    select: {
      email: true,
      role: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) return null;
  return user;
}

// POST /api/analytics/visit
export const recordVisit = async (req, res, next) => {
  try {
    const visitorId = normalizeVisitorId(req.body?.visitorId);
    if (!visitorId) {
      return res.status(400).json({
        success: false,
        message:
          "Valid visitorId is required (12–64 alphanumeric, hyphen, or underscore characters).",
      });
    }

    const lastPath = sanitizeVisitPath(req.body?.path);

    // Skip admin portal navigation so dashboard refreshes do not inflate learner traffic
    if (lastPath === "/admin" || lastPath.startsWith("/admin/")) {
      return res.status(200).json({
        success: true,
        data: { tracked: false, reason: "admin_route" },
      });
    }

    const authUser = await resolveOptionalActiveUserEmail(req);
    if (authUser?.role === "ADMIN") {
      return res.status(200).json({
        success: true,
        data: { tracked: false, reason: "admin_account" },
      });
    }

    const authenticatedEmail = authUser?.role === "USER" ? authUser.email : null;
    const now = new Date();
    const visitDate = getUtcDateKey(now);

    const [visit] = await Promise.all([
      prisma.dailyVisitor.upsert({
        where: {
          visitDate_visitorId: {
            visitDate,
            visitorId,
          },
        },
        create: {
          visitDate,
          visitorId,
          userEmail: authenticatedEmail,
          pageViews: 1,
          quizzesDone: 0,
          lastPath,
        },
        update: {
          pageViews: { increment: 1 },
          lastPath,
          ...(authenticatedEmail ? { userEmail: authenticatedEmail } : {}),
        },
      }),
      authenticatedEmail
        ? prisma.user.update({
            where: { email: authenticatedEmail },
            data: { lastLoginAt: now },
          })
        : Promise.resolve(null),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        tracked: true,
        visitDate: visit.visitDate,
        pageViews: visit.pageViews,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/analytics/guest-attempt
export const recordGuestAttempt = async (req, res, next) => {
  try {
    const visitorId = normalizeVisitorId(req.body?.visitorId);
    if (!visitorId) {
      return res.status(400).json({
        success: false,
        message:
          "Valid visitorId is required (12–64 alphanumeric, hyphen, or underscore characters).",
      });
    }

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
      if (
        Number.isFinite(parsedDuration) &&
        parsedDuration >= 0 &&
        parsedDuration <= 7200
      ) {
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
    const visitDate = getUtcDateKey();

    const [attempt] = await Promise.all([
      prisma.quizAttempt.create({
        data: {
          userEmail: null,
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
      prisma.dailyVisitor.upsert({
        where: {
          visitDate_visitorId: {
            visitDate,
            visitorId,
          },
        },
        create: {
          visitDate,
          visitorId,
          userEmail: null,
          pageViews: 1,
          quizzesDone: 1,
          lastPath: "/quiz",
        },
        update: {
          quizzesDone: { increment: 1 },
          lastPath: "/quiz",
        },
      }),
    ]);

    const guestAgg = await prisma.quizAttempt.aggregate({
      where: {
        visitorId,
        userEmail: null,
      },
      _count: { id: true },
      _sum: { score: true, totalQuestions: true },
      _max: { score: true },
      _avg: { percentage: true },
    });

    return res.status(201).json({
      success: true,
      data: {
        attempt,
        guestStats: {
          quizzesPlayed: guestAgg._count.id || 0,
          totalScore: guestAgg._sum.score || 0,
          totalQuestions: guestAgg._sum.totalQuestions || 0,
          bestScore: guestAgg._max.score || 0,
          avgPercentage: Math.round((guestAgg._avg.percentage || 0) * 10) / 10,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};
