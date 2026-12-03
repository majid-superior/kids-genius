import { useState, useEffect, useCallback } from "react";
import {
  ArrowPathIcon,
  BoltIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ClockIcon,
  Cog6ToothIcon,
  SparklesIcon,
  TrophyIcon,
} from "@heroicons/react/24/solid";
import { fetchAdminSettings, updateAdminSettings } from "../../services/api";

const DELAY_PRESETS = [1, 2, 3, 5, 8, 10];
const QUESTION_TIME_LIMIT_PRESETS = [10, 15, 20, 30, 45, 60];
const MIN_QUIZZES_PRESETS = [1, 3, 5, 10];

const RANKING_MODE_OPTIONS = [
  {
    id: "accuracy",
    title: "Best Accuracy",
    badge: "Recommended",
    description:
      "Ranks learners by highest overall accuracy %. Prevents low-accuracy spamming when paired with minimum quizzes.",
    icon: ChartBarIcon,
  },
  {
    id: "rating",
    title: "Smart Genius Rating",
    badge: "Balanced",
    description:
      "Bayesian smoothed accuracy that rewards high accuracy while weighting consistency across multiple quizzes.",
    icon: SparklesIcon,
  },
  {
    id: "points",
    title: "Most Points",
    badge: "Classic",
    description:
      "Ranks learners by all-time total correct answers earned across all quizzes.",
    icon: BoltIcon,
  },
];

const DEFAULT_SETTINGS = {
  autoNextEnabled: true,
  autoNextDelaySec: 3,
  questionTimerEnabled: true,
  questionTimeLimitSec: 30,
  leaderboardRankingMode: "accuracy",
  leaderboardMinQuizzes: 3,
};

