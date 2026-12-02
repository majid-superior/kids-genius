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
      <div className="flex-1 flex items-center justify-center px-3 py-10">
        <div className="kg-clay-card flex flex-col items-center p-6 sm:p-10 max-w-md w-full text-center">
          <progress
            aria-label="Loading leaderboard"
            className="loading-spinner mb-4"
          />
          <p className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
            Loading leaderboard...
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
            <TrophyIcon className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl sm:text-3xl font-black text-rose-700 mb-1.5">
            Oops! Couldn&apos;t load the leaderboard.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mb-5">{error}</p>
          <button
            type="button"
            onClick={() => loadLeaderboard()}
            className="kg-btn-cta min-h-11 px-6 py-2.5 text-base"
          >
            <ArrowPathIcon className="h-5 w-5" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-2.5 sm:px-5 lg:px-8 py-3 sm:py-6">
      <div className="max-w-6xl mx-auto space-y-3.5 sm:space-y-5">
        <section className="rounded-2xl sm:rounded-[2rem] bg-indigo-600 text-white p-4 sm:p-7 shadow-xl border-2 border-indigo-500">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-5">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <TrophyIcon className="h-7 w-7 sm:h-8 sm:w-8 text-yellow-300 shrink-0" aria-hidden="true" />
              <div>
                <h1 className="font-display text-xl sm:text-3xl lg:text-4xl font-black">
                  Kids Genius Leaderboard
                </h1>
                <p className="text-indigo-100 text-xs sm:text-base">
                  Top learners ranked by total points &amp; accuracy
                </p>
              </div>
            </div>
            <div className="inline-flex items-center self-start sm:self-auto gap-1.5 bg-white/15 backdrop-blur-xs border-2 border-white/20 px-3.5 py-1.5 sm:px-5 sm:py-2 rounded-full text-xs sm:text-base font-extrabold whitespace-nowrap">
              <UserIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
              <span>{totalPlayers} active player{totalPlayers !== 1 ? "s" : ""}</span>
            </div>
          </div>
          <p className="text-indigo-100/90 text-xs sm:text-sm mt-2.5 sm:mt-3">
            Play quizzes and sign in to save your scores and climb the ranks.
            Share any player&rsquo;s score to challenge your friends!
          </p>
        </section>

        {leaderboard.length === 0 ? (
          <section className="kg-clay-card p-4 sm:p-7">
            <h2 className="font-display text-xl sm:text-2xl font-black text-slate-900 mb-2">
              No scores yet
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mb-4">
              Be the first to play a quiz and claim the #1 spot!
            </p>
            <Link to="/quiz" className="kg-btn-cta min-h-11 px-6 py-2.5 text-sm sm:text-base">
              <PlayIcon className="h-5 w-5" aria-hidden="true" />
              <span>Start Your First Quiz</span>
            </Link>
          </section>
        ) : (
          <section className="kg-clay-card p-2.5 sm:p-6">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <caption className="sr-only">Kids Genius Leaderboard rankings</caption>
                <thead>
                  <tr className="border-b-2 border-indigo-100 text-slate-600 text-[11px] sm:text-xs uppercase tracking-wider">
                    <th scope="col" className="py-2 px-2 sm:py-3 sm:px-4 font-extrabold whitespace-nowrap">
                      Rank
                    </th>
                    <th scope="col" className="py-2 px-2 sm:py-3 sm:px-4 font-extrabold">
                      Player
                    </th>
                    <th scope="col" className="py-2 px-2 sm:py-3 sm:px-4 font-extrabold whitespace-nowrap">
                      Points
                    </th>
                    <th scope="col" className="py-2 px-2 sm:py-3 sm:px-4 font-extrabold whitespace-nowrap">
                      Quizzes
                    </th>
                    <th scope="col" className="py-2 px-2 sm:py-3 sm:px-4 font-extrabold whitespace-nowrap">
                      Accuracy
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
                  {leaderboard.map((row) => (
                    <tr
                      key={row.rank}
                      className={`border-b border-slate-100 transition-colors text-xs sm:text-sm ${
                        row.isCurrentUser
                          ? "bg-amber-50/90 font-bold"
                          : "hover:bg-indigo-50/35"
                      }`}
                    >
                      <td className="py-2 px-2 sm:py-3 sm:px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center justify-center min-w-9 sm:min-w-11 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full border font-display text-xs sm:text-sm font-black ${getRankBadgeStyle(
                            row.rank
                          )}`}
                        >
                          {getRankEmoji(row.rank)} #{row.rank}
                        </span>
                      </td>
                      <td className="py-2 px-2 sm:py-3 sm:px-4 font-display text-xs sm:text-base font-extrabold text-slate-900">
                        <span className="inline-flex items-center gap-1.5 sm:gap-2">
                          <span className="inline-flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 text-[11px] sm:text-sm font-bold shadow-sm border border-indigo-200">
                            {getInitials(row.name)}
                          </span>
                          <span className="truncate max-w-28 sm:max-w-none">{row.name}</span>
                        </span>
                        {row.isCurrentUser && (
                          <span className="ml-1.5 sm:ml-2 text-[10px] sm:text-xs bg-indigo-600 text-white px-2 py-0.5 rounded-full font-bold">
                            You
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-2 sm:py-3 sm:px-4 font-display text-xs sm:text-base font-black text-indigo-700 whitespace-nowrap">
                        {row.totalScore} pts
                      </td>
                      <td className="py-2 px-2 sm:py-3 sm:px-4 text-slate-700 font-semibold whitespace-nowrap">
                        {row.quizzesPlayed}
                      </td>
                      <td className="py-2 px-2 sm:py-3 sm:px-4 text-slate-800 font-bold whitespace-nowrap">
                        {row.avgPercentage}%
                      </td>
                      <td className="py-2 px-2 sm:py-3 sm:px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleShareRow(row)}
                          aria-label={`Share ${row.name}'s score`}
                          className="inline-flex items-center gap-1 px-2 py-1.5 sm:px-3 sm:py-2 rounded-lg sm:rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer"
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
            <p className="text-xs text-slate-500 mt-2.5 text-center">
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
