import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ClockIcon,
  Cog6ToothIcon,
  EyeIcon,
  EyeSlashIcon,
  LockClosedIcon,
} from "@heroicons/react/24/outline";
import {
  ArrowPathIcon,
  BoltIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  PlayIcon,
  PuzzlePieceIcon,
  ShareIcon,
  SparklesIcon,
  TrophyIcon,
} from "@heroicons/react/24/solid";
import {
  fetchUserDashboard,
  fetchPublicLeaderboard,
  updateUserProfile,
  changeUserPassword,
} from "../services/api";
import { useAuth } from "../context/authContextStore";
import { consumeJustSyncedCount } from "../services/guestStorage";
import { formatDurationSec } from "../utils/formatDuration";
import ShareResultModal from "../components/Share/ShareResultModal";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "K";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getRankBadgeStyle(rank) {
  if (rank === 1) {
    return "bg-amber-100 text-amber-950 border-amber-400";
  }
  if (rank === 2) {
    return "bg-slate-200 text-slate-900 border-slate-400";
  }
  if (rank === 3) {
    return "bg-orange-100 text-orange-950 border-orange-300";
  }
  return "bg-indigo-50 text-indigo-900 border-indigo-200";
}

const LEADERBOARD_MODE_TABS = [
  { id: "accuracy", label: "Best Accuracy", shortLabel: "Accuracy", icon: ChartBarIcon },
  { id: "rating", label: "Smart Rating", shortLabel: "Rating", icon: SparklesIcon },
  { id: "points", label: "Most Points", shortLabel: "Points", icon: BoltIcon },
];

