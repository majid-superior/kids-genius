import { useState, useEffect, useCallback } from "react";
import { fetchAdminAnalytics } from "../../services/api";

const AdminOverview = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAdminAnalytics({ signal });
      setData(res);
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Failed to load admin analytics.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadAnalytics(controller.signal);
    return () => controller.abort();
  }, [loadAnalytics]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow p-12 flex flex-col items-center text-center">
        <progress
          aria-label="Loading analytics"
          className="loading-spinner mb-4"
        />
        <p className="text-xl font-bold text-gray-800">
          Loading analytics &amp; leaderboard...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white border-2 border-red-300 rounded-2xl p-8 text-center">
        <p className="text-2xl font-bold text-red-600 mb-2">
          Could not load analytics
        </p>
        <p className="text-gray-700 mb-5">{error}</p>
        <button
          type="button"
          onClick={() => loadAnalytics()}
          className="px-6 py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-bold cursor-pointer"
        >
          Try Again
        </button>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const leaderboard = data?.leaderboard || [];
  const topicPerformance = data?.topicPerformance || [];
  const dailyActivity = data?.dailyActivity || [];
  const scoreDistribution = data?.scoreDistribution || [];
  const recentAttempts = data?.recentAttempts || [];

  const maxDailyAttempts = Math.max(
    1,
    ...dailyActivity.map((d) => d.attempts || 0)
  );
  const maxTopicAttempts = Math.max(
    1,
    ...topicPerformance.map((t) => t.attemptsCount || 0)
  );

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white rounded-2xl shadow border border-gray-200 p-4">
          <p className="text-sm font-semibold text-gray-500">Registered Users</p>
          <p className="text-3xl font-extrabold text-gray-900 mt-1">
            {kpis.totalUsers ?? 0}
          </p>
          <p className="text-xs text-gray-600 mt-1">
            {kpis.activeUsers ?? 0} active · {kpis.inactiveUsers ?? 0} inactive
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow border border-gray-200 p-4">
          <p className="text-sm font-semibold text-gray-500">Quiz Attempts</p>
          <p className="text-3xl font-extrabold text-blue-700 mt-1">
            {kpis.totalAttempts ?? 0}
          </p>
          <p className="text-xs text-gray-600 mt-1">Total rounds completed</p>
        </div>

        <div className="bg-white rounded-2xl shadow border border-gray-200 p-4">
          <p className="text-sm font-semibold text-gray-500">Avg Score %</p>
          <p className="text-3xl font-extrabold text-green-700 mt-1">
            {kpis.overallAvgPercentage ?? 0}%
          </p>
          <p className="text-xs text-gray-600 mt-1">Platform-wide accuracy</p>
        </div>

        <div className="bg-white rounded-2xl shadow border border-gray-200 p-4">
          <p className="text-sm font-semibold text-gray-500">Points Earned</p>
          <p className="text-3xl font-extrabold text-indigo-700 mt-1">
            {kpis.totalPointsEarned ?? 0}
          </p>
          <p className="text-xs text-gray-600 mt-1">Correct answers total</p>
        </div>

        <div className="bg-white rounded-2xl shadow border border-gray-200 p-4">
          <p className="text-sm font-semibold text-gray-500">Quiz Topics</p>
          <p className="text-3xl font-extrabold text-gray-900 mt-1">
            {kpis.activeCategories ?? 0}/{kpis.totalCategories ?? 0}
          </p>
          <p className="text-xs text-gray-600 mt-1">Active / Total topics</p>
        </div>

        <div className="bg-white rounded-2xl shadow border border-gray-200 p-4">
          <p className="text-sm font-semibold text-gray-500">Question Bank</p>
          <p className="text-3xl font-extrabold text-gray-900 mt-1">
            {kpis.activeQuestions ?? 0}/{kpis.totalQuestions ?? 0}
          </p>
          <p className="text-xs text-gray-600 mt-1">Active / Total questions</p>
        </div>
      </div>

      {/* Analytics Row: 7-Day Activity & Score Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl shadow border border-gray-200 p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            📅 7-Day Quiz Activity
          </h2>
          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
            {dailyActivity.map((day) => {
              const barPct = Math.max(
                6,
                Math.round((day.attempts / maxDailyAttempts) * 100)
              );
              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center justify-end h-full"
                >
                  <span className="text-xs font-bold text-gray-700 mb-1">
                    {day.attempts}
                  </span>
                  <div className="w-full bg-blue-50 rounded-t-lg h-28 flex items-end overflow-hidden">
                    <div
                      className="w-full bg-blue-600 rounded-t-lg transition-all"
                      style={{ height: `${day.attempts > 0 ? barPct : 4}%` }}
                      title={`${day.label}: ${day.attempts} quiz(zes), ${day.avgPercentage}% avg`}
                    />
                  </div>
                  <span className="text-xs text-gray-600 mt-1.5 text-center leading-tight">
                    {day.label.split(",")[0]}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-white rounded-2xl shadow border border-gray-200 p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            🎯 Score Distribution Breakdown
          </h2>
          <div className="space-y-4">
            {scoreDistribution.map((bucket) => (
              <div key={bucket.tier}>
                <div className="flex justify-between text-sm font-semibold text-gray-800 mb-1">
                  <span>{bucket.tier}</span>
                  <span>
                    {bucket.count} round(s) ({bucket.share}%)
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-indigo-600 h-full rounded-full"
                    style={{ width: `${Math.max(bucket.count > 0 ? 4 : 0, bucket.share)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Topic Popularity & Accuracy */}
      <section className="bg-white rounded-2xl shadow border border-gray-200 p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          📚 Quiz Topic Popularity &amp; Accuracy
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {topicPerformance.map((topic) => {
            const widthPct = Math.round(
              ((topic.attemptsCount || 0) / maxTopicAttempts) * 100
            );
            return (
              <div
                key={topic.id}
                className="rounded-xl border border-gray-200 p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-gray-900 text-lg">
                    <span aria-hidden="true" className="mr-1.5">
                      {topic.icon}
                    </span>
                    {topic.name}
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      topic.isActive
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {topic.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <div className="flex flex-wrap justify-between text-sm text-gray-600">
                  <span>
                    Questions: <strong>{topic.activeQuestions}</strong>/
                    {topic.totalQuestions} active
                  </span>
                  <span>
                    Plays: <strong>{topic.attemptsCount}</strong> · Avg:{" "}
                    <strong>{topic.avgPercentage}%</strong>
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-blue-500 h-full rounded-full"
                    style={{ width: `${topic.attemptsCount > 0 ? Math.max(6, widthPct) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* User Scores Leaderboard & Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className="xl:col-span-2 bg-white rounded-2xl shadow border border-gray-200 p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            🏆 User Scores Leaderboard
          </h2>
          {leaderboard.length === 0 ? (
            <p className="text-gray-600 py-8 text-center">
              No quiz attempts recorded by registered users yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b-2 border-gray-200 text-sm text-gray-700">
                    <th scope="col" className="py-2.5 px-3 font-bold">
                      Rank
                    </th>
                    <th scope="col" className="py-2.5 px-3 font-bold">
                      User
                    </th>
                    <th scope="col" className="py-2.5 px-3 font-bold">
                      Points
                    </th>
                    <th scope="col" className="py-2.5 px-3 font-bold">
                      Quizzes
                    </th>
                    <th scope="col" className="py-2.5 px-3 font-bold">
                      Avg %
                    </th>
                    <th scope="col" className="py-2.5 px-3 font-bold">
                      Best
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((row) => (
                    <tr
                      key={row.email}
                      className="border-b border-gray-100 hover:bg-gray-50"
                    >
                      <td className="py-3 px-3 font-extrabold text-gray-900">
                        #{row.rank}
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-bold text-gray-900">{row.name}</p>
                        <p className="text-xs text-gray-500">{row.email}</p>
                      </td>
                      <td className="py-3 px-3 font-bold text-blue-700">
                        {row.totalScore}
                      </td>
                      <td className="py-3 px-3 text-gray-700">
                        {row.quizzesPlayed}
                      </td>
                      <td className="py-3 px-3 font-semibold text-gray-800">
                        {row.avgPercentage}%
                      </td>
                      <td className="py-3 px-3 text-gray-700">
                        {row.bestScore}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl shadow border border-gray-200 p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            ⚡ Recent Quiz Activity
          </h2>
          {recentAttempts.length === 0 ? (
            <p className="text-gray-600 py-8 text-center">
              No recent quiz attempts yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {recentAttempts.map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl border border-gray-100 bg-gray-50 p-3 text-sm"
                >
                  <div className="flex justify-between font-bold text-gray-900">
                    <span>{item.userName}</span>
                    <span className="text-blue-700">
                      {item.score}/{item.totalQuestions} ({item.percentage}%)
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-600 mt-1">
                    <span>
                      {item.topicIcon} {item.topicName}
                    </span>
                    <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default AdminOverview;
