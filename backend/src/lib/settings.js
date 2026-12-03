import prisma from "./prisma.js";

export const LEADERBOARD_RANKING_MODES = ["accuracy", "rating", "points"];

export const DEFAULT_QUIZ_SETTINGS = {
  autoNextEnabled: true,
  autoNextDelaySec: 3,
  questionTimerEnabled: true,
  questionTimeLimitSec: 30,
  leaderboardRankingMode: "accuracy",
  leaderboardMinQuizzes: 3,
};

export const MIN_AUTO_NEXT_DELAY_SEC = 1;
export const MAX_AUTO_NEXT_DELAY_SEC = 30;
export const MIN_QUESTION_TIME_LIMIT_SEC = 5;
export const MAX_QUESTION_TIME_LIMIT_SEC = 180;
export const MIN_LEADERBOARD_QUIZZES = 1;
export const MAX_LEADERBOARD_QUIZZES = 50;

export function normalizeLeaderboardMode(
  value,
  fallback = DEFAULT_QUIZ_SETTINGS.leaderboardRankingMode
) {
  const clean = String(value || "")
    .trim()
    .toLowerCase();
  return LEADERBOARD_RANKING_MODES.includes(clean) ? clean : fallback;
}

export function formatQuizSettings(record) {
  return {
    autoNextEnabled:
      typeof record?.autoNextEnabled === "boolean"
        ? record.autoNextEnabled
        : DEFAULT_QUIZ_SETTINGS.autoNextEnabled,
    autoNextDelaySec:
      Number.isInteger(record?.autoNextDelaySec) &&
      record.autoNextDelaySec >= MIN_AUTO_NEXT_DELAY_SEC &&
      record.autoNextDelaySec <= MAX_AUTO_NEXT_DELAY_SEC
        ? record.autoNextDelaySec
        : DEFAULT_QUIZ_SETTINGS.autoNextDelaySec,
    questionTimerEnabled:
      typeof record?.questionTimerEnabled === "boolean"
        ? record.questionTimerEnabled
        : DEFAULT_QUIZ_SETTINGS.questionTimerEnabled,
    questionTimeLimitSec:
      Number.isInteger(record?.questionTimeLimitSec) &&
      record.questionTimeLimitSec >= MIN_QUESTION_TIME_LIMIT_SEC &&
      record.questionTimeLimitSec <= MAX_QUESTION_TIME_LIMIT_SEC
        ? record.questionTimeLimitSec
        : DEFAULT_QUIZ_SETTINGS.questionTimeLimitSec,
    leaderboardRankingMode: normalizeLeaderboardMode(
      record?.leaderboardRankingMode,
      DEFAULT_QUIZ_SETTINGS.leaderboardRankingMode
    ),
    leaderboardMinQuizzes:
      Number.isInteger(record?.leaderboardMinQuizzes) &&
      record.leaderboardMinQuizzes >= MIN_LEADERBOARD_QUIZZES &&
      record.leaderboardMinQuizzes <= MAX_LEADERBOARD_QUIZZES
        ? record.leaderboardMinQuizzes
        : DEFAULT_QUIZ_SETTINGS.leaderboardMinQuizzes,
    updatedAt: record?.updatedAt || null,
  };
}

export async function getOrCreateQuizSettings() {
  const existing = await prisma.appSetting.findUnique({
    where: { id: 1 },
  });

  if (existing) {
    return formatQuizSettings(existing);
  }

  const created = await prisma.appSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      autoNextEnabled: DEFAULT_QUIZ_SETTINGS.autoNextEnabled,
      autoNextDelaySec: DEFAULT_QUIZ_SETTINGS.autoNextDelaySec,
      questionTimerEnabled: DEFAULT_QUIZ_SETTINGS.questionTimerEnabled,
      questionTimeLimitSec: DEFAULT_QUIZ_SETTINGS.questionTimeLimitSec,
      leaderboardRankingMode: DEFAULT_QUIZ_SETTINGS.leaderboardRankingMode,
      leaderboardMinQuizzes: DEFAULT_QUIZ_SETTINGS.leaderboardMinQuizzes,
    },
  });

  return formatQuizSettings(created);
}
