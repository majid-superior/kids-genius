import crypto from "node:crypto";
import prisma from "./prisma.js";

const BAYESIAN_PRIOR_ACCURACY = 0.25;
export const VALID_EVENT_RANKING_MODES = ["points", "accuracy", "rating"];
export const VALID_VERIFICATION_MODES = ["ADMIN_REVIEW", "AUTO_REFERRAL"];

const ALLOWED_FB_HOSTS = new Set([
  "facebook.com",
  "www.facebook.com",
  "m.facebook.com",
  "mbasic.facebook.com",
  "web.facebook.com",
  "fb.com",
  "www.fb.com",
  "fb.watch",
  "www.fb.watch",
]);

export function slugifyEventTitle(value = "") {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

export function generateShareCode() {
  const random = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `KG${random}`;
}

export function normalizeEventRankingMode(mode, fallback = "points") {
  const cleaned = String(mode || "")
    .trim()
    .toLowerCase();
  return VALID_EVENT_RANKING_MODES.includes(cleaned) ? cleaned : fallback;
}

export function normalizeVerificationMode(mode, fallback = "ADMIN_REVIEW") {
  const cleaned = String(mode || "")
    .trim()
    .toUpperCase();
  return VALID_VERIFICATION_MODES.includes(cleaned) ? cleaned : fallback;
}

export function getEventPhase(event, now = new Date()) {
  const nowMs = now.getTime();
  const startMs = new Date(event.startDate).getTime();
  const endMs = new Date(event.endDate).getTime();
  if (nowMs < startMs) return "UPCOMING";
  if (nowMs <= endMs) return "ACTIVE";
  return "ENDED";
}

export function getRewardForRank(event, rank) {
  if (rank === 1) return event.reward1st;
  if (rank === 2) return event.reward2nd;
  if (rank === 3) return event.reward3rd;
  return null;
}

export function validateFacebookPostUrl(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) {
    return { valid: false, message: "Please paste your Facebook post link." };
  }
  if (trimmed.length > 500) {
    return { valid: false, message: "Facebook post URL is too long." };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed;
  try {
    parsed = new URL(withProtocol);
  } catch {
    return {
      valid: false,
      message: "Please enter a valid Facebook post link (e.g., https://www.facebook.com/share/p/...).",
    };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { valid: false, message: "URL must start with https:// or http://." };
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_FB_HOSTS.has(host)) {
    if (
      parsed.pathname.includes("/events/") ||
      host.includes("kids-genius")
    ) {
      return {
        valid: false,
        message:
          "That is the Kids Genius event link. Please paste the link to your Facebook post instead (on your Facebook post, tap Share → Copy link).",
      };
    }
    return {
      valid: false,
      message:
        "Link must be a Facebook post URL (facebook.com, m.facebook.com, or fb.watch).",
    };
  }

  const path = parsed.pathname.replace(/\/+$/, "");
  if (!path || path === "" || path === "/sharer/sharer.php" || path === "/sharer.php") {
    return {
      valid: false,
      message:
        "Please paste the direct link to your shared Facebook post (not the Facebook homepage or sharer link).",
    };
  }

  return { valid: true, normalizedUrl: parsed.toString() };
}

export async function buildEventStandings(event) {
  const participants = await prisma.eventParticipant.findMany({
    where: { eventId: event.id },
    include: {
      user: {
        select: {
          email: true,
          name: true,
          isActive: true,
          role: true,
        },
      },
    },
    orderBy: { joinedAt: "asc" },
  });

  const activeParticipants = participants.filter(
    (p) => p.user && p.user.isActive && p.user.role === "USER"
  );

  if (activeParticipants.length === 0) {
    return {
      standings: [],
      eligibleCount: 0,
      totalParticipants: 0,
      byEmail: new Map(),
    };
  }

  const participantEmails = activeParticipants.map((p) => p.userEmail);
  const attemptWhere = {
    userEmail: { in: participantEmails },
    createdAt: {
      gte: new Date(event.startDate),
      lte: new Date(event.endDate),
    },
  };
  if (event.categoryId) {
    attemptWhere.categoryId = event.categoryId;
  }

  const grouped = await prisma.quizAttempt.groupBy({
    by: ["userEmail"],
    where: attemptWhere,
    _count: { id: true },
    _sum: { score: true, totalQuestions: true },
    _avg: { percentage: true },
    _max: { score: true, createdAt: true },
  });

  const statsByEmail = new Map(grouped.map((row) => [row.userEmail, row]));
  const rankingMode = normalizeEventRankingMode(event.rankingMode, "points");
  const minQuizzes = Math.max(1, Number(event.minQuizzes) || 1);
  const smoothingQuestions = Math.max(10, minQuizzes * 10);

  const rawRows = activeParticipants.map((p) => {
    const stat = statsByEmail.get(p.userEmail);
    const quizzesPlayed = stat?._count?.id || 0;
    const totalScore = stat?._sum?.score || 0;
    const totalQuestions = stat?._sum?.totalQuestions || 0;
    const avgPercentage =
      totalQuestions > 0
        ? Math.round((totalScore / totalQuestions) * 1000) / 10
        : Math.round((stat?._avg?.percentage || 0) * 10) / 10;
    const geniusRating =
      Math.round(
        ((totalScore + smoothingQuestions * BAYESIAN_PRIOR_ACCURACY) /
          (totalQuestions + smoothingQuestions)) *
          1000
      ) / 10;

    const meetsMinQuizzes = quizzesPlayed >= minQuizzes;
    const shareVerified =
      !event.requireFacebookShare || p.shareStatus === "VERIFIED";
    const eligible = meetsMinQuizzes && shareVerified;

    let ineligibleReason = null;
    if (!shareVerified && !meetsMinQuizzes) {
      ineligibleReason = `Verify Facebook share & finish ${minQuizzes - quizzesPlayed} more quiz${minQuizzes - quizzesPlayed === 1 ? "" : "zes"}`;
    } else if (!shareVerified) {
      ineligibleReason =
        p.shareStatus === "PENDING_REVIEW"
          ? "Facebook share pending verification"
          : p.shareStatus === "REJECTED"
            ? "Facebook share rejected — please resubmit"
            : "Facebook share verification required";
    } else if (!meetsMinQuizzes) {
      const remaining = minQuizzes - quizzesPlayed;
      ineligibleReason = `Complete ${remaining} more quiz${remaining === 1 ? "" : "zes"} to qualify`;
    }

    return {
      participantId: p.id,
      email: p.userEmail,
      name: p.user.name,
      shareCode: p.shareCode,
      shareStatus: p.shareStatus,
      fbShareClickedAt: p.fbShareClickedAt,
      fbPostUrl: p.fbPostUrl,
      fbSubmittedAt: p.fbSubmittedAt,
      shareReviewNote: p.shareReviewNote,
      shareVerifiedAt: p.shareVerifiedAt,
      shareVerifiedBy: p.shareVerifiedBy,
      referralClicks: p.referralClicks,
      joinedAt: p.joinedAt,
      quizzesPlayed,
      totalScore,
      totalQuestions,
      avgPercentage,
      geniusRating,
      bestScore: stat?._max?.score || 0,
      lastPlayedAt: stat?._max?.createdAt || null,
      meetsMinQuizzes,
      shareVerified,
      eligible,
      ineligibleReason,
    };
  });

  rawRows.sort((a, b) => {
    if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;

    if (rankingMode === "accuracy") {
      if (b.avgPercentage !== a.avgPercentage)
        return b.avgPercentage - a.avgPercentage;
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (b.quizzesPlayed !== a.quizzesPlayed)
        return b.quizzesPlayed - a.quizzesPlayed;
    } else if (rankingMode === "rating") {
      if (b.geniusRating !== a.geniusRating)
        return b.geniusRating - a.geniusRating;
      if (b.avgPercentage !== a.avgPercentage)
        return b.avgPercentage - a.avgPercentage;
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    } else {
      // "points"
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (b.avgPercentage !== a.avgPercentage)
        return b.avgPercentage - a.avgPercentage;
      if (b.quizzesPlayed !== a.quizzesPlayed)
        return b.quizzesPlayed - a.quizzesPlayed;
    }

    return new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime();
  });

  let nextRank = 1;
  const standings = rawRows.map((row, idx) => ({
    rank: row.eligible ? nextRank++ : null,
    position: idx + 1,
    potentialReward: row.eligible && nextRank - 1 <= 3 ? getRewardForRank(event, nextRank - 1) : null,
    ...row,
  }));

  const eligibleCount = nextRank - 1;
  const byEmail = new Map(standings.map((item) => [item.email, item]));

  return {
    standings,
    eligibleCount,
    totalParticipants: standings.length,
    byEmail,
  };
}

export async function resolveEventWinners(event) {
  if (event.winners && event.winners.length > 0) {
    return {
      isFinalized: Boolean(event.winnersFinalizedAt),
      winners: event.winners
        .slice()
        .sort((a, b) => a.rank - b.rank)
        .map((w) => ({
          id: w.id,
          rank: w.rank,
          name: w.userName,
          reward: w.reward,
          totalScore: w.totalScore,
          totalQuestions: w.totalQuestions,
          avgPercentage: w.avgPercentage,
          quizzesPlayed: w.quizzesPlayed,
          rewardAwarded: w.rewardAwarded,
        })),
    };
  }

  if (getEventPhase(event) !== "ENDED") {
    return { isFinalized: false, winners: [] };
  }

  // Compute provisional top 3 from eligible participants when ended but not yet finalized by admin
  const { standings } = await buildEventStandings(event);
  const top3 = standings
    .filter((entry) => entry.eligible && entry.rank && entry.rank <= 3)
    .slice(0, 3)
    .map((entry) => ({
      id: null,
      rank: entry.rank,
      name: entry.name,
      reward: getRewardForRank(event, entry.rank),
      totalScore: entry.totalScore,
      totalQuestions: entry.totalQuestions,
      avgPercentage: entry.avgPercentage,
      quizzesPlayed: entry.quizzesPlayed,
      rewardAwarded: false,
    }));

  return {
    isFinalized: Boolean(event.winnersFinalizedAt),
    winners: top3,
  };
}

export function formatPublicEventSummary(event, extra = {}) {
  const phase = getEventPhase(event);
  const shareImageMeta = event.shareImage || null;
  const shareImageVersion = shareImageMeta?.updatedAt
    ? new Date(shareImageMeta.updatedAt).getTime()
    : null;
  return {
    id: event.id,
    title: event.title,
    slug: event.slug,
    description: event.description,
    startDate: event.startDate,
    endDate: event.endDate,
    phase,
    rankingMode: event.rankingMode,
    minQuizzes: event.minQuizzes,
    reward1st: event.reward1st,
    reward2nd: event.reward2nd,
    reward3rd: event.reward3rd,
    requireFacebookShare: event.requireFacebookShare,
    fbVerificationMode: event.fbVerificationMode,
    winnersFinalizedAt: event.winnersFinalizedAt,
    hasShareImage: Boolean(shareImageMeta),
    shareImageName: shareImageMeta?.fileName || null,
    shareImageVersion,
    category: event.category
      ? {
          id: event.category.id,
          name: event.category.name,
          slug: event.category.slug,
          icon: event.category.icon || "📚",
        }
      : null,
    participantCount:
      extra.participantCount ?? event._count?.participants ?? 0,
    ...extra,
  };
}
