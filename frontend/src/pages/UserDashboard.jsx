import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { EyeIcon, EyeSlashIcon, LockClosedIcon } from "@heroicons/react/24/outline";
import {
  fetchUserDashboard,
  updateUserProfile,
  changeUserPassword,
} from "../services/api";
import { useAuth } from "../context/authContextStore";
import { consumeJustSyncedCount } from "../services/guestStorage";
import { formatDurationSec } from "../utils/formatDuration";
import ShareResultModal from "../components/Share/ShareResultModal";

function rankBadge(rank) {
  if (rank === 1) return "🥇 #1";
  if (rank === 2) return "🥈 #2";
  if (rank === 3) return "🥉 #3";
  return `#${rank}`;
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
      <div className="flex justify-center px-4 pt-16 pb-24">
        <div className="flex flex-col items-center bg-white shadow-lg rounded-2xl p-10 max-w-lg w-full text-center">
          <progress
            aria-label="Loading your dashboard"
            className="loading-spinner mb-4"
          />
          <p className="text-2xl font-bold text-gray-800">
            Loading your dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center px-4 pt-14 pb-24">
        <div className="w-full max-w-xl bg-white border-2 border-red-300 shadow-lg rounded-2xl p-8 text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-red-600 mb-3">
            Oops! Couldn&apos;t load your dashboard.
          </h1>
          <p className="text-lg text-gray-700 mb-6">{error}</p>
          <button
            type="button"
            onClick={() => loadDashboard()}
            className="bg-yellow-400 hover:bg-yellow-300 text-black text-xl font-bold px-8 py-3.5 rounded-2xl shadow-md transition cursor-pointer"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const profile = dashboard?.profile || user;
  const stats = dashboard?.stats || {};
  const history = dashboard?.history || [];
  const leaderboard = dashboard?.leaderboard || [];

  return (
    <div className="max-w-6xl mx-auto px-4 pt-8 pb-28 space-y-6">
      {syncedCountBanner > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-green-50 border-2 border-green-400 px-5 py-4 text-green-900 shadow-sm"
        >
          <p className="text-lg font-bold">
            🎉 Awesome! We synced {syncedCountBanner} guest quiz round
            {syncedCountBanner === 1 ? "" : "s"} from this device to your
            account and Leaderboard score!
          </p>
          <button
            type="button"
            onClick={() => setSyncedCountBanner(0)}
            className="px-4 py-1.5 rounded-xl bg-green-700 hover:bg-green-800 text-white text-sm font-bold transition cursor-pointer"
          >
            Got it
          </button>
        </div>
      )}

      {/* Welcome & Rank Banner */}
      <section className="rounded-3xl bg-linear-to-r from-blue-600 to-indigo-700 text-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div>
            <p className="text-blue-100 text-base font-semibold uppercase tracking-wide">
              Learner Dashboard
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold mt-1">
              Hello, {profile?.name}! 🌟
            </h1>
            <p className="text-blue-100 text-lg mt-1">{profile?.email}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/quiz"
              className="px-6 py-3.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-black font-bold text-lg shadow-md transition"
            >
              🎯 Play New Quiz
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
                className="px-5 py-3.5 rounded-2xl bg-white/20 hover:bg-white/30 text-white font-bold text-lg backdrop-blur-sm transition cursor-pointer"
              >
                📣 Share My Rank
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="bg-white/15 rounded-2xl p-4">
            <p className="text-sm text-blue-100 font-medium">Leaderboard Rank</p>
            <p className="text-2xl sm:text-3xl font-extrabold mt-1">
              {stats.rank ? rankBadge(stats.rank) : "Unranked"}
            </p>
            <p className="text-xs text-blue-100 mt-0.5">
              {stats.rank
                ? `Out of ${stats.totalRankedPlayers} active player(s)`
                : "Finish 1 quiz to rank!"}
            </p>
          </div>
          <div className="bg-white/15 rounded-2xl p-4">
            <p className="text-sm text-blue-100 font-medium">Quizzes Played</p>
            <p className="text-2xl sm:text-3xl font-extrabold mt-1">
              {stats.quizzesPlayed || 0}
            </p>
            <p className="text-xs text-blue-100 mt-0.5">
              Best round: {stats.bestScore || 0} pts
            </p>
          </div>
          <div className="bg-white/15 rounded-2xl p-4">
            <p className="text-sm text-blue-100 font-medium">Total Score</p>
            <p className="text-2xl sm:text-3xl font-extrabold mt-1">
              {stats.totalScore || 0}
            </p>
            <p className="text-xs text-blue-100 mt-0.5">
              Out of {stats.totalQuestions || 0} questions
            </p>
          </div>
          <div className="bg-white/15 rounded-2xl p-4">
            <p className="text-sm text-blue-100 font-medium">Average Accuracy</p>
            <p className="text-2xl sm:text-3xl font-extrabold mt-1">
              {stats.avgPercentage || 0}%
            </p>
            <p className="text-xs text-blue-100 mt-0.5">All-time average</p>
          </div>
        </div>
      </section>

      {/* Dashboard Section Tabs */}
      <div className="flex flex-wrap gap-3 bg-white p-2 rounded-2xl shadow border border-gray-200">
        {[
          { id: "history", label: "📜 My Quiz History" },
          { id: "leaderboard", label: "🏆 Leaderboard" },
          { id: "profile", label: "⚙️ Profile & Password" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 min-w-40 py-3 px-4 rounded-xl text-lg font-bold transition cursor-pointer ${
              activeTab === tab.id
                ? "bg-blue-600 text-white shadow"
                : "text-gray-700 hover:bg-gray-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: QUIZ PARTICIPATION HISTORY */}
      {activeTab === "history" && (
        <section className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
          <h2
            id="user-history-heading"
            className="text-2xl font-bold text-gray-900 mb-4"
          >
            Quiz Participation History
          </h2>

          {history.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-2xl font-semibold text-gray-700 mb-4">
                You haven&apos;t played a quiz while signed in yet!
              </p>
              <Link
                to="/quiz"
                className="inline-block bg-yellow-400 hover:bg-yellow-300 text-black font-bold text-xl px-8 py-4 rounded-2xl shadow transition"
              >
                Start Your First Quiz 🎯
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
                  <tr className="border-b-2 border-gray-200 text-gray-700 text-base">
                    <th scope="col" className="py-3 px-4 font-bold">
                      Topic
                    </th>
                    <th scope="col" className="py-3 px-4 font-bold">
                      Score
                    </th>
                    <th scope="col" className="py-3 px-4 font-bold">
                      Accuracy
                    </th>
                    <th scope="col" className="py-3 px-4 font-bold">
                      Time
                    </th>
                    <th scope="col" className="py-3 px-4 font-bold">
                      Date Played
                    </th>
                    <th scope="col" className="py-3 px-4 font-bold text-right">
                      Share
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-gray-100 hover:bg-blue-50/40"
                    >
                      <td className="py-3.5 px-4 font-semibold text-gray-900 text-lg">
                        <span aria-hidden="true" className="mr-2">
                          {item.topicIcon || "📚"}
                        </span>
                        {item.topicName}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-gray-900 text-lg">
                        {item.score} / {item.totalQuestions}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-sm font-bold ${
                            item.percentage >= 80
                              ? "bg-green-100 text-green-800"
                              : item.percentage >= 50
                                ? "bg-yellow-100 text-yellow-900"
                                : "bg-red-100 text-red-800"
                          }`}
                        >
                          {item.percentage}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-gray-700 font-medium">
                        {formatDurationSec(item.durationSec)}
                      </td>
                      <td className="py-3.5 px-4 text-gray-600">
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
                          className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition cursor-pointer"
                        >
                          📣 Share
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
        <section className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2
              id="user-leaderboard-heading"
              className="text-2xl font-bold text-gray-900"
            >
              Kids Genius Leaderboard 🏆
            </h2>
            {stats.rank && (
              <span className="bg-yellow-100 border border-yellow-400 text-gray-900 font-bold px-4 py-1.5 rounded-full">
                Your Current Rank: {rankBadge(stats.rank)}
              </span>
            )}
          </div>

          {leaderboard.length === 0 ? (
            <p className="text-lg text-gray-600 py-8 text-center">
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
                  <tr className="border-b-2 border-gray-200 text-gray-700">
                    <th scope="col" className="py-3 px-4 font-bold">
                      Rank
                    </th>
                    <th scope="col" className="py-3 px-4 font-bold">
                      Player
                    </th>
                    <th scope="col" className="py-3 px-4 font-bold">
                      Total Points
                    </th>
                    <th scope="col" className="py-3 px-4 font-bold">
                      Quizzes
                    </th>
                    <th scope="col" className="py-3 px-4 font-bold">
                      Avg Accuracy
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((row) => (
                    <tr
                      key={row.rank}
                      className={`border-b border-gray-100 ${
                        row.isCurrentUser
                          ? "bg-yellow-50 font-bold"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <td className="py-3.5 px-4 text-lg font-extrabold text-gray-900">
                        {rankBadge(row.rank)}
                      </td>
                      <td className="py-3.5 px-4 text-lg text-gray-900">
                        {row.name}{" "}
                        {row.isCurrentUser && (
                          <span className="ml-2 text-xs bg-blue-600 text-white px-2.5 py-0.5 rounded-full font-bold">
                            You
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-lg font-bold text-blue-700">
                        {row.totalScore} pts
                      </td>
                      <td className="py-3.5 px-4 text-gray-700">
                        {row.quizzesPlayed}
                      </td>
                      <td className="py-3.5 px-4 text-gray-800 font-semibold">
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
          <section className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
            <h2
              id="profile-form-heading"
              className="text-2xl font-bold text-gray-900 mb-4"
            >
              Profile Details
            </h2>

            {profileStatus.text && (
              <div
                role="status"
                className={`mb-4 rounded-xl px-4 py-3 font-semibold border ${
                  profileStatus.type === "success"
                    ? "bg-green-50 border-green-300 text-green-800"
                    : "bg-red-50 border-red-300 text-red-700"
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
                  className="flex items-center gap-1.5 text-lg font-semibold text-gray-800 mb-1"
                >
                  Email Address (Primary Key)
                  <LockClosedIcon className="h-5 w-5 text-gray-500" aria-hidden="true" />
                </label>
                <span
                  id="profile-email-note"
                  className="block text-sm text-gray-600 mb-1.5"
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
                  className="form-control w-full rounded-xl border-2 border-gray-300 bg-gray-100 px-4 py-3 text-lg text-gray-600 cursor-not-allowed"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-lg font-semibold text-gray-800 mb-1"
                >
                  Full Name <span aria-hidden="true">*</span>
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
                  className="form-control w-full rounded-xl border-2 border-gray-400 px-4 py-3 text-lg text-gray-900 focus:border-blue-600 focus:outline-none"
                />
                <div className="field-error-msg">
                  <span role="img" aria-label="Error">
                    ❌
                  </span>{" "}
                  Name must be between 2 and 80 characters.
                </div>
              </div>

              <button
                type="submit"
                disabled={profileSaving}
                className="px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-lg font-bold shadow transition cursor-pointer"
              >
                {profileSaving ? "Saving..." : "Save Profile Name"}
              </button>
            </form>
          </section>

          {/* Change Password */}
          <section className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
            <h2
              id="password-form-heading"
              className="text-2xl font-bold text-gray-900 mb-4"
            >
              Change Password
            </h2>

            {pwStatus.text && (
              <div
                role="status"
                className={`mb-4 rounded-xl px-4 py-3 font-semibold border ${
                  pwStatus.type === "success"
                    ? "bg-green-50 border-green-300 text-green-800"
                    : "bg-red-50 border-red-300 text-red-700"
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
                  className="block text-lg font-semibold text-gray-800 mb-1"
                >
                  Current Password <span aria-hidden="true">*</span>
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
                    className="form-control w-full rounded-xl border-2 border-gray-400 px-4 py-3 pr-12 text-lg text-gray-900 focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-pressed={showPasswords}
                    aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
                    onClick={() => setShowPasswords((p) => !p)}
                    className="absolute right-2 p-2 rounded-lg text-gray-600 hover:bg-gray-100 cursor-pointer"
                  >
                    {showPasswords ? (
                      <EyeSlashIcon className="h-6 w-6" aria-hidden="true" />
                    ) : (
                      <EyeIcon className="h-6 w-6" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <div className="field-error-msg">
                  <span role="img" aria-label="Error">
                    ❌
                  </span>{" "}
                  Enter your current password.
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-password"
                  className="block text-lg font-semibold text-gray-800 mb-0.5"
                >
                  New Password <span aria-hidden="true">*</span>
                </label>
                <span
                  id="new-pw-hint"
                  className="block text-sm text-gray-600 mb-1.5"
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
                  className="form-control w-full rounded-xl border-2 border-gray-400 px-4 py-3 text-lg text-gray-900 focus:border-blue-600 focus:outline-none"
                />
                <div className="field-error-msg">
                  <span role="img" aria-label="Error">
                    ❌
                  </span>{" "}
                  New password must be at least 6 characters.
                </div>
              </div>

              <button
                type="submit"
                disabled={pwSaving}
                className="px-6 py-3.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 text-black text-lg font-bold shadow transition cursor-pointer"
              >
                {pwSaving ? "Updating..." : "Update Password"}
              </button>
            </form>
          </section>
        </div>
      )}

      <ShareResultModal
        open={Boolean(sharePayload)}
        onClose={() => setSharePayload(null)}
        shareData={sharePayload}
      />
    </div>
  );
};

export default UserDashboard;
