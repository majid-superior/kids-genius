import crypto from "node:crypto";
import prisma from "../lib/prisma.js";
import { verifyToken } from "../lib/auth.js";
import { normalizeVisitorId } from "../lib/visitor.js";
import {
  buildEventStandings,
  formatPublicEventSummary,
  generateShareCode,
  getEventPhase,
  getRewardForRank,
  normalizeEventRankingMode,
  normalizeVerificationMode,
  resolveEventWinners,
  slugifyEventTitle,
  validateFacebookPostUrl,
} from "../lib/events.js";

const MAX_SHARE_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB

const SHARE_IMAGE_META_SELECT = {
  id: true,
  mimeType: true,
  fileName: true,
  updatedAt: true,
};

function hasValidImageMagicBytes(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/gif") {
    return (
      buffer[0] === 0x47 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x38
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

function parseEventShareImageInput(rawImage) {
  if (rawImage === undefined || rawImage === null) {
    return { provided: false, data: null };
  }
  if (typeof rawImage !== "object") {
    return { error: "Invalid event picture format." };
  }

  const dataUrl = String(rawImage.dataUrl || "").trim();
  const match = dataUrl.match(
    /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/
  );
  if (!match) {
    return {
      error: "Event picture must be a valid JPG, PNG, WebP, or GIF image.",
    };
  }

  const mimeType = match[1] === "image/jpg" ? "image/jpeg" : match[1];
  const base64Clean = match[2].replace(/\s+/g, "");
  const buffer = Buffer.from(base64Clean, "base64");

  if (buffer.length < 32) {
    return { error: "Uploaded event picture is empty or corrupted." };
  }
  if (buffer.length > MAX_SHARE_IMAGE_BYTES) {
    return { error: "Event picture must be 3 MB or smaller." };
  }
  if (!hasValidImageMagicBytes(buffer, mimeType)) {
    return {
      error: "Uploaded file content does not match a valid JPG, PNG, WebP, or GIF image.",
    };
  }

  const rawFileName = String(rawImage.fileName || "")
    .trim()
    .replace(/[^\w.\-\s()]/g, "")
    .slice(0, 120);

  return {
    provided: true,
    data: {
      data: buffer,
      mimeType,
      fileName: rawFileName || `event-image.${mimeType.split("/")[1]}`,
    },
  };
}

function getImageDimensions(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 24) return null;
  try {
    if (mimeType === "image/png" && buffer.length >= 24) {
      const width = buffer.readUInt32BE(16);
      const height = buffer.readUInt32BE(20);
      if (width > 0 && height > 0) return { width, height };
    }
    if (mimeType === "image/gif" && buffer.length >= 10) {
      const width = buffer.readUInt16LE(6);
      const height = buffer.readUInt16LE(8);
      if (width > 0 && height > 0) return { width, height };
    }
    if (mimeType === "image/jpeg") {
      let offset = 2;
      while (offset + 9 < buffer.length) {
        if (buffer[offset] !== 0xff) break;
        const marker = buffer[offset + 1];
        if (
          marker === 0xc0 ||
          marker === 0xc1 ||
          marker === 0xc2 ||
          marker === 0xc3
        ) {
          const height = buffer.readUInt16BE(offset + 5);
          const width = buffer.readUInt16BE(offset + 7);
          if (width > 0 && height > 0) return { width, height };
          break;
        }
        if (marker === 0xd8 || marker === 0xd9 || marker === 0x01) {
          offset += 2;
          continue;
        }
        const segLen = buffer.readUInt16BE(offset + 2);
        if (segLen < 2) break;
        offset += 2 + segLen;
      }
    }
    if (mimeType === "image/webp" && buffer.length >= 30) {
      const chunk = buffer.subarray(12, 16).toString("ascii");
      if (chunk === "VP8X" && buffer.length >= 30) {
        const width = 1 + buffer.readUIntLE(24, 3);
        const height = 1 + buffer.readUIntLE(27, 3);
        if (width > 0 && height > 0) return { width, height };
      } else if (chunk === "VP8 " && buffer.length >= 30) {
        const width = buffer.readUInt16LE(26) & 0x3fff;
        const height = buffer.readUInt16LE(28) & 0x3fff;
        if (width > 0 && height > 0) return { width, height };
      } else if (chunk === "VP8L" && buffer.length >= 25) {
        const bits = buffer.readUInt32LE(21);
        const width = (bits & 0x3fff) + 1;
        const height = ((bits >> 14) & 0x3fff) + 1;
        if (width > 0 && height > 0) return { width, height };
      }
    }
  } catch {
    return null;
  }
  return null;
}

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getBackendBaseUrl(req) {
  const forwardedProto = String(req.headers["x-forwarded-proto"] || "")
    .split(",")[0]
    .trim();
  const proto = forwardedProto || req.protocol || "http";
  const host = String(req.headers["x-forwarded-host"] || req.get("host") || "")
    .split(",")[0]
    .trim();
  return `${proto}://${host}`;
}

function resolveFrontendBaseUrl(req) {
  const explicit = String(process.env.FRONTEND_URL || "")
    .trim()
    .replace(/\/+$/, "");
  if (explicit) return explicit;

  const origins = String(process.env.CORS_ORIGIN || "")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  const reqHost = String(req.headers["x-forwarded-host"] || req.get("host") || "")
    .toLowerCase();
  const isLocalRequest =
    reqHost.includes("localhost") || reqHost.includes("127.0.0.1");

  if (isLocalRequest) {
    const localOrigin = origins.find(
      (o) => o.includes("localhost") || o.includes("127.0.0.1")
    );
    return localOrigin || "http://localhost:5173";
  }

  const publicOrigin = origins.find(
    (o) => !o.includes("localhost") && !o.includes("127.0.0.1")
  );
  return publicOrigin || origins[0] || "https://kids-genius-majid-superior.netlify.app";
}

function getOptionalUser(req) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) return null;
  try {
    const token = authHeader.slice(7).trim();
    const decoded = verifyToken(token);
    if (decoded?.sub) {
      return { email: decoded.sub, role: decoded.role || "USER" };
    }
  } catch {
    // Ignore invalid/expired token on public endpoints
  }
  return null;
}

