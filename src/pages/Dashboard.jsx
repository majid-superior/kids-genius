import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    total_attempts: 0,
    best_score: 0,
    avg_percent: 0,
  });
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAttempt, setSelectedAttempt] = useState(null);
  const reviewDialogRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetch("/api/quiz/history", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        if (!active) return;
        if (data.stats) setStats(data.stats);
        if (Array.isArray(data.attempts)) setAttempts(data.attempts);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openAttemptReview = (attempt) => {
    setSelectedAttempt(attempt);
    reviewDialogRef.current?.showModal();
  };

  const handleReviewDialogClose = () => {
    if (reviewDialogRef.current) {
      reviewDialogRef.current.returnValue = "";
    }
    setSelectedAttempt(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-2xl p-6 shadow-md mb-8">
        <div>
          <h1 className="text-3xl font-bold">Welcome back, {user?.name}!</h1>
          <p className="text-blue-100 mt-1">
            Keep practicing quizzes to beat your high score.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {user?.role === "admin" && (
            <Link
              to="/admin"
              className="px-5 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-semibold transition"
            >
              Admin Dashboard
            </Link>
          )}
          <Link
            to="/quiz"
            className="px-6 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-bold shadow transition"
          >
            Start New Quiz
          </Link>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm text-center">
          <p className="text-sm font-semibold text-gray-500 uppercase">Quizzes Played</p>
          <p className="text-4xl font-bold text-blue-600 mt-2">{stats.total_attempts}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm text-center">
          <p className="text-sm font-semibold text-gray-500 uppercase">Best Score</p>
          <p className="text-4xl font-bold text-green-600 mt-2">{stats.best_score}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm text-center">
          <p className="text-sm font-semibold text-gray-500 uppercase">Average Accuracy</p>
          <p className="text-4xl font-bold text-indigo-600 mt-2">{stats.avg_percent}%</p>
        </div>
      </div>

      {/* Recent Attempts Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 id="quiz-history-heading" className="text-2xl font-bold text-gray-900 mb-4">
          Recent Quiz History
        </h2>

        {loading ? (
          <p className="text-gray-600 py-6 text-center">Loading your quiz history...</p>
        ) : attempts.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-lg text-gray-600 mb-4">
              You haven&apos;t completed any saved quizzes yet!
            </p>
            <Link
              to="/quiz"
              className="inline-block px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition"
            >
              Play Your First Quiz
            </Link>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="quiz-history-heading"
            className="kg-table-wrapper border border-slate-200 rounded-xl"
          >
            <table>
              <caption className="sr-only">Your recent completed quizzes</caption>
              <thead>
                <tr className="bg-slate-100 text-slate-800 text-left">
                  <th className="py-3 px-4 border-b font-semibold">Date</th>
                  <th className="py-3 px-4 border-b font-semibold">Category</th>
                  <th className="py-3 px-4 border-b font-semibold">Score</th>
                  <th className="py-3 px-4 border-b font-semibold">Accuracy</th>
                  <th className="py-3 px-4 border-b font-semibold">Review</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((attempt) => {
                  const pct = Math.round(
                    (attempt.score / Math.max(attempt.total_questions, 1)) * 100
                  );
                  const missedCount = Array.isArray(attempt.wrong_answers)
                    ? attempt.wrong_answers.length
                    : 0;
                  return (
                    <tr key={attempt.id} className="border-b border-slate-200">
                      <th scope="row" className="py-3 px-4 text-left font-medium text-gray-900">
                        {new Date(attempt.completed_at).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </th>
                      <td data-label="Category" className="py-3 px-4 text-gray-700">
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-sm font-semibold">
                          {attempt.category}
                        </span>
                      </td>
                      <td data-label="Score" className="py-3 px-4 font-bold text-gray-900">
                        {attempt.score} / {attempt.total_questions}
                      </td>
                      <td data-label="Accuracy" className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-sm font-semibold ${
                            pct >= 80
                              ? "bg-green-100 text-green-800"
                              : pct >= 50
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-red-100 text-red-800"
                          }`}
                        >
                          {pct}%
                        </span>
                      </td>
                      <td data-label="Review" className="py-3 px-4">
                        {missedCount > 0 ? (
                          <button
                            type="button"
                            onClick={() => openAttemptReview(attempt)}
                            className="text-sm font-semibold text-blue-600 hover:underline cursor-pointer"
                          >
                            View {missedCount} missed
                          </button>
                        ) : (
                          <span className="text-sm font-semibold text-green-700">Perfect!</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Native Modal Dialog for Missed Questions Review */}
      <dialog
        ref={reviewDialogRef}
        aria-labelledby="review-dialog-title"
        onClose={handleReviewDialogClose}
        className="w-full max-w-2xl rounded-2xl p-0 shadow-2xl border border-slate-200"
      >
        <div className="p-6">
          <div className="flex items-center justify-between border-b pb-3 mb-4">
            <h1 id="review-dialog-title" className="text-xl font-bold text-gray-900">
              Missed Questions Review
            </h1>
            <form method="dialog">
              <button
                value="close"
                autoFocus
                className="px-3 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold cursor-pointer"
              >
                Close
              </button>
            </form>
          </div>

          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
            {Array.isArray(selectedAttempt?.wrong_answers) &&
              selectedAttempt.wrong_answers.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-red-200 bg-red-50/40 space-y-1.5"
                >
                  <p className="font-semibold text-gray-900">{item.question}</p>
                  <p className="text-sm text-red-700">
                    <strong>Your Answer:</strong> {item.yourAnswer}
                  </p>
                  <p className="text-sm text-green-700">
                    <strong>Correct Answer:</strong> {item.correctAnswer}
                  </p>
                  <p className="text-sm text-gray-700 pt-1 border-t border-red-100">
                    {item.explanation}
                  </p>
                </div>
              ))}
          </div>
        </div>
      </dialog>
    </div>
  );
};

export default Dashboard;
