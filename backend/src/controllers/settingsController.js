import prisma from "../lib/prisma.js";
import {
  DEFAULT_QUIZ_SETTINGS,
  LEADERBOARD_RANKING_MODES,
  MIN_AUTO_NEXT_DELAY_SEC,
  MAX_AUTO_NEXT_DELAY_SEC,
  MIN_QUESTION_TIME_LIMIT_SEC,
  MAX_QUESTION_TIME_LIMIT_SEC,
  MIN_LEADERBOARD_QUIZZES,
  MAX_LEADERBOARD_QUIZZES,
  formatQuizSettings,
  getOrCreateQuizSettings,
} from "../lib/settings.js";

export const getPublicSettings = async (_req, res, next) => {
  try {
    const settings = await getOrCreateQuizSettings();
    return res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminSettings = async (_req, res, next) => {
  try {
    const settings = await getOrCreateQuizSettings();
    return res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAdminSettings = async (req, res, next) => {
  try {
    const current = await getOrCreateQuizSettings();

    const rawEnabled = req.body?.autoNextEnabled;
    const rawDelay = req.body?.autoNextDelaySec;
    const rawTimerEnabled = req.body?.questionTimerEnabled;
    const rawTimeLimit = req.body?.questionTimeLimitSec;
    const rawRankingMode = req.body?.leaderboardRankingMode;
    const rawMinQuizzes = req.body?.leaderboardMinQuizzes;

    if (rawEnabled !== undefined && typeof rawEnabled !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "autoNextEnabled must be a boolean (true or false).",
      });
    }

    const autoNextEnabled =
      rawEnabled !== undefined ? rawEnabled : current.autoNextEnabled;

    let autoNextDelaySec = current.autoNextDelaySec;
    if (rawDelay !== undefined) {
      const parsed = Number(rawDelay);
      if (
        !Number.isInteger(parsed) ||
        parsed < MIN_AUTO_NEXT_DELAY_SEC ||
        parsed > MAX_AUTO_NEXT_DELAY_SEC
      ) {
        return res.status(400).json({
          success: false,
          message: `Auto-next delay must be a whole number between ${MIN_AUTO_NEXT_DELAY_SEC} and ${MAX_AUTO_NEXT_DELAY_SEC} seconds.`,
        });
      }
      autoNextDelaySec = parsed;
    }

    if (rawTimerEnabled !== undefined && typeof rawTimerEnabled !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "questionTimerEnabled must be a boolean (true or false).",
      });
    }

    const questionTimerEnabled =
      rawTimerEnabled !== undefined
        ? rawTimerEnabled
        : current.questionTimerEnabled;

    let questionTimeLimitSec = current.questionTimeLimitSec;
    if (rawTimeLimit !== undefined) {
      const parsedLimit = Number(rawTimeLimit);
      if (
        !Number.isInteger(parsedLimit) ||
        parsedLimit < MIN_QUESTION_TIME_LIMIT_SEC ||
        parsedLimit > MAX_QUESTION_TIME_LIMIT_SEC
      ) {
        return res.status(400).json({
          success: false,
          message: `Question time limit must be a whole number between ${MIN_QUESTION_TIME_LIMIT_SEC} and ${MAX_QUESTION_TIME_LIMIT_SEC} seconds.`,
        });
      }
      questionTimeLimitSec = parsedLimit;
    }

    let leaderboardRankingMode = current.leaderboardRankingMode;
    if (rawRankingMode !== undefined) {
      const normalized = String(rawRankingMode).trim().toLowerCase();
      if (!LEADERBOARD_RANKING_MODES.includes(normalized)) {
        return res.status(400).json({
          success: false,
          message: `Leaderboard ranking mode must be one of: ${LEADERBOARD_RANKING_MODES.join(", ")}.`,
        });
      }
      leaderboardRankingMode = normalized;
    }

    let leaderboardMinQuizzes = current.leaderboardMinQuizzes;
    if (rawMinQuizzes !== undefined) {
      const parsedMin = Number(rawMinQuizzes);
      if (
        !Number.isInteger(parsedMin) ||
        parsedMin < MIN_LEADERBOARD_QUIZZES ||
        parsedMin > MAX_LEADERBOARD_QUIZZES
      ) {
        return res.status(400).json({
          success: false,
          message: `Minimum quizzes to qualify must be a whole number between ${MIN_LEADERBOARD_QUIZZES} and ${MAX_LEADERBOARD_QUIZZES}.`,
        });
      }
      leaderboardMinQuizzes = parsedMin;
    }

    const updated = await prisma.appSetting.upsert({
      where: { id: 1 },
      update: {
        autoNextEnabled,
        autoNextDelaySec,
        questionTimerEnabled,
        questionTimeLimitSec,
        leaderboardRankingMode,
        leaderboardMinQuizzes,
      },
      create: {
        id: 1,
        autoNextEnabled:
          autoNextEnabled ?? DEFAULT_QUIZ_SETTINGS.autoNextEnabled,
        autoNextDelaySec:
          autoNextDelaySec ?? DEFAULT_QUIZ_SETTINGS.autoNextDelaySec,
        questionTimerEnabled:
          questionTimerEnabled ?? DEFAULT_QUIZ_SETTINGS.questionTimerEnabled,
        questionTimeLimitSec:
          questionTimeLimitSec ?? DEFAULT_QUIZ_SETTINGS.questionTimeLimitSec,
        leaderboardRankingMode:
          leaderboardRankingMode ??
          DEFAULT_QUIZ_SETTINGS.leaderboardRankingMode,
        leaderboardMinQuizzes:
          leaderboardMinQuizzes ?? DEFAULT_QUIZ_SETTINGS.leaderboardMinQuizzes,
      },
    });

    return res.status(200).json({
      success: true,
      data: formatQuizSettings(updated),
    });
  } catch (error) {
    return next(error);
  }
};