function buildVisitorHash(req) {
  const ip =
    (req.headers["x-forwarded-for"] || "").toString().split(",")[0].trim() ||
    req.ip ||
    "unknown";
  const ua = (req.headers["user-agent"] || "").toString().slice(0, 120);
  return crypto
    .createHash("sha256")
    .update(`${ip}|${ua}`)
    .digest("hex")
    .slice(0, 32);
}

async function parseAndValidateEventInput(body, { excludeEventId = null } = {}) {
  const title = String(body?.title || "").trim();
  const description = String(body?.description || "").trim();
  const rawSlug = String(body?.slug || "").trim();
  const slug = slugifyEventTitle(rawSlug || title);
  const startDate = new Date(body?.startDate);
  const endDate = new Date(body?.endDate);

  const reward1st = String(body?.reward1st || "").trim();
  const reward2nd = String(body?.reward2nd || "").trim();
  const reward3rd = String(body?.reward3rd || "").trim();

  if (title.length < 3 || title.length > 120) {
    return { error: "Event title must be between 3 and 120 characters." };
  }
  if (!slug || slug.length < 2) {
    return { error: "Please provide a valid URL slug for the event share link." };
  }
  if (description.length < 10 || description.length > 2000) {
    return { error: "Event description must be between 10 and 2000 characters." };
  }
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return { error: "Valid start date and end date are required." };
  }
  if (endDate.getTime() <= startDate.getTime()) {
    return { error: "Event end date must be after the start date." };
  }
  if (!reward1st || reward1st.length > 160) {
    return { error: "1st place reward is required (max 160 characters)." };
  }
  if (!reward2nd || reward2nd.length > 160) {
    return { error: "2nd place reward is required (max 160 characters)." };
  }
  if (!reward3rd || reward3rd.length > 160) {
    return { error: "3rd place reward is required (max 160 characters)." };
  }

  let categoryId = null;
  if (
    body?.categoryId !== undefined &&
    body?.categoryId !== null &&
    body?.categoryId !== "" &&
    body?.categoryId !== "all"
  ) {
    const parsedCatId = Number(body.categoryId);
    if (!Number.isInteger(parsedCatId) || parsedCatId < 1) {
      return { error: "Invalid quiz topic selected." };
    }
    const category = await prisma.category.findUnique({
      where: { id: parsedCatId },
      select: { id: true },
    });
    if (!category) {
      return { error: "Selected quiz topic was not found." };
    }
    categoryId = parsedCatId;
  }

  const parsedMinQuizzes =
    body?.minQuizzes !== undefined && body?.minQuizzes !== ""
      ? Number(body.minQuizzes)
      : 1;
  if (
    !Number.isInteger(parsedMinQuizzes) ||
    parsedMinQuizzes < 1 ||
    parsedMinQuizzes > 50
  ) {
    return { error: "Minimum quizzes must be a whole number between 1 and 50." };
  }

  const rankingMode = normalizeEventRankingMode(body?.rankingMode, "points");
  const requireFacebookShare =
    typeof body?.requireFacebookShare === "boolean"
      ? body.requireFacebookShare
      : true;
  const fbVerificationMode = normalizeVerificationMode(
    body?.fbVerificationMode,
    "ADMIN_REVIEW"
  );

  const duplicateSlug = await prisma.event.findFirst({
    where: {
      slug,
      ...(excludeEventId ? { id: { not: excludeEventId } } : {}),
    },
    select: { id: true },
  });
  if (duplicateSlug) {
    return {
      error: `An event with share link slug "${slug}" already exists. Choose a different slug.`,
    };
  }

  const parsedShareImage = parseEventShareImageInput(body?.shareImage);
  if (parsedShareImage.error) {
    return { error: parsedShareImage.error };
  }
  const removeShareImage = Boolean(body?.removeShareImage);

  return {
    data: {
      title,
      slug,
      description,
      startDate,
      endDate,
      categoryId,
      rankingMode,
      minQuizzes: parsedMinQuizzes,
      reward1st,
      reward2nd,
      reward3rd,
      requireFacebookShare,
      fbVerificationMode,
    },
    shareImage: parsedShareImage.provided ? parsedShareImage.data : null,
    removeShareImage,
  };
}

