import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ArrowPathIcon,
  PlayIcon,
  ShareIcon,
  TrophyIcon,
  UserIcon,
} from "@heroicons/react/24/solid";
import { fetchPublicLeaderboard } from "../services/api";
import ShareResultModal from "../components/Share/ShareResultModal";
import { useAuth } from "../context/authContextStore";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "K";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getRankBadgeStyle(rank) {
  if (rank === 1) return "bg-amber-100 text-amber-950 border-amber-400";
  if (rank === 2) return "bg-slate-200 text-slate-900 border-slate-400";
  if (rank === 3) return "bg-orange-100 text-orange-950 border-orange-300";
  return "bg-indigo-50 text-indigo-900 border-indigo-200";
}

function getRankEmoji(rank) {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return null;
}

const Leaderboard = () => {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState([]);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sharePayload, setSharePayload] = useState(null);

  const loadLeaderboard = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchPublicLeaderboard({ signal });
      setLeaderboard(data.leaderboard || []);
      setTotalPlayers(data.totalPlayers || 0);
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Could not load the leaderboard right now.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadLeaderboard(controller.signal);
    return () => controller.abort();
  }, [loadLeaderboard]);

  const handleShareRow = (row) => {
    setSharePayload({
      headline: `${row.name}'s Kids Genius Score`,
      text: `🏆 ${row.name} is ranked #${row.rank} on Kids Genius with ${row.totalScore} points across ${row.quizzesPlayed} quizzes (${row.avgPercentage}% accuracy)! Can you beat their score?`,
    });
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="kg-clay-card flex flex-col items-center p-10 max-w-md w-full text-center">
          <progress
            aria-label="Loading leaderboard"
            className="loading-spinner mb-5"
          />
          <p className="font-display text-2xl font-extrabold text-slate-900">
            Loading leaderboard...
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
            <TrophyIcon className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-rose-700 mb-2">
            Oops! Couldn&apos;t load the leaderboard.
          </h1>
          <p className="text-base text-slate-600 mb-6">{error}</p>
          <button
            type="button"
            onClick={() => loadLeaderboard()}
            className="kg-btn-cta min-h-13 px-8 py-3 text-lg"
          >
            <ArrowPathIcon className="h-5 w-5" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <section className="rounded-[2rem] bg-indigo-600 text-white p-6 sm:p-8 shadow-xl border-2 border-indigo-500">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div className="flex items-center gap-3">
              <TrophyIcon className="h-8 w-8 text-yellow-300" aria-hidden="true" />
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-black">
                  Kids Genius Leaderboard
                </h1>
                <p className="text-indigo-100 text-sm sm:text-base">
                  Top learners ranked by total points &amp; accuracy
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-xs border-2 border-white/20 px-5 py-2 rounded-full text-sm sm:text-base font-extrabold">
              <UserIcon className="h-5 w-5" aria-hidden="true" />
              <span>{totalPlayers} active player{totalPlayers !== 1 ? "s" : ""}</span>
            </div>
          </div>
          <p className="text-indigo-100/90 text-sm sm:text-base mt-4 sm:mt-0 text-center sm:text-left">
            Play quizzes and sign in to save your scores and climb the ranks.
            Share any player&rsquo;s score to challenge your friends!
          </p>
        </section>

        {leaderboard.length === 0 ? (
          <section className="kg-clay-card p-6 sm:p-7">
            <h2 className="font-display text-2xl font-black text-slate-900 mb-4">
              No scores yet
            </h2>
            <p className="text-slate-600 mb-6">
              Be the first to play a quiz and claim the #1 spot!
            </p>
            <Link to="/quiz" className="kg-btn-cta min-h-13 px-8 py-3.5 text-lg">
              <PlayIcon className="h-5 w-5" aria-hidden="true" />
              <span>Start Your First Quiz</span>
            </Link>
          </section>
        ) : (
          <section className="kg-clay-card p-6 sm:p-7">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <caption className="sr-only">Kids Genius Leaderboard rankings</caption>
                <thead>
                  <tr className="border-b-2 border-indigo-100 text-slate-600 text-xs uppercase tracking-wider">
                    <th scope="col" className="py-3.5 px-4 font-extrabold">
                      Rank
                    </th>
                    <th scope="col" className="py-3.5 px-4 font-extrabold">
                      Player
                    </th>
                    <th scope="col" className="py-3.5 px-4 font-extrabold">
                      Total Points
                    </th>
                    <th scope="col" className="py-3.5 px-4 font-extrabold">
                      Quizzes
                    </th>
                    <th scope="col" className="py-3.5 px-4 font-extrabold">
                      Avg Accuracy
                    </th>
                    <th
                      scope="col"
                      className="py-3.5 px-4 font-extrabold text-right"
                    >
                      Share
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
                          {getRankEmoji(row.rank)} #{row.rank}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-display text-base font-extrabold text-slate-900">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 font-bold shadow-sm border border-indigo-200"
                          >
                            {getInitials(row.name)}
                          </span>
                          {row.name}
                        </span>
                        {row.isCurrentUser && (
                          <span className="ml-2.5 text-xs bg-indigo-600 text-white px-2.5 py-0.5 rounded-full font-bold">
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
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleShareRow(row)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer"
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
            <p className="text-xs text-slate-500 mt-3 text-center">
              Showing top {Math.min(leaderboard.length, 50)} of{" "}
              <strong>{totalPlayers}</strong> ranked player{totalPlayers !== 1 ? "s" : ""}.
            </p>
          </section>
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

export default Leaderboard;