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

const UserDashboard = () => {
  const { user, updateLocalUser } = useAuth();

  const [activeTab, setActiveTab] = useState("history"); // "history" | "leaderboard" | "profile"
  const [dashboard, setDashboard] = useState(null);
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

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="kg-clay-card flex flex-col items-center p-10 max-w-md w-full text-center">
          <progress
            aria-label="Loading your dashboard"
            className="loading-spinner mb-5"
          />
          <p className="font-display text-2xl font-extrabold text-slate-900">
            Loading your dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 py-14">
        <div className="kg-clay-card w-full max-w-xl border-rose-200 p-8 text-center">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 mb-4">
            <ExclamationTriangleIcon className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-rose-700 mb-2">
            Oops! Couldn&apos;t load your dashboard.
          </h1>
          <p className="text-base text-slate-600 mb-6">{error}</p>
          <button
            type="button"
            onClick={() => loadDashboard()}
            className="kg-btn-cta min-h-13 px-8 py-3 text-lg"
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
  const leaderboard = dashboard?.leaderboard || [];

  const tabs = [
    { id: "history", label: "My Quiz History", icon: ClockIcon },
    { id: "leaderboard", label: "Leaderboard", icon: TrophyIcon },
    { id: "profile", label: "Profile & Password", icon: Cog6ToothIcon },
  ];

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {syncedCountBanner > 0 && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald-50 border-2 border-emerald-300 px-5 py-4 text-emerald-950 shadow-xs"
          >
            <p className="font-display text-base sm:text-lg font-extrabold flex items-center gap-2">
              <CheckCircleIcon className="h-6 w-6 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>
                Awesome! We synced {syncedCountBanner} guest quiz round
                {syncedCountBanner === 1 ? "" : "s"} from this device to your
                account and Leaderboard!
              </span>
            </p>
            <button
              type="button"
              onClick={() => setSyncedCountBanner(0)}
              className="kg-btn-success min-h-10 px-4 py-1.5 text-sm"
            >
              Got it
            </button>
          </div>
        )}

        {/* Welcome & Rank Banner */}
        <section className="rounded-[2rem] bg-linear-to-br from-indigo-600 via-blue-600 to-violet-700 text-white p-6 sm:p-8 shadow-xl kg-hero-pattern border-2 border-indigo-400/40">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div className="flex items-center gap-4">
              <div
                aria-hidden="true"
                className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-yellow-400 text-slate-950 font-display text-2xl font-black shadow-md border-2 border-yellow-200"
              >
                {getInitials(profile?.name)}
              </div>
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-yellow-200">
                  <SparklesIcon className="h-3.5 w-3.5 text-yellow-300" aria-hidden="true" />
                  <span>Learner Dashboard</span>
                </span>
                <h1 className="font-display text-3xl sm:text-4xl font-black mt-1">
                  Hello, {profile?.name}!
                </h1>
                <p className="text-indigo-100 text-sm sm:text-base">
                  {profile?.email}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/quiz"
                className="kg-btn-cta min-h-13 px-6 py-3 text-base sm:text-lg"
              >
                <PlayIcon className="h-5 w-5" aria-hidden="true" />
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
                  className="inline-flex items-center justify-center gap-2 min-h-13 px-5 py-3 rounded-2xl bg-white/15 hover:bg-white/25 border-2 border-white/30 text-white font-display font-extrabold text-base sm:text-lg transition cursor-pointer"
                >
                  <ShareIcon className="h-5 w-5" aria-hidden="true" />
                  <span>Share My Rank</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 mt-7">
            <div className="rounded-2xl bg-white/15 backdrop-blur-xs border border-white/20 p-4">
              <div className="flex items-center justify-between text-indigo-100 text-xs sm:text-sm font-bold">
                <span>Leaderboard Rank</span>
                <TrophyIcon className="h-5 w-5 text-yellow-300" aria-hidden="true" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-black mt-1.5">
                {stats.rank ? `#${stats.rank}` : "Unranked"}
              </p>
              <p className="text-xs text-indigo-100/90 mt-0.5">
                {stats.rank
                  ? `Out of ${stats.totalRankedPlayers} active player(s)`
                  : "Finish 1 quiz to rank!"}
              </p>
            </div>

            <div className="rounded-2xl bg-white/15 backdrop-blur-xs border border-white/20 p-4">
              <div className="flex items-center justify-between text-indigo-100 text-xs sm:text-sm font-bold">
                <span>Quizzes Played</span>
                <PuzzlePieceIcon className="h-5 w-5 text-sky-200" aria-hidden="true" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-black mt-1.5">
                {stats.quizzesPlayed || 0}
              </p>
              <p className="text-xs text-indigo-100/90 mt-0.5">
                Best round: {stats.bestScore || 0} pts
              </p>
            </div>

            <div className="rounded-2xl bg-white/15 backdrop-blur-xs border border-white/20 p-4">
              <div className="flex items-center justify-between text-indigo-100 text-xs sm:text-sm font-bold">
                <span>Total Points</span>
                <BoltIcon className="h-5 w-5 text-amber-300" aria-hidden="true" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-black mt-1.5">
                {stats.totalScore || 0}
              </p>
              <p className="text-xs text-indigo-100/90 mt-0.5">
                Out of {stats.totalQuestions || 0} questions
              </p>
            </div>

            <div className="rounded-2xl bg-white/15 backdrop-blur-xs border border-white/20 p-4">
              <div className="flex items-center justify-between text-indigo-100 text-xs sm:text-sm font-bold">
                <span>Average Accuracy</span>
                <ChartBarIcon className="h-5 w-5 text-emerald-300" aria-hidden="true" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-black mt-1.5">
                {stats.avgPercentage || 0}%
              </p>
              <p className="text-xs text-indigo-100/90 mt-0.5">All-time average</p>
            </div>
          </div>
        </section>

        {/* Dashboard Section Tabs */}
        <div
          role="tablist"
          aria-label="Dashboard sections"
          className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl shadow-xs border-2 border-indigo-100"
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
                className={`flex-1 min-w-44 min-h-12 py-2.5 px-4 rounded-xl font-display text-base font-extrabold inline-flex items-center justify-center gap-2 transition cursor-pointer ${
                  isSelected
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-700 hover:bg-indigo-50 hover:text-indigo-900"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: QUIZ PARTICIPATION HISTORY */}
        {activeTab === "history" && (
          <section className="kg-clay-card p-6 sm:p-7">
            <h2
              id="user-history-heading"
              className="font-display text-2xl font-black text-slate-900 mb-5"
            >
              Quiz Participation History
            </h2>

            {history.length === 0 ? (
              <div className="text-center py-12 px-4 rounded-2xl bg-[#F8FAFF] border-2 border-dashed border-indigo-200">
                <p className="font-display text-2xl font-extrabold text-slate-800 mb-2">
                  No completed quizzes yet!
                </p>
                <p className="text-slate-600 mb-6">
                  Finish your first 10-question round to start building your
                  learning streak.
                </p>
                <Link
                  to="/quiz"
                  className="kg-btn-cta min-h-13 px-8 py-3.5 text-lg"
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
                    <tr className="border-b-2 border-indigo-100 text-slate-600 text-xs uppercase tracking-wider">
                      <th scope="col" className="py-3 px-4 font-extrabold">
                        Topic
                      </th>
                      <th scope="col" className="py-3 px-4 font-extrabold">
                        Score
                      </th>
                      <th scope="col" className="py-3 px-4 font-extrabold">
                        Accuracy
                      </th>
                      <th scope="col" className="py-3 px-4 font-extrabold">
                        Time
                      </th>
                      <th scope="col" className="py-3 px-4 font-extrabold">
                        Date Played
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 font-extrabold text-right"
                      >
                        Share
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-slate-100 hover:bg-indigo-50/40 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-display font-extrabold text-slate-900 text-base">
                          <span aria-hidden="true" className="mr-2">
                            {item.topicIcon || "📚"}
                          </span>
                          {item.topicName}
                        </td>
                        <td className="py-3.5 px-4 font-display font-black text-slate-900 text-base">
                          {item.score} / {item.totalQuestions}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold border ${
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
                        <td className="py-3.5 px-4 text-slate-600 font-medium text-sm">
                          {formatDurationSec(item.durationSec)}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 text-sm">
                          {new Date(item.createdAt).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setSharePayload({
                                headline: `${item.topicIcon || "📚"} ${item.topicName} Quiz Result`,
                                text: `🎉 I scored ${item.score}/${item.totalQuestions} (${item.percentage}%) in ${item.topicName} on Kids Genius! Can you beat my score?`,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer"
                          >
                            <ShareIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Share</span>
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
          <section className="kg-clay-card p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2.5">
                <TrophyIcon className="h-7 w-7 text-amber-500" aria-hidden="true" />
                <h2
                  id="user-leaderboard-heading"
                  className="font-display text-2xl font-black text-slate-900"
                >
                  Kids Genius Leaderboard
                </h2>
              </div>
              {stats.rank && (
                <span className="inline-flex items-center gap-1.5 bg-amber-100 border-2 border-amber-300 text-slate-900 font-display font-extrabold text-sm px-4 py-1.5 rounded-full">
                  Your Current Rank: #{stats.rank}
                </span>
              )}
            </div>

            {leaderboard.length === 0 ? (
              <p className="text-lg text-slate-600 py-10 text-center">
                No scores on the leaderboard yet—be the first #1 champion!
              </p>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="user-leaderboard-heading"
                className="overflow-x-auto"
              >
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-indigo-100 text-slate-600 text-xs uppercase tracking-wider">
                      <th scope="col" className="py-3 px-4 font-extrabold">
                        Rank
                      </th>
                      <th scope="col" className="py-3 px-4 font-extrabold">
                        Player
                      </th>
                      <th scope="col" className="py-3 px-4 font-extrabold">
                        Total Points
                      </th>
                      <th scope="col" className="py-3 px-4 font-extrabold">
                        Quizzes
                      </th>
                      <th scope="col" className="py-3 px-4 font-extrabold">
                        Avg Accuracy
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((row) => (
                      <tr
                        key={row.rank}
                        className={`border-b border-slate-100 transition-colors ${
                          row.isCurrentUser
                            ? "bg-amber-50/90 font-bold"
                            : "hover:bg-indigo-50/35"
                        }`}
                      >
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center justify-center min-w-11 px-2.5 py-1 rounded-full border font-display text-sm font-black ${getRankBadgeStyle(
                              row.rank
                            )}`}
                          >
                            #{row.rank}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-display text-base font-extrabold text-slate-900">
                          {row.name}
                          {row.isCurrentUser && (
                            <span className="ml-2 text-xs bg-indigo-600 text-white px-2.5 py-0.5 rounded-full font-bold">
                              You
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-display text-base font-black text-indigo-700">
                          {row.totalScore} pts
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 font-semibold">
                          {row.quizzesPlayed}
                        </td>
                        <td className="py-3.5 px-4 text-slate-800 font-bold">
                          {row.avgPercentage}%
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Update Display Name + Immutable Email */}
            <section className="kg-clay-card p-6 sm:p-7">
              <h2
                id="profile-form-heading"
                className="font-display text-2xl font-black text-slate-900 mb-4"
              >
                Profile Details
              </h2>

              {profileStatus.text && (
                <div
                  role="status"
                  className={`mb-4 rounded-xl px-4 py-3 font-bold border-2 ${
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
                className="space-y-5"
              >
                <div>
                  <label
                    htmlFor="profile-email-locked"
                    className="flex items-center gap-1.5 font-display text-base font-extrabold text-slate-800 mb-0.5"
                  >
                    <span>Email Address (Primary Key)</span>
                    <LockClosedIcon
                      className="h-4 w-4 text-slate-500"
                      aria-hidden="true"
                    />
                  </label>
                  <span
                    id="profile-email-note"
                    className="block text-xs text-slate-500 mb-1.5"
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
                    className="form-control w-full rounded-xl border-2 border-slate-200 bg-slate-100 px-4 py-3 text-base text-slate-600 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-name"
                    className="block font-display text-base font-extrabold text-slate-800 mb-1.5"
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
                    className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-4 py-3 text-base text-slate-900"
                  />
                  <div className="field-error-msg">
                    Name must be between 2 and 80 characters.
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={profileSaving}
                  className="kg-btn-primary min-h-12 px-6 py-3 text-base"
                >
                  {profileSaving ? "Saving..." : "Save Profile Name"}
                </button>
              </form>
            </section>

            {/* Change Password */}
            <section className="kg-clay-card p-6 sm:p-7">
              <h2
                id="password-form-heading"
                className="font-display text-2xl font-black text-slate-900 mb-4"
              >
                Change Password
              </h2>

              {pwStatus.text && (
                <div
                  role="status"
                  className={`mb-4 rounded-xl px-4 py-3 font-bold border-2 ${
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
                className="space-y-5"
              >
                <div>
                  <label
                    htmlFor="current-password"
                    className="block font-display text-base font-extrabold text-slate-800 mb-1.5"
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
                      className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-4 py-3 pr-12 text-base text-slate-900"
                    />
                    <button
                      type="button"
                      aria-pressed={showPasswords}
                      aria-label={
                        showPasswords ? "Hide passwords" : "Show passwords"
                      }
                      onClick={() => setShowPasswords((p) => !p)}
                      className="absolute right-2 inline-flex items-center justify-center min-h-10 min-w-10 rounded-lg text-slate-600 hover:bg-slate-200/70 cursor-pointer"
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
                    className="block font-display text-base font-extrabold text-slate-800 mb-0.5"
                  >
                    New Password{" "}
                    <span className="text-rose-600" aria-hidden="true">*</span>
                  </label>
                  <span
                    id="new-pw-hint"
                    className="block text-xs text-slate-500 mb-1.5"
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
                    className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-4 py-3 text-base text-slate-900"
                  />
                  <div className="field-error-msg">
                    New password must be at least 6 characters.
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={pwSaving}
                  className="kg-btn-cta min-h-12 px-6 py-3 text-base"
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