// ============================================================
// PUBLIC & REGISTERED USER ENDPOINTS
// ============================================================

export const getEventBanner = async (_req, res, next) => {
  try {
    const now = new Date();
    const activeEvents = await prisma.event.findMany({
      where: { isActive: true },
      include: {
        category: { select: { id: true, name: true, slug: true, icon: true } },
        shareImage: { select: SHARE_IMAGE_META_SELECT },
        winners: { orderBy: { rank: "asc" } },
        _count: { select: { participants: true } },
      },
      orderBy: { startDate: "asc" },
    });

    const liveEvents = activeEvents
      .filter((e) => getEventPhase(e, now) === "ACTIVE")
      .sort((a, b) => new Date(a.endDate) - new Date(b.endDate));

    const upcomingEvents = activeEvents
      .filter((e) => getEventPhase(e, now) === "UPCOMING")
      .sort((a, b) => new Date(a.startDate) - new Date(b.startDate));

    const endedEvents = activeEvents
      .filter((e) => getEventPhase(e, now) === "ENDED")
      .sort((a, b) => new Date(b.endDate) - new Date(a.endDate));

    const featuredRaw = liveEvents[0] || upcomingEvents[0] || null;
    const featuredEvent = featuredRaw
      ? formatPublicEventSummary(featuredRaw)
      : null;

    let lastEndedEvent = null;
    if (endedEvents[0]) {
      const winnerInfo = await resolveEventWinners(endedEvents[0]);
      lastEndedEvent = formatPublicEventSummary(endedEvents[0], {
        isFinalized: winnerInfo.isFinalized,
        winners: winnerInfo.winners,
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        featuredEvent,
        lastEndedEvent,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getPublicEventsHub = async (req, res, next) => {
  try {
    const currentUser = getOptionalUser(req);
    const now = new Date();

    const events = await prisma.event.findMany({
      where: { isActive: true },
      include: {
        category: { select: { id: true, name: true, slug: true, icon: true } },
        shareImage: { select: SHARE_IMAGE_META_SELECT },
        winners: { orderBy: { rank: "asc" } },
        _count: { select: { participants: true } },
      },
      orderBy: { startDate: "asc" },
    });

    let myParticipationByEventId = new Map();
    if (currentUser?.email) {
      const myRows = await prisma.eventParticipant.findMany({
        where: { userEmail: currentUser.email },
        select: {
          eventId: true,
          shareCode: true,
          shareStatus: true,
          referralClicks: true,
          fbPostUrl: true,
          joinedAt: true,
        },
      });
      myParticipationByEventId = new Map(myRows.map((r) => [r.eventId, r]));
    }

    const activeRaw = events
      .filter((e) => getEventPhase(e, now) === "ACTIVE")
      .sort((a, b) => new Date(a.endDate) - new Date(b.endDate));

    const upcomingRaw = events
      .filter((e) => getEventPhase(e, now) === "UPCOMING")
      .sort((a, b) => new Date(a.startDate) - new Date(b.startDate));

    const endedRaw = events
      .filter((e) => getEventPhase(e, now) === "ENDED")
      .sort((a, b) => new Date(b.endDate) - new Date(a.endDate));

    const activeEvents = activeRaw.map((e) =>
      formatPublicEventSummary(e, {
        myParticipation: myParticipationByEventId.get(e.id) || null,
      })
    );

    const upcomingEvents = upcomingRaw.map((e) =>
      formatPublicEventSummary(e, {
        myParticipation: myParticipationByEventId.get(e.id) || null,
      })
    );

    const pastEvents = await Promise.all(
      endedRaw.slice(0, 6).map(async (e) => {
        const winnerInfo = await resolveEventWinners(e);
        return formatPublicEventSummary(e, {
          isFinalized: winnerInfo.isFinalized,
          winners: winnerInfo.winners,
          myParticipation: myParticipationByEventId.get(e.id) || null,
        });
      })
    );

    return res.status(200).json({
      success: true,
      data: {
        serverTime: now.toISOString(),
        activeEvents,
        upcomingEvents,
        lastEvent: pastEvents[0] || null,
        pastEvents,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getPublicEventBySlug = async (req, res, next) => {
  try {
    const slug = String(req.params.slug || "")
      .trim()
      .toLowerCase();
    const currentUser = getOptionalUser(req);

    const event = await prisma.event.findUnique({
      where: { slug },
      include: {
        category: { select: { id: true, name: true, slug: true, icon: true } },
        shareImage: { select: SHARE_IMAGE_META_SELECT },
        winners: { orderBy: { rank: "asc" } },
        _count: { select: { participants: true } },
      },
    });

    if (!event || (!event.isActive && currentUser?.role !== "ADMIN")) {
      return res.status(404).json({
        success: false,
        message: "Event not found or no longer active.",
      });
    }

    const [{ standings, eligibleCount, totalParticipants, byEmail }, winnerInfo] =
      await Promise.all([
        buildEventStandings(event),
        resolveEventWinners(event),
      ]);

    const publicLeaderboard = standings.slice(0, 50).map((entry) => ({
      rank: entry.rank,
      position: entry.position,
      name: entry.name,
      isCurrentUser: Boolean(currentUser && entry.email === currentUser.email),
      quizzesPlayed: entry.quizzesPlayed,
      totalScore: entry.totalScore,
      totalQuestions: entry.totalQuestions,
      avgPercentage: entry.avgPercentage,
      geniusRating: entry.geniusRating,
      eligible: entry.eligible,
      shareVerified: entry.shareVerified,
      shareStatus: entry.shareStatus,
      ineligibleReason: entry.ineligibleReason,
      potentialReward: entry.potentialReward,
    }));

    let myParticipation = null;
    if (currentUser?.email) {
      const self = byEmail.get(currentUser.email);
      if (self) {
        myParticipation = {
          participantId: self.participantId,
          shareCode: self.shareCode,
          shareStatus: self.shareStatus,
          fbShareClickedAt: self.fbShareClickedAt,
          fbPostUrl: self.fbPostUrl,
          fbSubmittedAt: self.fbSubmittedAt,
          shareReviewNote: self.shareReviewNote,
          shareVerifiedAt: self.shareVerifiedAt,
          referralClicks: self.referralClicks,
          joinedAt: self.joinedAt,
          rank: self.rank,
          position: self.position,
          eligible: self.eligible,
          meetsMinQuizzes: self.meetsMinQuizzes,
          shareVerified: self.shareVerified,
          ineligibleReason: self.ineligibleReason,
          quizzesPlayed: self.quizzesPlayed,
          totalScore: self.totalScore,
          totalQuestions: self.totalQuestions,
          avgPercentage: self.avgPercentage,
          geniusRating: self.geniusRating,
        };
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        serverTime: new Date().toISOString(),
        event: formatPublicEventSummary(event, {
          participantCount: totalParticipants,
          eligibleCount,
          isFinalized: winnerInfo.isFinalized,
          winners: winnerInfo.winners,
        }),
        leaderboard: publicLeaderboard,
        myParticipation,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const joinEvent = async (req, res, next) => {
  try {
    if (req.user.role !== "USER") {
      return res.status(403).json({
        success: false,
        message: "Only registered learner accounts can participate in events.",
      });
    }

    const slug = String(req.params.slug || "")
      .trim()
      .toLowerCase();

    const event = await prisma.event.findUnique({ where: { slug } });
    if (!event || !event.isActive) {
      return res.status(404).json({
        success: false,
        message: "Event not found or no longer active.",
      });
    }

    const phase = getEventPhase(event);
    if (phase === "ENDED") {
      return res.status(400).json({
        success: false,
        message: "This event has already ended and is closed for new participants.",
      });
    }

    const existing = await prisma.eventParticipant.findUnique({
      where: {
        eventId_userEmail: {
          eventId: event.id,
          userEmail: req.user.email,
        },
      },
    });

    if (existing) {
      return res.status(200).json({
        success: true,
        data: {
          participant: existing,
          alreadyJoined: true,
        },
      });
    }

    const initialStatus = event.requireFacebookShare
      ? "NOT_SUBMITTED"
      : "VERIFIED";

    let created = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        created = await prisma.eventParticipant.create({
          data: {
            eventId: event.id,
            userEmail: req.user.email,
            shareCode: generateShareCode(),
            shareStatus: initialStatus,
            shareVerifiedAt: event.requireFacebookShare ? null : new Date(),
            shareVerifiedBy: event.requireFacebookShare ? null : "NOT_REQUIRED",
          },
        });
        break;
      } catch (err) {
        if (err?.code !== "P2002" || attempt === 2) throw err;
      }
    }

    return res.status(201).json({
      success: true,
      data: {
        participant: created,
        alreadyJoined: false,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const recordFbShareClick = async (req, res, next) => {
  try {
    const slug = String(req.params.slug || "")
      .trim()
      .toLowerCase();

    const event = await prisma.event.findUnique({
      where: { slug },
      select: { id: true, isActive: true },
    });
    if (!event || !event.isActive) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    const participant = await prisma.eventParticipant.findUnique({
      where: {
        eventId_userEmail: {
          eventId: event.id,
          userEmail: req.user.email,
        },
      },
    });

    if (!participant) {
      return res.status(400).json({
        success: false,
        message: "Please join the event before sharing your personal link.",
      });
    }

    const updated = await prisma.eventParticipant.update({
      where: { id: participant.id },
      data: {
        fbShareClickedAt: participant.fbShareClickedAt || new Date(),
      },
    });

    return res.status(200).json({
      success: true,
      data: {
        fbShareClickedAt: updated.fbShareClickedAt,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const submitFacebookShareProof = async (req, res, next) => {
  try {
    const slug = String(req.params.slug || "")
      .trim()
      .toLowerCase();

    const event = await prisma.event.findUnique({ where: { slug } });
    if (!event || !event.isActive) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    if (event.winnersFinalizedAt) {
      return res.status(400).json({
        success: false,
        message: "Event winners have already been finalized.",
      });
    }

    const participant = await prisma.eventParticipant.findUnique({
      where: {
        eventId_userEmail: {
          eventId: event.id,
          userEmail: req.user.email,
        },
      },
    });

    if (!participant) {
      return res.status(400).json({
        success: false,
        message: "Please join the event first before submitting Facebook share proof.",
      });
    }

    const validation = validateFacebookPostUrl(req.body?.fbPostUrl);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const now = new Date();
    const isSameRejectedUrl =
      participant.shareStatus === "REJECTED" &&
      participant.fbPostUrl === validation.normalizedUrl;
    const shouldAutoVerify =
      !isSameRejectedUrl &&
      event.fbVerificationMode === "AUTO_REFERRAL" &&
      participant.referralClicks >= 1;

    const updated = await prisma.eventParticipant.update({
      where: { id: participant.id },
      data: {
        fbPostUrl: validation.normalizedUrl,
        fbSubmittedAt: now,
        fbShareClickedAt: participant.fbShareClickedAt || now,
        shareStatus: shouldAutoVerify ? "VERIFIED" : "PENDING_REVIEW",
        shareReviewNote: shouldAutoVerify
          ? "Automatically verified via Facebook post URL and referral link visit."
          : null,
        shareVerifiedAt: shouldAutoVerify ? now : null,
        shareVerifiedBy: shouldAutoVerify ? "AUTO_REFERRAL" : null,
      },
    });

    return res.status(200).json({
      success: true,
      data: {
        participant: updated,
        autoVerified: shouldAutoVerify,
        message: shouldAutoVerify
          ? "Your Facebook share is verified! You are now eligible for Top 3 rewards."
          : event.fbVerificationMode === "AUTO_REFERRAL"
            ? "Facebook post submitted! Your entry will auto-verify as soon as 1 friend opens your shared Facebook link (or when an admin approves it)."
            : "Facebook post submitted! Our admin will verify your post shortly so you qualify for Top 3 rewards.",
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const trackEventShareVisit = async (req, res, next) => {
  try {
    const slug = String(req.params.slug || "")
      .trim()
      .toLowerCase();
    const shareCode = String(req.body?.shareCode || "")
      .trim()
      .toUpperCase();

    if (!shareCode || shareCode.length < 4 || shareCode.length > 32) {
      return res.status(200).json({
        success: true,
        data: { recorded: false },
      });
    }

    const participant = await prisma.eventParticipant.findUnique({
      where: { shareCode },
      include: {
        event: true,
      },
    });

    if (
      !participant ||
      !participant.event ||
      participant.event.slug !== slug ||
      !participant.event.isActive
    ) {
      return res.status(200).json({
        success: true,
        data: { recorded: false },
      });
    }

    // Do not count self-clicks if the signed-in owner visits their own share link
    const currentUser = getOptionalUser(req);
    if (currentUser?.email && currentUser.email === participant.userEmail) {
      return res.status(200).json({
        success: true,
        data: { recorded: false, reason: "self_visit" },
      });
    }

    const normalizedVisitor = normalizeVisitorId(req.body?.visitorId);
    const visitorKey = normalizedVisitor
      ? `vid_${normalizedVisitor}`
      : `ip_${buildVisitorHash(req)}`;
    const referer = String(req.body?.referer || req.headers.referer || "")
      .trim()
      .slice(0, 255) || null;

    let inserted = false;
    try {
      await prisma.eventShareVisit.create({
        data: {
          participantId: participant.id,
          visitorKey,
          referer,
        },
      });
      inserted = true;
    } catch (err) {
      if (err?.code !== "P2002") throw err;
    }

    const totalClicks = await prisma.eventShareVisit.count({
      where: { participantId: participant.id },
    });

    const shouldAutoVerify =
      participant.event.fbVerificationMode === "AUTO_REFERRAL" &&
      participant.shareStatus === "PENDING_REVIEW" &&
      Boolean(participant.fbPostUrl) &&
      totalClicks >= 1;

    await prisma.eventParticipant.update({
      where: { id: participant.id },
      data: {
        referralClicks: totalClicks,
        ...(shouldAutoVerify
          ? {
              shareStatus: "VERIFIED",
              shareVerifiedAt: new Date(),
              shareVerifiedBy: "AUTO_REFERRAL",
              shareReviewNote:
                "Automatically verified via Facebook post URL and referral link visit.",
            }
          : {}),
      },
    });

    return res.status(200).json({
      success: true,
      data: {
        recorded: inserted,
        referralClicks: totalClicks,
        autoVerified: shouldAutoVerify,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getEventShareImage = async (req, res, next) => {
  try {
    const slug = String(req.params.slug || "")
      .trim()
      .toLowerCase();

    const event = await prisma.event.findUnique({
      where: { slug },
      select: {
        shareImage: {
          select: {
            data: true,
            mimeType: true,
            updatedAt: true,
          },
        },
      },
    });

    if (!event?.shareImage?.data) {
      return res.status(404).json({
        success: false,
        message: "Event picture not found.",
      });
    }

    const imageBuffer = Buffer.from(event.shareImage.data);
    res.setHeader("Content-Type", event.shareImage.mimeType);
    res.setHeader("Content-Length", String(imageBuffer.length));
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    return res.status(200).send(imageBuffer);
  } catch (error) {
    return next(error);
  }
};

export const getEventSharePage = async (req, res, next) => {
  try {
    const slug = String(req.params.slug || "")
      .trim()
      .toLowerCase();
    const rawRef = String(req.query?.ref || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "")
      .slice(0, 32);

    const event = await prisma.event.findUnique({
      where: { slug },
      include: {
        shareImage: {
          select: {
            data: true,
            mimeType: true,
            fileName: true,
            updatedAt: true,
          },
        },
      },
    });

    const frontendBase = resolveFrontendBaseUrl(req);
    const backendBase = getBackendBaseUrl(req);

    if (!event || !event.isActive) {
      return res.redirect(302, `${frontendBase}/events`);
    }

    const frontendEventUrl = `${frontendBase}/events/${encodeURIComponent(event.slug)}${
      rawRef ? `?ref=${encodeURIComponent(rawRef)}` : ""
    }`;

    const shareVersion = event.shareImage?.updatedAt
      ? new Date(event.shareImage.updatedAt).getTime()
      : null;

    const selfParams = new URLSearchParams();
    if (rawRef) selfParams.set("ref", rawRef);
    if (shareVersion) selfParams.set("v", String(shareVersion));
    const selfQuery = selfParams.toString();
    const selfShareUrl = `${backendBase}/api/events/${encodeURIComponent(
      event.slug
    )}/share${selfQuery ? `?${selfQuery}` : ""}`;

    const ogImageUrl = event.shareImage
      ? `${backendBase}/api/events/${encodeURIComponent(
          event.slug
        )}/image?v=${shareVersion}`
      : `${frontendBase}/logo.png`;

    const ogImageMime = event.shareImage?.mimeType || "image/png";
    const imageDims = event.shareImage?.data
      ? getImageDimensions(Buffer.from(event.shareImage.data), ogImageMime)
      : null;
    const prizeParts = [
      event.reward1st ? `1st: ${event.reward1st}` : "",
      event.reward2nd ? `2nd: ${event.reward2nd}` : "",
      event.reward3rd ? `3rd: ${event.reward3rd}` : "",
    ].filter(Boolean);
    const prizeSnippet =
      prizeParts.length > 0 ? `Top 3 Rewards — ${prizeParts.join(" · ")}. ` : "";
    const shortDesc = `${event.description.slice(0, 140)}${
      event.description.length > 140 ? "..." : ""
    }`;
    const ogDescription = `${prizeSnippet}${shortDesc}`.trim();

    const ogTitleText = event.reward1st
      ? `${event.title} — Win ${event.reward1st}! | Kids Genius`
      : `${event.title} — Kids Genius Quiz Event`;
    const safeTitle = escapeHtml(ogTitleText);
    const safeDesc = escapeHtml(ogDescription);
    const safeOgUrl = escapeHtml(selfShareUrl);
    const safeOgImage = escapeHtml(ogImageUrl);
    const safeMime = escapeHtml(ogImageMime);
    const safeFrontendUrl = escapeHtml(frontendEventUrl);
    const safeFrontendJsUrl = JSON.stringify(frontendEventUrl).replace(
      /</g,
      "\\u003c"
    );
    const imageDimensionMeta = imageDims
      ? `\n    <meta property="og:image:width" content="${imageDims.width}" />\n    <meta property="og:image:height" content="${imageDims.height}" />`
      : "";

    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:site_name" content="Kids Genius" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:url" content="${safeOgUrl}" />
    <meta property="og:image" content="${safeOgImage}" />
    <meta property="og:image:secure_url" content="${safeOgImage}" />
    <meta property="og:image:type" content="${safeMime}" />${imageDimensionMeta}
    <meta property="og:image:alt" content="${escapeHtml(event.title)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeOgImage}" />
    <link rel="canonical" href="${safeFrontendUrl}" />
  </head>
  <body style="font-family:system-ui,-apple-system,sans-serif;background:#f4f7ff;color:#0f172a;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center;">
    <main style="max-width:520px;background:#ffffff;border:2px solid #dce6ff;border-radius:20px;padding:24px;box-shadow:0 10px 24px -10px rgba(37,99,235,0.16);">
      <h1 style="margin:0 0 8px;font-size:22px;">${escapeHtml(event.title)}</h1>
      <p style="margin:0 0 16px;color:#475569;font-size:15px;">Opening event on Kids Genius...</p>
      <a href="${safeFrontendUrl}" style="display:inline-block;padding:10px 20px;border-radius:12px;background:#4f46e5;color:#ffffff;font-weight:700;text-decoration:none;">Continue to Event</a>
    </main>
    <script>window.location.replace(${safeFrontendJsUrl});</script>
  </body>
</html>`;

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=300");
    return res.status(200).send(html);
  } catch (error) {
    return next(error);
  }
};

// ============================================================
// ADMIN ENDPOINTS
// ============================================================

export const listAdminEvents = async (_req, res, next) => {
  try {
    const now = new Date();
    const events = await prisma.event.findMany({
      include: {
        category: { select: { id: true, name: true, slug: true, icon: true } },
        shareImage: { select: SHARE_IMAGE_META_SELECT },
        winners: { orderBy: { rank: "asc" } },
        participants: {
          select: {
            id: true,
            shareStatus: true,
          },
        },
      },
      orderBy: [{ startDate: "desc" }],
    });

    const formatted = events.map((event) => {
      const pendingShareCount = event.participants.filter(
        (p) => p.shareStatus === "PENDING_REVIEW"
      ).length;
      const verifiedShareCount = event.participants.filter(
        (p) => p.shareStatus === "VERIFIED"
      ).length;

      return {
        id: event.id,
        title: event.title,
        slug: event.slug,
        description: event.description,
        startDate: event.startDate,
        endDate: event.endDate,
        phase: getEventPhase(event, now),
        categoryId: event.categoryId,
        category: event.category,
        rankingMode: event.rankingMode,
        minQuizzes: event.minQuizzes,
        reward1st: event.reward1st,
        reward2nd: event.reward2nd,
        reward3rd: event.reward3rd,
        requireFacebookShare: event.requireFacebookShare,
        fbVerificationMode: event.fbVerificationMode,
        isActive: event.isActive,
        winnersFinalizedAt: event.winnersFinalizedAt,
        hasShareImage: Boolean(event.shareImage),
        shareImageName: event.shareImage?.fileName || null,
        shareImageVersion: event.shareImage?.updatedAt
          ? new Date(event.shareImage.updatedAt).getTime()
          : null,
        participantCount: event.participants.length,
        pendingShareCount,
        verifiedShareCount,
        winners: event.winners,
        createdAt: event.createdAt,
        updatedAt: event.updatedAt,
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

export const createAdminEvent = async (req, res, next) => {
  try {
    const validated = await parseAndValidateEventInput(req.body);
    if (validated.error) {
      return res.status(400).json({
        success: false,
        message: validated.error,
      });
    }

    const created = await prisma.event.create({
      data: {
        ...validated.data,
        isActive: true,
        ...(validated.shareImage
          ? {
              shareImage: {
                create: validated.shareImage,
              },
            }
          : {}),
      },
      include: {
        category: { select: { id: true, name: true, slug: true, icon: true } },
        shareImage: { select: SHARE_IMAGE_META_SELECT },
      },
    });

    return res.status(201).json({
      success: true,
      data: {
        ...created,
        hasShareImage: Boolean(created.shareImage),
        shareImageName: created.shareImage?.fileName || null,
        shareImageVersion: created.shareImage?.updatedAt
          ? new Date(created.shareImage.updatedAt).getTime()
          : null,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAdminEvent = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const existing = await prisma.event.findUnique({
      where: { id },
      include: { shareImage: { select: { id: true } } },
    });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    const validated = await parseAndValidateEventInput(req.body, {
      excludeEventId: id,
    });
    if (validated.error) {
      return res.status(400).json({
        success: false,
        message: validated.error,
      });
    }

    let shareImageMutation;
    if (validated.shareImage) {
      shareImageMutation = {
        upsert: {
          create: validated.shareImage,
          update: validated.shareImage,
        },
      };
    } else if (validated.removeShareImage && existing.shareImage) {
      shareImageMutation = { delete: true };
    }

    const updated = await prisma.event.update({
      where: { id },
      data: {
        ...validated.data,
        ...(shareImageMutation ? { shareImage: shareImageMutation } : {}),
      },
      include: {
        category: { select: { id: true, name: true, slug: true, icon: true } },
        shareImage: { select: SHARE_IMAGE_META_SELECT },
      },
    });

    if (
      validated.data.requireFacebookShare &&
      validated.data.fbVerificationMode === "AUTO_REFERRAL"
    ) {
      await prisma.eventParticipant.updateMany({
        where: {
          eventId: id,
          shareStatus: "PENDING_REVIEW",
          fbPostUrl: { not: null },
          referralClicks: { gte: 1 },
        },
        data: {
          shareStatus: "VERIFIED",
          shareVerifiedAt: new Date(),
          shareVerifiedBy: "AUTO_REFERRAL",
          shareReviewNote:
            "Automatically verified via Facebook post URL and referral link visit.",
        },
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        ...updated,
        hasShareImage: Boolean(updated.shareImage),
        shareImageName: updated.shareImage?.fileName || null,
        shareImageVersion: updated.shareImage?.updatedAt
          ? new Date(updated.shareImage.updatedAt).getTime()
          : null,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const setAdminEventStatus = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const isActive = Boolean(req.body?.isActive);
    const updated = await prisma.event.update({
      where: { id },
      data: { isActive },
    });

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    if (error?.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }
    return next(error);
  }
};

export const getAdminEventDetail = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true, slug: true, icon: true } },
        shareImage: { select: SHARE_IMAGE_META_SELECT },
        winners: { orderBy: { rank: "asc" } },
      },
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    const { standings, eligibleCount, totalParticipants } =
      await buildEventStandings(event);

    return res.status(200).json({
      success: true,
      data: {
        event: {
          ...event,
          hasShareImage: Boolean(event.shareImage),
          shareImageName: event.shareImage?.fileName || null,
          shareImageVersion: event.shareImage?.updatedAt
            ? new Date(event.shareImage.updatedAt).getTime()
            : null,
          phase: getEventPhase(event),
          eligibleCount,
          participantCount: totalParticipants,
        },
        participants: standings,
        winners: event.winners,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const reviewParticipantShare = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    const participantId = Number(req.params.participantId);
    const status = String(req.body?.status || "")
      .trim()
      .toUpperCase();
    const note = String(req.body?.note || "")
      .trim()
      .slice(0, 300);

    if (
      !Number.isInteger(eventId) ||
      eventId < 1 ||
      !Number.isInteger(participantId) ||
      participantId < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid event or participant ID.",
      });
    }

    if (!["VERIFIED", "REJECTED", "PENDING_REVIEW"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "status must be VERIFIED, REJECTED, or PENDING_REVIEW.",
      });
    }

    const participant = await prisma.eventParticipant.findFirst({
      where: { id: participantId, eventId },
    });

    if (!participant) {
      return res.status(404).json({
        success: false,
        message: "Participant record not found for this event.",
      });
    }

    const updated = await prisma.eventParticipant.update({
      where: { id: participantId },
      data: {
        shareStatus: status,
        shareReviewNote: note || null,
        shareVerifiedAt: status === "VERIFIED" ? new Date() : null,
        shareVerifiedBy: status === "VERIFIED" ? req.user.email : null,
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

export const finalizeAdminEventWinners = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    if (!Number.isInteger(eventId) || eventId < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: { winners: true },
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    const { standings } = await buildEventStandings(event);
    const eligibleTop3 = standings
      .filter((entry) => entry.eligible && entry.rank && entry.rank <= 3)
      .slice(0, 3);

    const previouslyAwardedByEmail = new Map(
      event.winners.map((w) => [w.userEmail, w.rewardAwarded])
    );

    const finalizedAt = new Date();
    const savedWinners = await prisma.$transaction(async (tx) => {
      await tx.eventWinner.deleteMany({ where: { eventId } });

      const created = [];
      for (const entry of eligibleTop3) {
        const winner = await tx.eventWinner.create({
          data: {
            eventId,
            rank: entry.rank,
            userEmail: entry.email,
            userName: entry.name,
            reward: getRewardForRank(event, entry.rank),
            totalScore: entry.totalScore,
            totalQuestions: entry.totalQuestions,
            avgPercentage: entry.avgPercentage,
            quizzesPlayed: entry.quizzesPlayed,
            rewardAwarded: Boolean(previouslyAwardedByEmail.get(entry.email)),
          },
        });
        created.push(winner);
      }

      await tx.event.update({
        where: { id: eventId },
        data: { winnersFinalizedAt: finalizedAt },
      });

      return created;
    });

    return res.status(200).json({
      success: true,
      data: {
        winnersFinalizedAt: finalizedAt,
        winners: savedWinners,
        message:
          savedWinners.length > 0
            ? `Finalized Top ${savedWinners.length} verified winner${savedWinners.length === 1 ? "" : "s"}!`
            : "Event finalized (no eligible verified participants qualified yet).",
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const toggleWinnerRewardAwarded = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    const winnerId = Number(req.params.winnerId);
    const rewardAwarded = Boolean(req.body?.rewardAwarded);

    if (
      !Number.isInteger(eventId) ||
      eventId < 1 ||
      !Number.isInteger(winnerId) ||
      winnerId < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid event or winner ID.",
      });
    }

    const winner = await prisma.eventWinner.findFirst({
      where: { id: winnerId, eventId },
    });
    if (!winner) {
      return res.status(404).json({
        success: false,
        message: "Winner record not found.",
      });
    }

    const updated = await prisma.eventWinner.update({
      where: { id: winnerId },
      data: { rewardAwarded },
    });

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};
