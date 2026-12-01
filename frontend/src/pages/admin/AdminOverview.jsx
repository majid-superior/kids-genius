import { useState, useEffect, useCallback } from "react";
import { fetchAdminAnalytics } from "../../services/api";
import { formatDurationSec } from "../../utils/formatDuration";

const AdminOverview = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [visitorFilter, setVisitorFilter] = useState("all");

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
  const recentVisitors = data?.recentVisitors || [];
  const visitorAnalyticsAvailable = kpis.todayDAU !== undefined;

  const filteredVisitors = recentVisitors.filter((v) => {
    if (visitorFilter === "registered") return !v.isGuest;
    if (visitorFilter === "guest") return v.isGuest;
    return true;
  });

  const maxDailyMetric = Math.max(
    1,
    ...dailyActivity.map((d) => Math.max(d.dau || 0, d.attempts || 0))
  );
  const maxTopicAttempts = Math.max(
    1,
    ...topicPerformance.map((t) => t.attemptsCount || 0)
  );

  return (
    <div className="space-y-6">
      {/* Outdated Backend Warning */}
      {!visitorAnalyticsAvailable && (
        <div
          role="alert"
          className="rounded-2xl bg-amber-50 border-2 border-amber-400 p-4 text-amber-950"
        >
          <p className="font-bold text-base">
            ⚠️ Visitor &amp; Guest Analytics API is not deployed on the backend
            server yet
          </p>
          <p className="text-sm mt-1">
            The frontend is ready, but the connected API server is still running
            an older build without <code>/api/analytics/visit</code> and the{" "}
            <code>DailyVisitor</code> database migration. Redeploy the backend
            service on Railway so all registered and guest visits are recorded
            and displayed here.
          </p>
        </div>
      )}

      {/* Live Visitor & DAU KPI Cards */}
      <section aria-label="Visitor and active user metrics">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-lg font-bold text-gray-800">
              📈 Visitor &amp; Active User Analytics (UTC)
            </h2>
            <p className="text-xs text-gray-600">
              Monitors all registered users and anonymous guest visitors across
              the site (Admin account &amp; <code>/admin</code> pages excluded).
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadAnalytics()}
            className="px-4 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-bold cursor-pointer"
          >
            🔄 Refresh
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl shadow border-2 border-emerald-200 p-4">
            <p className="text-sm font-semibold text-gray-500">
              Today&apos;s DAU (Unique Visitors)
            </p>
            <p className="text-3xl font-extrabold text-emerald-700 mt-1">
              {kpis.todayDAU ?? 0}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {kpis.todayRegisteredDAU ?? 0} signed-in ·{" "}
              {kpis.todayGuestDAU ?? 0} guest
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow border border-gray-200 p-4">
            <p className="text-sm font-semibold text-gray-500">
              7-Day WAU / 30-Day MAU
            </p>
            <p className="text-3xl font-extrabold text-teal-700 mt-1">
              {kpis.wau ?? 0}{" "}
              <span className="text-lg font-bold text-gray-400">/</span>{" "}
              {kpis.mau ?? 0}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              Weekly &amp; monthly unique visitors
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow border border-gray-200 p-4">
            <p className="text-sm font-semibold text-gray-500">
              Site Visits (Page Views)
            </p>
            <p className="text-3xl font-extrabold text-blue-700 mt-1">
              {kpis.todayPageViews ?? 0}{" "}
              <span className="text-sm font-semibold text-gray-500">today</span>
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {kpis.totalPageViews ?? 0} total views ·{" "}
              {kpis.totalUniqueVisitors ?? 0} all-time visitors
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow border border-gray-200 p-4">
            <p className="text-sm font-semibold text-gray-500">
              Avg Quiz Duration
            </p>
            <p className="text-3xl font-extrabold text-indigo-700 mt-1">
              {formatDurationSec(kpis.avgDurationSec)}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              Average completion time per round
            </p>
          </div>
        </div>
      </section>

      {/* Platform & Quiz Bank KPI Cards */}
      <section aria-label="Platform and question bank metrics">
        <h2 className="text-lg font-bold text-gray-800 mb-3">
          🎓 Accounts, Quiz Attempts &amp; Question Bank
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          <div className="bg-white rounded-2xl shadow border border-gray-200 p-4">
            <p className="text-sm font-semibold text-gray-500">
              Registered Accounts
            </p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">
              {kpis.totalUsers ?? 0}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {kpis.activeUsers ?? 0} enabled · {kpis.inactiveUsers ?? 0}{" "}
              deactivated
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow border border-gray-200 p-4">
            <p className="text-sm font-semibold text-gray-500">Quiz Attempts</p>
            <p className="text-3xl font-extrabold text-blue-700 mt-1">
              {kpis.totalAttempts ?? 0}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {kpis.registeredAttempts ?? 0} user · {kpis.guestAttempts ?? 0}{" "}
              guest
            </p>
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
            <p className="text-xs text-gray-600 mt-1">
              Active / Total questions
            </p>
          </div>
        </div>
      </section>

      {/* All Site Visitors Monitor (Signed-In & Guest) */}
      <section className="bg-white rounded-2xl shadow border border-gray-200 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2
              id="admin-visitors-heading"
              className="text-xl font-bold text-gray-900"
            >
              👀 Recent Site Visitors ({filteredVisitors.length})
            </h2>
            <p className="text-sm text-gray-600">
              All recent learner traffic — both registered accounts and
              unregistered guest visitors.
            </p>
          </div>
          <div
            role="group"
            aria-label="Filter visitors by account type"
            className="inline-flex rounded-xl bg-gray-100 p-1 self-start sm:self-auto"
          >
            {[
              { id: "all", label: `All (${recentVisitors.length})` },
              {
                id: "registered",
                label: `Signed-In (${recentVisitors.filter((v) => !v.isGuest).length})`,
              },
              {
                id: "guest",
                label: `Guests (${recentVisitors.filter((v) => v.isGuest).length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={visitorFilter === tab.id}
                onClick={() => setVisitorFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  visitorFilter === tab.id
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredVisitors.length === 0 ? (
          <p className="text-gray-600 py-8 text-center text-sm">
            {visitorAnalyticsAvailable
              ? "No matching site visits recorded yet. Open the app in a Guest/Incognito browser or sign in as a User to see live traffic appear here."
              : "Waiting for backend deployment to start collecting site visitor data."}
          </p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="admin-visitors-heading"
            className="overflow-x-auto"
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-200 text-sm text-gray-700">
                  <th scope="col" className="py-2.5 px-3 font-bold">
                    Visitor
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-bold">
                    Type
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-bold">
                    Date (UTC)
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-bold">
                    Page Views
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-bold">
                    Quizzes
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-bold">
                    Last Page
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-bold">
                    Last Seen
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredVisitors.map((v) => (
                  <tr
                    key={v.id}
                    className="border-b border-gray-100 hover:bg-gray-50 text-sm"
                  >
                    <td className="py-3 px-3">
                      <p className="font-bold text-gray-900">{v.userName}</p>
                      <p className="text-xs text-gray-500">
                        {v.isGuest
                          ? `Anonymous browser · ID #${v.visitorTag}`
                          : v.userEmail}
                      </p>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full ${
                          v.isGuest
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-100 text-emerald-900"
                        }`}
                      >
                        {v.isGuest ? "Guest" : "Signed-In"}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-gray-700">
                      {v.visitDate}
                    </td>
                    <td className="py-3 px-3 font-bold text-blue-700">
                      {v.pageViews}
                    </td>
                    <td className="py-3 px-3 font-semibold text-gray-800">
                      {v.quizzesDone}
                    </td>
                    <td className="py-3 px-3">
                      <code className="text-xs bg-gray-100 text-gray-800 px-2 py-0.5 rounded">
                        {v.lastPath || "/"}
                      </code>
                    </td>
                    <td className="py-3 px-3 text-xs text-gray-600">
                      {new Date(v.lastSeenAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Analytics Row: 7-Day DAU + Quiz Activity & Score Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl shadow border border-gray-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              📅 7-Day DAU &amp; Quiz Activity
            </h2>
            <div
              className="flex items-center gap-4 text-xs font-bold text-gray-700"
              aria-hidden="true"
            >
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-3 rounded-sm bg-emerald-500" />
                DAU (Visitors)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-3 rounded-sm bg-blue-600" />
                Quiz Rounds
              </span>
            </div>
          </div>

          <ul className="grid grid-cols-7 gap-2 items-end h-48 pt-4">
            {dailyActivity.map((day) => {
              const dauVal = day.dau || 0;
              const attVal = day.attempts || 0;
              const dauPct = Math.max(
                6,
                Math.round((dauVal / maxDailyMetric) * 100)
              );
              const attPct = Math.max(
                6,
                Math.round((attVal / maxDailyMetric) * 100)
              );
              return (
                <li
                  key={day.date}
                  className="flex flex-col items-center justify-end h-full"
                >
                  <span className="visually-hidden">
                    {day.label}: {dauVal} unique visitors ({day.registeredDau || 0}{" "}
                    signed-in, {day.guestDau || 0} guest), {day.pageViews || 0}{" "}
                    page views, {attVal} quiz rounds ({day.avgPercentage || 0}%
                    average accuracy).
                  </span>
                  <div
                    aria-hidden="true"
                    className="text-[11px] font-bold text-gray-700 mb-1 leading-tight text-center"
                  >
                    <span className="text-emerald-700">{dauVal}</span>
                    <span className="text-gray-400 mx-0.5">/</span>
                    <span className="text-blue-700">{attVal}</span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="w-full bg-gray-50 rounded-t-lg h-28 px-1 flex items-end gap-1 overflow-hidden"
                  >
                    <div
                      className="flex-1 bg-emerald-500 rounded-t transition-all"
                      style={{ height: `${dauVal > 0 ? dauPct : 4}%` }}
                    />
                    <div
                      className="flex-1 bg-blue-600 rounded-t transition-all"
                      style={{ height: `${attVal > 0 ? attPct : 4}%` }}
                    />
                  </div>
                  <span
                    aria-hidden="true"
                    className="text-xs text-gray-600 mt-1.5 text-center leading-tight"
                  >
                    {day.label.split(",")[0]}
                  </span>
                </li>
              );
            })}
          </ul>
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
                    style={{
                      width: `${Math.max(bucket.count > 0 ? 4 : 0, bucket.share)}%`,
                    }}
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
                    style={{
                      width: `${topic.attemptsCount > 0 ? Math.max(6, widthPct) : 0}%`,
                    }}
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
          <h2
            id="admin-leaderboard-heading"
            className="text-xl font-bold text-gray-900 mb-4"
          >
            🏆 User Scores Leaderboard
          </h2>
          {leaderboard.length === 0 ? (
            <p className="text-gray-600 py-8 text-center">
              No quiz attempts recorded by registered users yet.
            </p>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="admin-leaderboard-heading"
              className="overflow-x-auto"
            >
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
                  <div className="flex items-center justify-between gap-2 font-bold text-gray-900">
                    <span className="inline-flex items-center gap-1.5">
                      <span>{item.userName}</span>
                      {item.isGuest && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                          Guest
                        </span>
                      )}
                    </span>
                    <span className="text-blue-700">
                      {item.score}/{item.totalQuestions} ({item.percentage}%)
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-600 mt-1">
                    <span>
                      {item.topicIcon} {item.topicName}
                      {item.durationSec ? (
                        <> · ⏱ {formatDurationSec(item.durationSec)}</>
                      ) : null}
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