const UserDashboard = () => {
  const { user, updateLocalUser } = useAuth();

  const [activeTab, setActiveTab] = useState("history"); // "history" | "leaderboard" | "profile"
  const [dashboard, setDashboard] = useState(null);
  const [leaderboardRows, setLeaderboardRows] = useState([]);
  const [leaderboardMode, setLeaderboardMode] = useState("accuracy");
  const [leaderboardDefaultMode, setLeaderboardDefaultMode] = useState("accuracy");
  const [leaderboardMinQuizzes, setLeaderboardMinQuizzes] = useState(3);
  const [leaderboardSwitching, setLeaderboardSwitching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Profile form state
  const [nameInput, setNameInput] = useState(user?.name || "");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileStatus, setProfileStatus] = useState({ type: "", text: "" });

  // Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwStatus, setPwStatus] = useState({ type: "", text: "" });

  // Social share modal state
  const [sharePayload, setSharePayload] = useState(null);
  const [syncedCountBanner, setSyncedCountBanner] = useState(() =>
    consumeJustSyncedCount()
  );

  const loadDashboard = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchUserDashboard({ signal });
      setDashboard(data);
      setLeaderboardRows(data?.leaderboard || []);
      setLeaderboardMode(
        data?.leaderboardMeta?.mode ||
          data?.stats?.leaderboardMode ||
          "accuracy"
      );
      setLeaderboardDefaultMode(
        data?.leaderboardMeta?.defaultMode ||
          data?.stats?.leaderboardDefaultMode ||
          "accuracy"
      );
      setLeaderboardMinQuizzes(
        data?.leaderboardMeta?.minQuizzes ??
          data?.stats?.leaderboardMinQuizzes ??
          3
      );
      if (data?.profile?.name) {
        setNameInput(data.profile.name);
      }
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Could not load your dashboard right now.");
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.querySelector(":invalid")?.focus();
      return;
    }

    setProfileSaving(true);
    setProfileStatus({ type: "", text: "" });
    try {
      const res = await updateUserProfile({ name: nameInput.trim() });
      updateLocalUser(res.user);
      setDashboard((prev) =>
        prev ? { ...prev, profile: res.user } : prev
      );
      setProfileStatus({
        type: "success",
        text: "Your display name has been updated!",
      });
    } catch (err) {
      setProfileStatus({
        type: "error",
        text: err.message || "Failed to update name.",
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.querySelector(":invalid")?.focus();
      return;
    }

    setPwSaving(true);
    setPwStatus({ type: "", text: "" });
    try {
      const res = await changeUserPassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setPwStatus({
        type: "success",
        text: res.message || "Password updated successfully!",
      });
    } catch (err) {
      setPwStatus({
        type: "error",
        text: err.message || "Failed to update password.",
      });
    } finally {
      setPwSaving(false);
    }
  };

  const handleSwitchLeaderboardMode = async (nextMode) => {
    if (nextMode === leaderboardMode && !leaderboardSwitching) return;
    setLeaderboardMode(nextMode);
    setLeaderboardSwitching(true);
    try {
      const data = await fetchPublicLeaderboard({ mode: nextMode });
      setLeaderboardRows((data?.leaderboard || []).slice(0, 20));
      setLeaderboardMode(data?.mode || nextMode);
      setLeaderboardDefaultMode(data?.defaultMode || leaderboardDefaultMode);
      setLeaderboardMinQuizzes(data?.minQuizzes ?? leaderboardMinQuizzes);
    } catch {
      // Keep existing list on transient error
    } finally {
      setLeaderboardSwitching(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center px-3 py-10">
        <div className="kg-clay-card flex flex-col items-center p-6 sm:p-10 max-w-md w-full text-center">
          <progress
            aria-label="Loading your dashboard"
            className="loading-spinner mb-4"
          />
          <p className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
            Loading your dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center px-3 py-10">
        <div className="kg-clay-card w-full max-w-xl border-rose-200 p-5 sm:p-8 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600 mb-3">
            <ExclamationTriangleIcon className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl sm:text-3xl font-black text-rose-700 mb-1.5">
            Oops! Couldn&apos;t load your dashboard.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mb-5">{error}</p>
          <button
            type="button"
            onClick={() => loadDashboard()}
            className="kg-btn-cta min-h-11 px-6 py-2.5 text-base"
          >
            <ArrowPathIcon className="h-5 w-5" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    );
  }

  const profile = dashboard?.profile || user;
  const stats = dashboard?.stats || {};
  const history = dashboard?.history || [];
  const leaderboard = leaderboardRows;

  const tabs = [
    { id: "history", label: "History", fullLabel: "My Quiz History", icon: ClockIcon },
    { id: "leaderboard", label: "Ranks", fullLabel: "Leaderboard", icon: TrophyIcon },
    { id: "profile", label: "Profile", fullLabel: "Profile & Password", icon: Cog6ToothIcon },
  ];

  return (
    <div className="px-2.5 sm:px-5 lg:px-8 py-3 sm:py-6">
      <div className="max-w-6xl mx-auto space-y-3.5 sm:space-y-5">
        {syncedCountBanner > 0 && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl sm:rounded-2xl bg-emerald-50 border-2 border-emerald-300 px-3.5 py-2.5 sm:px-5 sm:py-3.5 text-emerald-950 shadow-xs"
          >
            <p className="font-display text-xs sm:text-base font-extrabold flex items-center gap-2">
              <CheckCircleIcon className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>
                Awesome! We synced {syncedCountBanner} guest quiz round
                {syncedCountBanner === 1 ? "" : "s"} from this device to your
                account and Leaderboard!
              </span>
            </p>
            <button
              type="button"
              onClick={() => setSyncedCountBanner(0)}
              className="kg-btn-success min-h-9 px-3.5 py-1 text-xs sm:text-sm whitespace-nowrap"
            >
              Got it
            </button>
          </div>
        )}

        {/* Welcome & Rank Banner */}
        <section className="rounded-2xl sm:rounded-[2rem] bg-indigo-600 text-white p-4 sm:p-7 shadow-xl border-2 border-indigo-500">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 sm:gap-5">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div
                aria-hidden="true"
                className="inline-flex h-11 w-11 sm:h-15 sm:w-15 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-yellow-400 text-slate-950 font-display text-lg sm:text-2xl font-black shadow-md border-2 border-yellow-200"
              >
                {getInitials(profile?.name)}
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-xl sm:text-3xl lg:text-4xl font-black truncate">
                  Hello, {profile?.name}!
                </h1>
                <p className="text-indigo-100 text-xs sm:text-base truncate">
                  {profile?.email}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 sm:gap-3">
              <Link
                to="/quiz"
                className="kg-btn-cta min-h-10 sm:min-h-12 px-4 sm:px-6 py-2 sm:py-2.5 text-sm sm:text-base whitespace-nowrap"
              >
                <PlayIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                <span>Play New Quiz</span>
              </Link>
              {stats.quizzesPlayed > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setSharePayload({
                      headline: `${profile?.name}'s Kids Genius Stats`,
                      text: `🏆 I'm ranked ${
                        stats.rank ? `#${stats.rank}` : "on the board"
                      } on Kids Genius with ${stats.totalScore} points across ${
                        stats.quizzesPlayed
                      } quizzes (${stats.avgPercentage}% accuracy)! Come challenge me!`,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-10 sm:min-h-12 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-white/15 hover:bg-white/25 border-2 border-white/30 text-white font-display font-extrabold text-sm sm:text-base transition cursor-pointer whitespace-nowrap"
                >
                  <ShareIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                  <span>Share Rank</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3.5 mt-4 sm:mt-6">
            <div className="rounded-xl sm:rounded-2xl bg-white/15 backdrop-blur-xs border border-white/20 p-2.5 sm:p-4">
              <div className="flex items-center justify-between text-indigo-100 text-[11px] sm:text-sm font-bold">
                <span>Rank</span>
                <TrophyIcon className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-300 shrink-0" aria-hidden="true" />
              </div>
              <p className="font-display text-xl sm:text-3xl font-black mt-1">
                {stats.rank
                  ? `#${stats.rank}`
                  : stats.quizzesPlayed > 0 && stats.quizzesNeeded > 0
                    ? "Qualifying"
                    : "Unranked"}
              </p>
              <p className="text-[11px] sm:text-xs text-indigo-100/90 mt-0.5 truncate">
                {stats.rank
                  ? `of ${stats.totalRankedPlayers} ranked player(s)`
                  : stats.quizzesPlayed > 0 && stats.quizzesNeeded > 0
                    ? `Play ${stats.quizzesNeeded} more quiz${stats.quizzesNeeded === 1 ? "" : "zes"} to rank`
                    : "Finish 1 quiz to rank!"}
              </p>
            </div>

            <div className="rounded-xl sm:rounded-2xl bg-white/15 backdrop-blur-xs border border-white/20 p-2.5 sm:p-4">
              <div className="flex items-center justify-between text-indigo-100 text-[11px] sm:text-sm font-bold">
                <span>Quizzes</span>
                <PuzzlePieceIcon className="h-4 w-4 sm:h-5 sm:w-5 text-sky-200 shrink-0" aria-hidden="true" />
              </div>
              <p className="font-display text-xl sm:text-3xl font-black mt-1">
                {stats.quizzesPlayed || 0}
              </p>
              <p className="text-[11px] sm:text-xs text-indigo-100/90 mt-0.5 truncate">
                Best: {stats.bestScore || 0} pts
              </p>
            </div>

            <div className="rounded-xl sm:rounded-2xl bg-white/15 backdrop-blur-xs border border-white/20 p-2.5 sm:p-4">
              <div className="flex items-center justify-between text-indigo-100 text-[11px] sm:text-sm font-bold">
                <span>Points</span>
                <BoltIcon className="h-4 w-4 sm:h-5 sm:w-5 text-amber-300 shrink-0" aria-hidden="true" />
              </div>
              <p className="font-display text-xl sm:text-3xl font-black mt-1">
                {stats.totalScore || 0}
              </p>
              <p className="text-[11px] sm:text-xs text-indigo-100/90 mt-0.5 truncate">
                of {stats.totalQuestions || 0} Qs
              </p>
            </div>

            <div className="rounded-xl sm:rounded-2xl bg-white/15 backdrop-blur-xs border border-white/20 p-2.5 sm:p-4">
              <div className="flex items-center justify-between text-indigo-100 text-[11px] sm:text-sm font-bold">
                <span>Accuracy</span>
                <ChartBarIcon className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-300 shrink-0" aria-hidden="true" />
              </div>
              <p className="font-display text-xl sm:text-3xl font-black mt-1">
                {stats.avgPercentage || 0}%
              </p>
              <p className="text-[11px] sm:text-xs text-indigo-100/90 mt-0.5 truncate">All-time avg</p>
            </div>
          </div>
        </section>

        {/* Dashboard Section Tabs */}
        <div
          role="tablist"
          aria-label="Dashboard sections"
          className="grid grid-cols-3 gap-1.5 sm:gap-2 bg-white p-1.5 sm:p-2 rounded-xl sm:rounded-2xl shadow-xs border-2 border-indigo-100"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-10 sm:min-h-11 py-2 px-2 sm:px-4 rounded-lg sm:rounded-xl font-display text-xs sm:text-base font-extrabold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-700 hover:bg-indigo-50 hover:text-indigo-900"
                }`}
              >
                <Icon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">{tab.label}</span>
                <span className="hidden sm:inline">{tab.fullLabel}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: QUIZ PARTICIPATION HISTORY */}
        {activeTab === "history" && (
          <section className="kg-clay-card p-3 sm:p-6">
            <h2
              id="user-history-heading"
              className="font-display text-lg sm:text-2xl font-black text-slate-900 mb-3 sm:mb-4"
            >
              Quiz Participation History
            </h2>

            {history.length === 0 ? (
              <div className="text-center py-8 px-4 rounded-xl sm:rounded-2xl bg-[#F8FAFF] border-2 border-dashed border-indigo-200">
                <p className="font-display text-lg sm:text-2xl font-extrabold text-slate-800 mb-1.5">
                  No completed quizzes yet!
                </p>
                <p className="text-xs sm:text-base text-slate-600 mb-5">
                  Finish your first 10-question round to start building your
                  learning streak.
                </p>
                <Link
                  to="/quiz"
                  className="kg-btn-cta min-h-11 px-6 py-2.5 text-sm sm:text-base"
                >
                  <PlayIcon className="h-5 w-5" aria-hidden="true" />
                  <span>Start Your First Quiz</span>
                </Link>
              </div>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="user-history-heading"
                className="overflow-x-auto"
              >
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-indigo-100 text-slate-600 text-[11px] sm:text-xs uppercase tracking-wider">
                      <th scope="col" className="py-2 px-2 sm:py-3 sm:px-4 font-extrabold">
                        Topic
                      </th>
                      <th scope="col" className="py-2 px-2 sm:py-3 sm:px-4 font-extrabold whitespace-nowrap">
                        Score
                      </th>
                      <th scope="col" className="py-2 px-2 sm:py-3 sm:px-4 font-extrabold whitespace-nowrap">
                        Accuracy
                      </th>
                      <th scope="col" className="py-2 px-2 sm:py-3 sm:px-4 font-extrabold whitespace-nowrap">
                        Time
                      </th>
                      <th scope="col" className="py-2 px-2 sm:py-3 sm:px-4 font-extrabold whitespace-nowrap">
                        Date Played
                      </th>
                      <th
                        scope="col"
                        className="py-2 px-2 sm:py-3 sm:px-4 font-extrabold text-right whitespace-nowrap"
                      >
                        Share
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-slate-100 hover:bg-indigo-50/40 transition-colors text-xs sm:text-sm"
                      >
                        <td className="py-2 px-2 sm:py-3 sm:px-4 font-display font-extrabold text-slate-900">
                          <span aria-hidden="true" className="mr-1.5">
                            {item.topicIcon || "📚"}
                          </span>
                          {item.topicName}
                        </td>
                        <td className="py-2 px-2 sm:py-3 sm:px-4 font-display font-black text-slate-900 whitespace-nowrap">
                          {item.score} / {item.totalQuestions}
                        </td>
                        <td className="py-2 px-2 sm:py-3 sm:px-4 whitespace-nowrap">
                          <span
                            className={`inline-block px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-extrabold border ${
                              item.percentage >= 80
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : item.percentage >= 50
                                  ? "bg-amber-50 text-amber-900 border-amber-200"
                                  : "bg-rose-50 text-rose-800 border-rose-200"
                            }`}
                          >
                            {item.percentage}%
                          </span>
                        </td>
                        <td className="py-2 px-2 sm:py-3 sm:px-4 text-slate-600 font-medium whitespace-nowrap">
                          {formatDurationSec(item.durationSec)}
                        </td>
                        <td className="py-2 px-2 sm:py-3 sm:px-4 text-slate-500 whitespace-nowrap">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-2 px-2 sm:py-3 sm:px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-label={`Share ${item.topicName} result`}
                            onClick={() =>
                              setSharePayload({
                                headline: `${item.topicIcon || "📚"} ${item.topicName} Quiz Result`,
                                text: `🎉 I scored ${item.score}/${item.totalQuestions} (${item.percentage}%) in ${item.topicName} on Kids Genius! Can you beat my score?`,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2 py-1.5 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer"
                          >
                            <ShareIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="hidden sm:inline">Share</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB 2: LEADERBOARD */}
        {activeTab === "leaderboard" && (
          <section className="kg-clay-card p-3 sm:p-6 space-y-3 sm:space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrophyIcon className="h-5 w-5 sm:h-6 sm:w-6 text-amber-500 shrink-0" aria-hidden="true" />
                <h2
                  id="user-leaderboard-heading"
                  className="font-display text-lg sm:text-2xl font-black text-slate-900"
                >
                  Kids Genius Leaderboard
                </h2>
              </div>
              {stats.rank ? (
                <span className="inline-flex items-center gap-1.5 bg-amber-100 border-2 border-amber-300 text-slate-900 font-display font-extrabold text-xs sm:text-sm px-3 py-1 rounded-full">
                  Your Rank: #{stats.rank}
                </span>
              ) : stats.quizzesNeeded > 0 ? (
                <span className="inline-flex items-center gap-1.5 bg-indigo-50 border-2 border-indigo-200 text-indigo-900 font-display font-extrabold text-xs sm:text-sm px-3 py-1 rounded-full">
                  +{stats.quizzesNeeded} quiz{stats.quizzesNeeded === 1 ? "" : "zes"} to qualify
                </span>
              ) : null}
            </div>

            <div
              role="tablist"
              aria-label="Dashboard leaderboard ranking mode"
              className="grid grid-cols-3 gap-1.5 bg-[#F8FAFF] p-1 rounded-xl border border-indigo-100"
            >
              {LEADERBOARD_MODE_TABS.map((modeTab) => {
                const ModeIcon = modeTab.icon;
                const isSelected = leaderboardMode === modeTab.id;
                const isOfficial = leaderboardDefaultMode === modeTab.id;
                return (
                  <button
                    key={modeTab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSwitchLeaderboardMode(modeTab.id)}
                    className={`min-h-9 py-1.5 px-2 sm:px-3 rounded-lg font-display text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "text-slate-700 hover:bg-indigo-100/70"
                    }`}
                  >
                    <ModeIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="sm:hidden">{modeTab.shortLabel}</span>
                    <span className="hidden sm:inline">{modeTab.label}</span>
                    {isOfficial && (
                      <span
                        className={`hidden md:inline-block text-[10px] uppercase px-1.5 py-0.5 rounded-full font-extrabold ${
                          isSelected
                            ? "bg-yellow-300 text-slate-950"
                            : "bg-indigo-100 text-indigo-800"
                        }`}
                      >
                        Official
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {leaderboardMode === "accuracy" && leaderboardMinQuizzes > 1 && (
              <p className="text-xs text-slate-600">
                Ranked by overall accuracy · minimum{" "}
                <strong>{leaderboardMinQuizzes} quizzes</strong> required to qualify.
              </p>
            )}

            {leaderboard.length === 0 ? (
              <p className="text-sm sm:text-lg text-slate-600 py-8 text-center">
                No scores on the leaderboard yet—be the first #1 champion!
              </p>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="user-leaderboard-heading"
                className={`overflow-x-auto transition-opacity ${
                  leaderboardSwitching ? "opacity-60" : "opacity-100"
                }`}
              >
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-indigo-100 text-slate-600 text-[11px] sm:text-xs uppercase tracking-wider">
                      <th scope="col" className="py-2 px-2 sm:py-3 sm:px-4 font-extrabold whitespace-nowrap">
                        Rank
                      </th>
                      <th scope="col" className="py-2 px-2 sm:py-3 sm:px-4 font-extrabold">
                        Player
                      </th>
                      {leaderboardMode === "rating" && (
                        <th scope="col" className="py-2 px-2 sm:py-3 sm:px-4 font-extrabold whitespace-nowrap text-indigo-700">
                          Rating
                        </th>
                      )}
                      <th
                        scope="col"
                        className={`py-2 px-2 sm:py-3 sm:px-4 font-extrabold whitespace-nowrap ${
                          leaderboardMode === "accuracy" ? "text-emerald-700" : ""
                        }`}
                      >
                        Accuracy
                      </th>
                      <th
                        scope="col"
                        className={`py-2 px-2 sm:py-3 sm:px-4 font-extrabold whitespace-nowrap ${
                          leaderboardMode === "points" ? "text-indigo-700" : ""
                        }`}
                      >
                        Points
                      </th>
                      <th scope="col" className="py-2 px-2 sm:py-3 sm:px-4 font-extrabold whitespace-nowrap">
                        Quizzes
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((row, idx) => (
                      <tr
                        key={row.rank ? `rank-${row.rank}` : `qualifying-${row.name}-${idx}`}
                        className={`border-b border-slate-100 transition-colors text-xs sm:text-sm ${
                          row.isCurrentUser
                            ? "bg-amber-50/90 font-bold"
                            : row.qualified === false
                              ? "bg-slate-50/60 text-slate-500"
                              : "hover:bg-indigo-50/35"
                        }`}
                      >
                        <td className="py-2 px-2 sm:py-3 sm:px-4 whitespace-nowrap">
                          {row.rank ? (
                            <span
                              className={`inline-flex items-center justify-center min-w-9 sm:min-w-11 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full border font-display text-xs sm:text-sm font-black ${getRankBadgeStyle(
                                row.rank
                              )}`}
                            >
                              #{row.rank}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full border border-slate-300 bg-slate-100 text-slate-600 text-[10px] sm:text-xs font-extrabold">
                              +{row.quizzesNeeded} quiz{row.quizzesNeeded === 1 ? "" : "zes"}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2 sm:py-3 sm:px-4 font-display text-xs sm:text-base font-extrabold text-slate-900">
                          {row.name}
                          {row.isCurrentUser && (
                            <span className="ml-1.5 text-[10px] sm:text-xs bg-indigo-600 text-white px-2 py-0.5 rounded-full font-bold">
                              You
                            </span>
                          )}
                        </td>
                        {leaderboardMode === "rating" && (
                          <td className="py-2 px-2 sm:py-3 sm:px-4 font-display text-xs sm:text-base font-black text-indigo-700 whitespace-nowrap">
                            {row.geniusRating}
                          </td>
                        )}
                        <td
                          className={`py-2 px-2 sm:py-3 sm:px-4 whitespace-nowrap ${
                            leaderboardMode === "accuracy"
                              ? "font-display text-xs sm:text-base font-black text-emerald-700"
                              : "text-slate-800 font-bold"
                          }`}
                        >
                          {row.avgPercentage}%
                        </td>
                        <td
                          className={`py-2 px-2 sm:py-3 sm:px-4 whitespace-nowrap ${
                            leaderboardMode === "points"
                              ? "font-display text-xs sm:text-base font-black text-indigo-700"
                              : "text-slate-800 font-bold"
                          }`}
                        >
                          {row.totalScore} pts
                        </td>
                        <td className="py-2 px-2 sm:py-3 sm:px-4 text-slate-700 font-semibold whitespace-nowrap">
                          {row.quizzesPlayed}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB 3: PROFILE & PASSWORD SETTINGS */}
        {activeTab === "profile" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-5">
            {/* Update Display Name + Immutable Email */}
            <section className="kg-clay-card p-4 sm:p-6">
              <h2
                id="profile-form-heading"
                className="font-display text-lg sm:text-2xl font-black text-slate-900 mb-3 sm:mb-4"
              >
                Profile Details
              </h2>

              {profileStatus.text && (
                <div
                  role="status"
                  className={`mb-3.5 rounded-xl px-3.5 py-2.5 text-sm font-bold border-2 ${
                    profileStatus.type === "success"
                      ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                      : "bg-rose-50 border-rose-300 text-rose-800"
                  }`}
                >
                  {profileStatus.text}
                </div>
              )}

              <form
                aria-labelledby="profile-form-heading"
                method="post"
                onSubmit={handleProfileSave}
                className="space-y-3.5 sm:space-y-4"
              >
                <div>
                  <label
                    htmlFor="profile-email-locked"
                    className="flex items-center gap-1.5 font-display text-sm sm:text-base font-extrabold text-slate-800 mb-0.5"
                  >
                    <span>Email Address (Primary Key)</span>
                    <LockClosedIcon
                      className="h-4 w-4 text-slate-500 shrink-0"
                      aria-hidden="true"
                    />
                  </label>
                  <span
                    id="profile-email-note"
                    className="block text-xs text-slate-500 mb-1"
                  >
                    Your email is unique and permanent—it cannot be changed.
                  </span>
                  <input
                    id="profile-email-locked"
                    name="email"
                    type="email"
                    readOnly
                    aria-describedby="profile-email-note"
                    value={profile?.email || ""}
                    className="form-control w-full rounded-xl border-2 border-slate-200 bg-slate-100 px-3.5 py-2.5 text-base text-slate-600 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-name"
                    className="block font-display text-sm sm:text-base font-extrabold text-slate-800 mb-1"
                  >
                    Full Name <span className="text-rose-600" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="profile-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    minLength={2}
                    maxLength={80}
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3.5 py-2.5 text-base text-slate-900"
                  />
                  <div className="field-error-msg">
                    Name must be between 2 and 80 characters.
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={profileSaving}
                  className="kg-btn-primary min-h-10 sm:min-h-11 px-5 py-2.5 text-sm sm:text-base"
                >
                  {profileSaving ? "Saving..." : "Save Profile Name"}
                </button>
              </form>
            </section>

            {/* Change Password */}
            <section className="kg-clay-card p-4 sm:p-6">
              <h2
                id="password-form-heading"
                className="font-display text-lg sm:text-2xl font-black text-slate-900 mb-3 sm:mb-4"
              >
                Change Password
              </h2>

              {pwStatus.text && (
                <div
                  role="status"
                  className={`mb-3.5 rounded-xl px-3.5 py-2.5 text-sm font-bold border-2 ${
                    pwStatus.type === "success"
                      ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                      : "bg-rose-50 border-rose-300 text-rose-800"
                  }`}
                >
                  {pwStatus.text}
                </div>
              )}

              <form
                aria-labelledby="password-form-heading"
                method="post"
                onSubmit={handlePasswordChange}
                className="space-y-3.5 sm:space-y-4"
              >
                <div>
                  <label
                    htmlFor="current-password"
                    className="block font-display text-sm sm:text-base font-extrabold text-slate-800 mb-1"
                  >
                    Current Password{" "}
                    <span className="text-rose-600" aria-hidden="true">*</span>
                  </label>
                  <div className="password-input-wrap relative flex items-center">
                    <input
                      id="current-password"
                      name="currentPassword"
                      type={showPasswords ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3.5 py-2.5 pr-12 text-base text-slate-900"
                    />
                    <button
                      type="button"
                      aria-pressed={showPasswords}
                      aria-label={
                        showPasswords ? "Hide passwords" : "Show passwords"
                      }
                      onClick={() => setShowPasswords((p) => !p)}
                      className="absolute right-1.5 inline-flex items-center justify-center h-9 w-9 rounded-lg text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                    >
                      {showPasswords ? (
                        <EyeSlashIcon className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <EyeIcon className="h-5 w-5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <div className="field-error-msg">
                    Enter your current password.
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="new-password"
                    className="block font-display text-sm sm:text-base font-extrabold text-slate-800 mb-0.5"
                  >
                    New Password{" "}
                    <span className="text-rose-600" aria-hidden="true">*</span>
                  </label>
                  <span
                    id="new-pw-hint"
                    className="block text-xs text-slate-500 mb-1"
                  >
                    At least 6 characters long.
                  </span>
                  <input
                    id="new-password"
                    name="newPassword"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="new-password"
                    minLength={6}
                    maxLength={128}
                    aria-describedby="new-pw-hint"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3.5 py-2.5 text-base text-slate-900"
                  />
                  <div className="field-error-msg">
                    New password must be at least 6 characters.
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={pwSaving}
                  className="kg-btn-cta min-h-10 sm:min-h-11 px-5 py-2.5 text-sm sm:text-base"
                >
                  {pwSaving ? "Updating..." : "Update Password"}
                </button>
              </form>
            </section>
          </div>
        )}
      </div>

      <ShareResultModal
        open={Boolean(sharePayload)}
        onClose={() => setSharePayload(null)}
        shareData={sharePayload}
      />
    </div>
  );
};

export default UserDashboard;