const AdminSettings = () => {
  const [autoNextEnabled, setAutoNextEnabled] = useState(
    DEFAULT_SETTINGS.autoNextEnabled
  );
  const [autoNextDelaySec, setAutoNextDelaySec] = useState(
    DEFAULT_SETTINGS.autoNextDelaySec
  );
  const [questionTimerEnabled, setQuestionTimerEnabled] = useState(
    DEFAULT_SETTINGS.questionTimerEnabled
  );
  const [questionTimeLimitSec, setQuestionTimeLimitSec] = useState(
    DEFAULT_SETTINGS.questionTimeLimitSec
  );
  const [leaderboardRankingMode, setLeaderboardRankingMode] = useState(
    DEFAULT_SETTINGS.leaderboardRankingMode
  );
  const [leaderboardMinQuizzes, setLeaderboardMinQuizzes] = useState(
    DEFAULT_SETTINGS.leaderboardMinQuizzes
  );

  const [savedSnapshot, setSavedSnapshot] = useState(DEFAULT_SETTINGS);
  const [updatedAt, setUpdatedAt] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState({ type: "", text: "" });

  const loadSettings = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchAdminSettings({ signal });
      const enabled =
        typeof data?.autoNextEnabled === "boolean"
          ? data.autoNextEnabled
          : DEFAULT_SETTINGS.autoNextEnabled;
      const delay =
        Number.isInteger(data?.autoNextDelaySec) &&
        data.autoNextDelaySec >= 1 &&
        data.autoNextDelaySec <= 30
          ? data.autoNextDelaySec
          : DEFAULT_SETTINGS.autoNextDelaySec;
      const timerEnabled =
        typeof data?.questionTimerEnabled === "boolean"
          ? data.questionTimerEnabled
          : DEFAULT_SETTINGS.questionTimerEnabled;
      const timeLimit =
        Number.isInteger(data?.questionTimeLimitSec) &&
        data.questionTimeLimitSec >= 5 &&
        data.questionTimeLimitSec <= 180
          ? data.questionTimeLimitSec
          : DEFAULT_SETTINGS.questionTimeLimitSec;
      const mode = ["accuracy", "rating", "points"].includes(
        data?.leaderboardRankingMode
      )
        ? data.leaderboardRankingMode
        : DEFAULT_SETTINGS.leaderboardRankingMode;
      const minQuizzes =
        Number.isInteger(data?.leaderboardMinQuizzes) &&
        data.leaderboardMinQuizzes >= 1 &&
        data.leaderboardMinQuizzes <= 50
          ? data.leaderboardMinQuizzes
          : DEFAULT_SETTINGS.leaderboardMinQuizzes;

      setAutoNextEnabled(enabled);
      setAutoNextDelaySec(delay);
      setQuestionTimerEnabled(timerEnabled);
      setQuestionTimeLimitSec(timeLimit);
      setLeaderboardRankingMode(mode);
      setLeaderboardMinQuizzes(minQuizzes);
      setSavedSnapshot({
        autoNextEnabled: enabled,
        autoNextDelaySec: delay,
        questionTimerEnabled: timerEnabled,
        questionTimeLimitSec: timeLimit,
        leaderboardRankingMode: mode,
        leaderboardMinQuizzes: minQuizzes,
      });
      setUpdatedAt(data?.updatedAt || null);
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Failed to load settings.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadSettings(controller.signal);
    return () => controller.abort();
  }, [loadSettings]);

  const parsedDelay = Number(autoNextDelaySec);
  const isDelayValid =
    Number.isInteger(parsedDelay) && parsedDelay >= 1 && parsedDelay <= 30;

  const parsedQuestionTimeLimit = Number(questionTimeLimitSec);
  const isQuestionTimeLimitValid =
    Number.isInteger(parsedQuestionTimeLimit) &&
    parsedQuestionTimeLimit >= 5 &&
    parsedQuestionTimeLimit <= 180;

  const parsedMinQuizzes = Number(leaderboardMinQuizzes);
  const isMinQuizzesValid =
    Number.isInteger(parsedMinQuizzes) &&
    parsedMinQuizzes >= 1 &&
    parsedMinQuizzes <= 50;

  const isFormValid =
    isDelayValid && isQuestionTimeLimitValid && isMinQuizzesValid;
  const hasUnsavedChanges =
    autoNextEnabled !== savedSnapshot.autoNextEnabled ||
    parsedDelay !== savedSnapshot.autoNextDelaySec ||
    questionTimerEnabled !== savedSnapshot.questionTimerEnabled ||
    parsedQuestionTimeLimit !== savedSnapshot.questionTimeLimitSec ||
    leaderboardRankingMode !== savedSnapshot.leaderboardRankingMode ||
    parsedMinQuizzes !== savedSnapshot.leaderboardMinQuizzes;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!isQuestionTimeLimitValid) {
      setBanner({
        type: "error",
        text: "Question time limit must be a whole number between 5 and 180 seconds.",
      });
      return;
    }
    if (!isDelayValid) {
      setBanner({
        type: "error",
        text: "Auto-next delay must be a whole number between 1 and 30 seconds.",
      });
      return;
    }
    if (!isMinQuizzesValid) {
      setBanner({
        type: "error",
        text: "Minimum quizzes to qualify must be a whole number between 1 and 50.",
      });
      return;
    }

    setSaving(true);
    setBanner({ type: "", text: "" });
    try {
      const updated = await updateAdminSettings({
        autoNextEnabled,
        autoNextDelaySec: parsedDelay,
        questionTimerEnabled,
        questionTimeLimitSec: parsedQuestionTimeLimit,
        leaderboardRankingMode,
        leaderboardMinQuizzes: parsedMinQuizzes,
      });

      setAutoNextEnabled(updated.autoNextEnabled);
      setAutoNextDelaySec(updated.autoNextDelaySec);
      setQuestionTimerEnabled(updated.questionTimerEnabled);
      setQuestionTimeLimitSec(updated.questionTimeLimitSec);
      setLeaderboardRankingMode(updated.leaderboardRankingMode);
      setLeaderboardMinQuizzes(updated.leaderboardMinQuizzes);
      setSavedSnapshot({
        autoNextEnabled: updated.autoNextEnabled,
        autoNextDelaySec: updated.autoNextDelaySec,
        questionTimerEnabled: updated.questionTimerEnabled,
        questionTimeLimitSec: updated.questionTimeLimitSec,
        leaderboardRankingMode: updated.leaderboardRankingMode,
        leaderboardMinQuizzes: updated.leaderboardMinQuizzes,
      });
      setUpdatedAt(updated.updatedAt || new Date().toISOString());

      const modeLabel =
        updated.leaderboardRankingMode === "accuracy"
          ? `Best Accuracy (${updated.leaderboardMinQuizzes}+ quizzes)`
          : updated.leaderboardRankingMode === "rating"
            ? "Smart Genius Rating"
            : "Most Points";

      setBanner({
        type: "success",
        text: `Settings saved! Question Timer: ${
          updated.questionTimerEnabled
            ? `ON (${updated.questionTimeLimitSec}s)`
            : "OFF"
        } · Auto-next: ${
          updated.autoNextEnabled
            ? `ON (${updated.autoNextDelaySec}s)`
            : "OFF (Manual)"
        } · Official Leaderboard: ${modeLabel}.`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: err.message || "Could not save settings.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setAutoNextEnabled(DEFAULT_SETTINGS.autoNextEnabled);
    setAutoNextDelaySec(DEFAULT_SETTINGS.autoNextDelaySec);
    setQuestionTimerEnabled(DEFAULT_SETTINGS.questionTimerEnabled);
    setQuestionTimeLimitSec(DEFAULT_SETTINGS.questionTimeLimitSec);
    setLeaderboardRankingMode(DEFAULT_SETTINGS.leaderboardRankingMode);
    setLeaderboardMinQuizzes(DEFAULT_SETTINGS.leaderboardMinQuizzes);
    setBanner({ type: "", text: "" });
  };

  return (
    <section className="kg-clay-card p-3 sm:p-5 lg:p-6 space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4">
        <div className="flex items-start gap-2.5 sm:gap-3">
          <div className="inline-flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 border border-indigo-200">
            <Cog6ToothIcon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-2xl font-black text-slate-900">
              Quiz &amp; Leaderboard Settings
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Configure per-question time limits, auto-advance timing after each
              answer, and how the official Kids Genius Leaderboard ranks players.
            </p>
          </div>
        </div>

        {updatedAt && !loading && (
          <p className="text-xs font-semibold text-slate-500 shrink-0">
            Last updated:{" "}
            <span className="text-slate-700">
              {new Date(updatedAt).toLocaleString()}
            </span>
          </p>
        )}
      </div>

      {banner.text && (
        <div
          role="status"
          className={`rounded-xl px-3.5 py-2.5 text-sm font-bold border-2 ${
            banner.type === "success"
              ? "bg-emerald-50 border-emerald-300 text-emerald-900"
              : "bg-rose-50 border-rose-300 text-rose-800"
          }`}
        >
          {banner.text}
        </div>
      )}

      {loading ? (
        <div className="py-10 flex flex-col items-center">
          <progress
            aria-label="Loading quiz settings"
            className="loading-spinner mb-3"
          />
          <p className="font-display text-base sm:text-lg font-bold text-slate-700">
            Loading settings...
          </p>
        </div>
      ) : error ? (
        <div className="py-8 text-center">
          <p className="text-rose-700 font-bold text-base sm:text-lg mb-3">
            {error}
          </p>
          <button
            type="button"
            onClick={() => loadSettings()}
            className="kg-btn-cta min-h-10 px-5 py-2 text-sm sm:text-base"
          >
            <ArrowPathIcon className="h-4 w-4" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-5 sm:space-y-6">
          {/* SECTION 1: QUESTION TIME LIMIT */}
          <div className="space-y-3.5">
            <h3 className="font-display text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <ClockIcon className="h-5 w-5 text-rose-500 shrink-0" aria-hidden="true" />
              <span>Question Time Limit</span>
            </h3>

            {/* Question Timer Toggle Card */}
            <div className="rounded-xl sm:rounded-2xl border-2 border-indigo-100 bg-[#F8FAFF] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                    Per-Question Countdown Timer
                  </h4>
                  <span
                    className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                      questionTimerEnabled
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-slate-100 text-slate-700 border-slate-300"
                    }`}
                  >
                    {questionTimerEnabled ? "Enabled" : "No Time Limit"}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                  When enabled, each question has a countdown timer. If time runs
                  out before an answer is chosen, the question is marked wrong and
                  the quiz automatically moves to the next question.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={questionTimerEnabled}
                aria-label="Toggle per-question countdown timer"
                onClick={() => {
                  setQuestionTimerEnabled((prev) => !prev);
                  setBanner({ type: "", text: "" });
                }}
                className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 transition-colors cursor-pointer ${
                  questionTimerEnabled
                    ? "bg-emerald-500 border-emerald-600"
                    : "bg-slate-300 border-slate-400"
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 rounded-full bg-white shadow-sm transform transition-transform ${
                    questionTimerEnabled ? "translate-x-6" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>

            {/* Question Time Limit Duration Card */}
            <div
              className={`rounded-xl sm:rounded-2xl border-2 p-4 sm:p-5 space-y-4 transition ${
                questionTimerEnabled
                  ? "border-indigo-100 bg-white"
                  : "border-slate-200 bg-slate-50 opacity-75"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                    <ClockIcon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <label
                      htmlFor="question-time-limit-input"
                      className="font-display text-base sm:text-lg font-extrabold text-slate-900 block"
                    >
                      Time Limit per Question (Seconds)
                    </label>
                    <p className="text-xs sm:text-sm text-slate-600">
                      Choose how many seconds learners have to answer each
                      question before it times out as wrong (5–180 seconds).
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center">
                  <input
                    id="question-time-limit-input"
                    type="number"
                    min={5}
                    max={180}
                    step={1}
                    disabled={!questionTimerEnabled}
                    value={questionTimeLimitSec}
                    onChange={(e) => {
                      const val = e.target.value;
                      setQuestionTimeLimitSec(val === "" ? "" : Number(val));
                      setBanner({ type: "", text: "" });
                    }}
                    className="form-control w-24 rounded-xl border-2 border-indigo-200 bg-[#F8FAFF] focus:bg-white px-3 py-1.5 text-center font-display text-lg font-black text-indigo-900 disabled:bg-slate-100 disabled:text-slate-400"
                  />
                  <span className="text-sm font-bold text-slate-600">sec</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <input
                  type="range"
                  aria-label="Question time limit slider"
                  min={5}
                  max={180}
                  step={1}
                  disabled={!questionTimerEnabled}
                  value={
                    isQuestionTimeLimitValid
                      ? parsedQuestionTimeLimit
                      : DEFAULT_SETTINGS.questionTimeLimitSec
                  }
                  onChange={(e) => {
                    setQuestionTimeLimitSec(Number(e.target.value));
                    setBanner({ type: "", text: "" });
                  }}
                  className="w-full accent-indigo-600 cursor-pointer disabled:cursor-not-allowed"
                />
                <div className="flex justify-between text-[11px] font-bold text-slate-400">
                  <span>5s (Blitz)</span>
                  <span>30s (Default)</span>
                  <span>60s (1 min)</span>
                  <span>180s (Max)</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-extrabold uppercase tracking-wide text-slate-500 mr-1">
                  Quick presets:
                </span>
                {QUESTION_TIME_LIMIT_PRESETS.map((sec) => {
                  const isSelected =
                    isQuestionTimeLimitValid && parsedQuestionTimeLimit === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      disabled={!questionTimerEnabled}
                      onClick={() => {
                        setQuestionTimeLimitSec(sec);
                        setBanner({ type: "", text: "" });
                      }}
                      className={`px-3 py-1.5 rounded-lg border-2 font-display text-xs sm:text-sm font-extrabold transition cursor-pointer disabled:cursor-not-allowed ${
                        isSelected
                          ? "bg-indigo-600 border-indigo-700 text-white shadow-xs"
                          : "bg-white hover:bg-indigo-50 border-indigo-200 text-slate-800"
                      }`}
                    >
                      {sec}s{sec === 30 ? " (Default)" : ""}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* SECTION 2: QUIZ AUTO-ADVANCE */}
          <div className="space-y-3.5 pt-2 border-t-2 border-indigo-100">
            <h3 className="font-display text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <ClockIcon className="h-5 w-5 text-indigo-600 shrink-0" aria-hidden="true" />
              <span>Quiz Auto-Advance</span>
            </h3>

            {/* Auto-Next Toggle Card */}
            <div className="rounded-xl sm:rounded-2xl border-2 border-indigo-100 bg-[#F8FAFF] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                    Auto-Advance to Next Question
                  </h4>
                  <span
                    className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                      autoNextEnabled
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-slate-100 text-slate-700 border-slate-300"
                    }`}
                  >
                    {autoNextEnabled ? "Enabled" : "Manual Click Only"}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                  When enabled, the quiz automatically moves to the next
                  question after the countdown finishes. Learners can still
                  click <strong>Next Question</strong> anytime to skip ahead.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={autoNextEnabled}
                aria-label="Toggle auto-advance to next question"
                onClick={() => {
                  setAutoNextEnabled((prev) => !prev);
                  setBanner({ type: "", text: "" });
                }}
                className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 transition-colors cursor-pointer ${
                  autoNextEnabled
                    ? "bg-emerald-500 border-emerald-600"
                    : "bg-slate-300 border-slate-400"
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 rounded-full bg-white shadow-sm transform transition-transform ${
                    autoNextEnabled ? "translate-x-6" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>

            {/* Delay Duration Card */}
            <div
              className={`rounded-xl sm:rounded-2xl border-2 p-4 sm:p-5 space-y-4 transition ${
                autoNextEnabled
                  ? "border-indigo-100 bg-white"
                  : "border-slate-200 bg-slate-50 opacity-75"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                    <ClockIcon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <label
                      htmlFor="auto-next-delay-input"
                      className="font-display text-base sm:text-lg font-extrabold text-slate-900 block"
                    >
                      Auto-Next Delay (Seconds)
                    </label>
                    <p className="text-xs sm:text-sm text-slate-600">
                      Choose how many seconds learners see the answer feedback
                      before advancing automatically (1–30 seconds).
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center">
                  <input
                    id="auto-next-delay-input"
                    type="number"
                    min={1}
                    max={30}
                    step={1}
                    disabled={!autoNextEnabled}
                    value={autoNextDelaySec}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAutoNextDelaySec(val === "" ? "" : Number(val));
                      setBanner({ type: "", text: "" });
                    }}
                    className="form-control w-24 rounded-xl border-2 border-indigo-200 bg-[#F8FAFF] focus:bg-white px-3 py-1.5 text-center font-display text-lg font-black text-indigo-900 disabled:bg-slate-100 disabled:text-slate-400"
                  />
                  <span className="text-sm font-bold text-slate-600">sec</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <input
                  type="range"
                  aria-label="Auto-next delay slider"
                  min={1}
                  max={30}
                  step={1}
                  disabled={!autoNextEnabled}
                  value={
                    isDelayValid ? parsedDelay : DEFAULT_SETTINGS.autoNextDelaySec
                  }
                  onChange={(e) => {
                    setAutoNextDelaySec(Number(e.target.value));
                    setBanner({ type: "", text: "" });
                  }}
                  className="w-full accent-indigo-600 cursor-pointer disabled:cursor-not-allowed"
                />
                <div className="flex justify-between text-[11px] font-bold text-slate-400">
                  <span>1s (Fast)</span>
                  <span>3s (Default)</span>
                  <span>10s (Reading time)</span>
                  <span>30s (Max)</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-extrabold uppercase tracking-wide text-slate-500 mr-1">
                  Quick presets:
                </span>
                {DELAY_PRESETS.map((sec) => {
                  const isSelected = isDelayValid && parsedDelay === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      disabled={!autoNextEnabled}
                      onClick={() => {
                        setAutoNextDelaySec(sec);
                        setBanner({ type: "", text: "" });
                      }}
                      className={`px-3 py-1.5 rounded-lg border-2 font-display text-xs sm:text-sm font-extrabold transition cursor-pointer disabled:cursor-not-allowed ${
                        isSelected
                          ? "bg-indigo-600 border-indigo-700 text-white shadow-xs"
                          : "bg-white hover:bg-indigo-50 border-indigo-200 text-slate-800"
                      }`}
                    >
                      {sec}s{sec === 3 ? " (Default)" : ""}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* SECTION 2: LEADERBOARD RANKING */}
          <div className="space-y-3.5 pt-2 border-t-2 border-indigo-100">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
              <h3 className="font-display text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                <TrophyIcon className="h-5 w-5 text-amber-500 shrink-0" aria-hidden="true" />
                <span>Leaderboard Ranking Rules</span>
              </h3>
              <p className="text-xs text-slate-500 font-semibold">
                Learners can browse all tabs; the option below sets the Official default rank.
              </p>
            </div>

            {/* Ranking Mode Selector */}
            <div
              role="radiogroup"
              aria-label="Official leaderboard ranking mode"
              className="grid grid-cols-1 md:grid-cols-3 gap-3"
            >
              {RANKING_MODE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const isSelected = leaderboardRankingMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      setLeaderboardRankingMode(opt.id);
                      setBanner({ type: "", text: "" });
                    }}
                    className={`rounded-xl sm:rounded-2xl border-2 p-4 text-left transition cursor-pointer flex flex-col justify-between gap-2.5 ${
                      isSelected
                        ? "bg-indigo-50/90 border-indigo-500 shadow-sm ring-2 ring-indigo-200"
                        : "bg-white hover:bg-slate-50 border-indigo-100"
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${
                            isSelected
                              ? "bg-indigo-600 text-white"
                              : "bg-indigo-100 text-indigo-700"
                          }`}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span
                          className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                            isSelected
                              ? "bg-indigo-600 text-white border-indigo-700"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                        >
                          {opt.badge}
                        </span>
                      </div>
                      <h4 className="font-display text-base font-black text-slate-900">
                        {opt.title}
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {opt.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Minimum Quizzes Threshold */}
            <div
              className={`rounded-xl sm:rounded-2xl border-2 p-4 sm:p-5 space-y-4 transition ${
                leaderboardRankingMode === "points"
                  ? "border-slate-200 bg-slate-50 opacity-75"
                  : "border-indigo-100 bg-white"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <label
                    htmlFor="min-quizzes-input"
                    className="font-display text-base sm:text-lg font-extrabold text-slate-900 block"
                  >
                    Minimum Quizzes to Qualify
                  </label>
                  <p className="text-xs sm:text-sm text-slate-600">
                    {leaderboardRankingMode === "accuracy"
                      ? "Players must finish at least this many quizzes to earn an official Accuracy rank (prevents a 1-quiz 100% tiebreaker takeover)."
                      : leaderboardRankingMode === "rating"
                        ? "Sets the confidence weight (quizzes × 10 questions) used by Smart Genius Rating."
                        : "Applies to Accuracy & Smart Rating tabs (Most Points ranks everyone immediately)."}
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center">
                  <input
                    id="min-quizzes-input"
                    type="number"
                    min={1}
                    max={50}
                    step={1}
                    value={leaderboardMinQuizzes}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLeaderboardMinQuizzes(val === "" ? "" : Number(val));
                      setBanner({ type: "", text: "" });
                    }}
                    className="form-control w-24 rounded-xl border-2 border-indigo-200 bg-[#F8FAFF] focus:bg-white px-3 py-1.5 text-center font-display text-lg font-black text-indigo-900"
                  />
                  <span className="text-sm font-bold text-slate-600">
                    quiz{parsedMinQuizzes === 1 ? "" : "zes"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wide text-slate-500 mr-1">
                  Quick presets:
                </span>
                {MIN_QUIZZES_PRESETS.map((count) => {
                  const isSelected =
                    isMinQuizzesValid && parsedMinQuizzes === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => {
                        setLeaderboardMinQuizzes(count);
                        setBanner({ type: "", text: "" });
                      }}
                      className={`px-3 py-1.5 rounded-lg border-2 font-display text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                        isSelected
                          ? "bg-indigo-600 border-indigo-700 text-white shadow-xs"
                          : "bg-white hover:bg-indigo-50 border-indigo-200 text-slate-800"
                      }`}
                    >
                      {count} {count === 1 ? "quiz" : "quizzes"}
                      {count === 3 ? " (Default)" : ""}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Summary Preview */}
          <div className="rounded-xl sm:rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 p-4 flex items-start gap-3">
            <SparklesIcon
              className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="text-xs sm:text-sm text-emerald-950 space-y-1">
              <p className="font-display font-extrabold text-sm sm:text-base">
                Active Learner Experience Preview
              </p>
              <p>
                <strong>Question Timer:</strong>{" "}
                {questionTimerEnabled
                  ? `${isQuestionTimeLimitValid ? parsedQuestionTimeLimit : "—"} seconds per question; unanswered questions are marked wrong and automatically advance.`
                  : "Disabled (no time limit per question)."}
              </p>
              <p>
                <strong>Quiz Playback:</strong>{" "}
                {autoNextEnabled
                  ? `Automatically advances ${isDelayValid ? parsedDelay : "—"} second${parsedDelay === 1 ? "" : "s"} after answering (learners can still click Next immediately).`
                  : "Waits until the learner clicks Next Question manually."}
              </p>
              <p>
                <strong>Official Leaderboard:</strong>{" "}
                {leaderboardRankingMode === "accuracy"
                  ? `Best Accuracy first (requires ${isMinQuizzesValid ? parsedMinQuizzes : "—"} completed quiz${parsedMinQuizzes === 1 ? "" : "zes"} to qualify; ties broken by total points).`
                  : leaderboardRankingMode === "rating"
                    ? `Smart Genius Rating (Bayesian accuracy smoothed across ${isMinQuizzesValid ? parsedMinQuizzes * 10 : "—"} baseline questions).`
                    : "Most Points first (all-time total correct answers)."}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleResetDefaults}
              disabled={saving}
              className="kg-btn-soft min-h-10 sm:min-h-11 px-4 py-2 text-xs sm:text-sm"
            >
              Reset All to Defaults
            </button>

            <button
              type="submit"
              disabled={saving || !isFormValid || !hasUnsavedChanges}
              className="kg-btn-cta min-h-10 sm:min-h-11 px-6 py-2 text-sm sm:text-base"
            >
              <CheckCircleIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{saving ? "Saving..." : "Save Settings"}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
};

export default AdminSettings;
