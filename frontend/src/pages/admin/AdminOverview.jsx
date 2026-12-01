import { useState, useEffect, useCallback } from "react";
import {
  AcademicCapIcon,
  ArrowPathIcon,
  BoltIcon,
  BookOpenIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  TrophyIcon,
  UsersIcon,
} from "@heroicons/react/24/solid";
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
      <div className="kg-clay-card p-12 flex flex-col items-center text-center">
        <progress
          aria-label="Loading analytics"
          className="loading-spinner mb-4"
        />
        <p className="font-display text-xl font-extrabold text-slate-900">
          Loading analytics &amp; leaderboard...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="kg-clay-card border-rose-200 p-8 text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 mb-3">
          <ExclamationTriangleIcon className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="font-display text-2xl font-black text-rose-700 mb-2">
          Could not load analytics
        </p>
        <p className="text-slate-600 mb-5">{error}</p>
        <button
          type="button"
          onClick={() => loadAnalytics()}
          className="kg-btn-cta min-h-12 px-6 py-2.5 text-base"
        >
          <ArrowPathIcon className="h-5 w-5" aria-hidden="true" />
          <span>Try Again</span>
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
          className="rounded-2xl bg-amber-50 border-2 border-amber-300 p-5 text-amber-950 flex items-start gap-3"
        >
          <ExclamationTriangleIcon
            className="h-6 w-6 text-amber-600 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <p className="font-display font-extrabold text-base">
              Visitor &amp; Guest Analytics API is not deployed on the backend
              server yet
            </p>
            <p className="text-sm mt-1">
              The frontend is ready, but the connected API server is still
              running an older build without <code>/api/analytics/visit</code>{" "}
              and the <code>DailyVisitor</code> database migration. Redeploy the
              backend service so all registered and guest visits are recorded
              and displayed here.
            </p>
          </div>
        </div>
      )}

      {/* Live Visitor & DAU KPI Cards */}
      <section aria-label="Visitor and active user metrics">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
          <div>
            <h2 className="font-display text-xl font-black text-slate-900 flex items-center gap-2">
              <ChartBarIcon className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              <span>Visitor &amp; Active User Analytics (UTC)</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Monitors registered users and anonymous guest visitors across the
              site (Admin account &amp; <code>/admin</code> pages excluded).
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadAnalytics()}
            className="kg-btn-soft min-h-10 px-4 py-1.5 text-sm"
          >
            <ArrowPathIcon className="h-4 w-4" aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="kg-clay-card border-emerald-200 p-5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Today&apos;s DAU (Unique Visitors)
            </p>
            <p className="font-display text-3xl font-black text-emerald-700 mt-1.5">
              {kpis.todayDAU ?? 0}
            </p>
            <p className="text-xs font-semibold text-slate-600 mt-1">
              {kpis.todayRegisteredDAU ?? 0} signed-in ·{" "}
              {kpis.todayGuestDAU ?? 0} guest
            </p>
          </div>

          <div className="kg-clay-card p-5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              7-Day WAU / 30-Day MAU
            </p>
            <p className="font-display text-3xl font-black text-teal-700 mt-1.5">
              {kpis.wau ?? 0}{" "}
              <span className="text-lg font-bold text-slate-400">/</span>{" "}
              {kpis.mau ?? 0}
            </p>
            <p className="text-xs font-semibold text-slate-600 mt-1">
              Weekly &amp; monthly unique visitors
            </p>
          </div>

          <div className="kg-clay-card p-5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Site Visits (Page Views)
            </p>
            <p className="font-display text-3xl font-black text-blue-700 mt-1.5">
              {kpis.todayPageViews ?? 0}{" "}
              <span className="text-sm font-bold text-slate-500">today</span>
            </p>
            <p className="text-xs font-semibold text-slate-600 mt-1">
              {kpis.totalPageViews ?? 0} total views ·{" "}
              {kpis.totalUniqueVisitors ?? 0} all-time visitors
            </p>
          </div>

          <div className="kg-clay-card p-5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Avg Quiz Duration
            </p>
            <p className="font-display text-3xl font-black text-indigo-700 mt-1.5">
              {formatDurationSec(kpis.avgDurationSec)}
            </p>
            <p className="text-xs font-semibold text-slate-600 mt-1">
              Average completion time per round
            </p>
          </div>
        </div>
      </section>

      {/* Platform & Quiz Bank KPI Cards */}
      <section aria-label="Platform and question bank metrics">
        <h2 className="font-display text-xl font-black text-slate-900 flex items-center gap-2 mb-3.5">
          <AcademicCapIcon className="h-5 w-5 text-indigo-600" aria-hidden="true" />
          <span>Accounts, Quiz Attempts &amp; Question Bank</span>
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          <div className="kg-clay-card p-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Registered Users
            </p>
            <p className="font-display text-3xl font-black text-slate-900 mt-1">
              {kpis.totalUsers ?? 0}
            </p>
            <p className="text-xs font-medium text-slate-600 mt-1">
              {kpis.activeUsers ?? 0} active · {kpis.inactiveUsers ?? 0} off
            </p>
          </div>

          <div className="kg-clay-card p-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Quiz Attempts
            </p>
            <p className="font-display text-3xl font-black text-blue-700 mt-1">
              {kpis.totalAttempts ?? 0}
            </p>
            <p className="text-xs font-medium text-slate-600 mt-1">
              {kpis.registeredAttempts ?? 0} user · {kpis.guestAttempts ?? 0}{" "}
              guest
            </p>
          </div>

          <div className="kg-clay-card p-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Avg Score %
            </p>
            <p className="font-display text-3xl font-black text-emerald-700 mt-1">
              {kpis.overallAvgPercentage ?? 0}%
            </p>
            <p className="text-xs font-medium text-slate-600 mt-1">
              Platform-wide accuracy
            </p>
          </div>

          <div className="kg-clay-card p-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Points Earned
            </p>
            <p className="font-display text-3xl font-black text-indigo-700 mt-1">
              {kpis.totalPointsEarned ?? 0}
            </p>
            <p className="text-xs font-medium text-slate-600 mt-1">
              Correct answers total
            </p>
          </div>

          <div className="kg-clay-card p-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Quiz Topics
            </p>
            <p className="font-display text-3xl font-black text-slate-900 mt-1">
              {kpis.activeCategories ?? 0}/{kpis.totalCategories ?? 0}
            </p>
            <p className="text-xs font-medium text-slate-600 mt-1">
              Active / Total topics
            </p>
          </div>

          <div className="kg-clay-card p-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Question Bank
            </p>
            <p className="font-display text-3xl font-black text-slate-900 mt-1">
              {kpis.activeQuestions ?? 0}/{kpis.totalQuestions ?? 0}
            </p>
            <p className="text-xs font-medium text-slate-600 mt-1">
              Active / Total questions
            </p>
          </div>
        </div>
      </section>

      {/* All Site Visitors Monitor */}
      <section className="kg-clay-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2
              id="admin-visitors-heading"
              className="font-display text-xl font-black text-slate-900 flex items-center gap-2"
            >
              <EyeIcon className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              <span>Recent Site Visitors ({filteredVisitors.length})</span>
            </h2>
            <p className="text-sm text-slate-600">
              All recent learner traffic — both registered accounts and
              unregistered guest visitors.
            </p>
          </div>
          <div
            role="group"
            aria-label="Filter visitors by account type"
            className="inline-flex rounded-xl bg-indigo-50 border border-indigo-100 p-1 self-start sm:self-auto"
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
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  visitorFilter === tab.id
                    ? "bg-white text-indigo-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredVisitors.length === 0 ? (
          <p className="text-slate-600 py-8 text-center text-sm">
            {visitorAnalyticsAvailable
              ? "No matching site visits recorded yet. Open the app in a Guest browser or sign in as a User to see live traffic appear here."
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
                <tr className="border-b-2 border-indigo-100 text-xs uppercase tracking-wider text-slate-600">
                  <th scope="col" className="py-3 px-3 font-extrabold">
                    Visitor
                  </th>
                  <th scope="col" className="py-3 px-3 font-extrabold">
                    Type
                  </th>
                  <th scope="col" className="py-3 px-3 font-extrabold">
                    Date (UTC)
                  </th>
                  <th scope="col" className="py-3 px-3 font-extrabold">
                    Page Views
                  </th>
                  <th scope="col" className="py-3 px-3 font-extrabold">
                    Quizzes
                  </th>
                  <th scope="col" className="py-3 px-3 font-extrabold">
                    Last Page
                  </th>
                  <th scope="col" className="py-3 px-3 font-extrabold">
                    Last Seen
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredVisitors.map((v) => (
                  <tr
                    key={v.id}
                    className="border-b border-slate-100 hover:bg-indigo-50/35 text-sm"
                  >
                    <td className="py-3 px-3">
                      <p className="font-bold text-slate-900">{v.userName}</p>
                      <p className="text-xs text-slate-500">
                        {v.isGuest
                          ? `Anonymous browser · ID #${v.visitorTag}`
                          : v.userEmail}
                      </p>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${
                          v.isGuest
                            ? "bg-amber-50 text-amber-900 border-amber-200"
                            : "bg-emerald-50 text-emerald-900 border-emerald-200"
                        }`}
                      >
                        {v.isGuest ? "Guest" : "Signed-In"}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-700">
                      {v.visitDate}
                    </td>
                    <td className="py-3 px-3 font-extrabold text-indigo-700">
                      {v.pageViews}
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-800">
                      {v.quizzesDone}
                    </td>
                    <td className="py-3 px-3">
                      <code className="text-xs bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md font-semibold">
                        {v.lastPath || "/"}
                      </code>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-500">
                      {new Date(v.lastSeenAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Analytics Row: 7-Day DAU + Score Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="kg-clay-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-xl font-black text-slate-900 flex items-center gap-2">
              <CalendarDaysIcon className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              <span>7-Day DAU &amp; Quiz Activity</span>
            </h2>
            <div
              className="flex items-center gap-4 text-xs font-bold text-slate-600"
              aria-hidden="true"
            >
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-3 rounded-sm bg-emerald-500" />
                DAU (Visitors)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-3 rounded-sm bg-indigo-600" />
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
                    className="text-[11px] font-bold text-slate-700 mb-1 leading-tight text-center"
                  >
                    <span className="text-emerald-700">{dauVal}</span>
                    <span className="text-slate-400 mx-0.5">/</span>
                    <span className="text-indigo-700">{attVal}</span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="w-full bg-[#F4F7FF] rounded-t-xl h-28 px-1 flex items-end gap-1 overflow-hidden border border-indigo-100"
                  >
                    <div
                      className="flex-1 bg-emerald-500 rounded-t transition-all"
                      style={{ height: `${dauVal > 0 ? dauPct : 4}%` }}
                    />
                    <div
                      className="flex-1 bg-indigo-600 rounded-t transition-all"
                      style={{ height: `${attVal > 0 ? attPct : 4}%` }}
                    />
                  </div>
                  <span
                    aria-hidden="true"
                    className="text-xs font-semibold text-slate-600 mt-1.5 text-center leading-tight"
                  >
                    {day.label.split(",")[0]}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="kg-clay-card p-6">
          <h2 className="font-display text-xl font-black text-slate-900 flex items-center gap-2 mb-4">
            <UsersIcon className="h-5 w-5 text-indigo-600" aria-hidden="true" />
            <span>Score Distribution Breakdown</span>
          </h2>
          <div className="space-y-4">
            {scoreDistribution.map((bucket) => (
              <div key={bucket.tier}>
                <div className="flex justify-between text-sm font-bold text-slate-800 mb-1.5">
                  <span>{bucket.tier}</span>
                  <span className="text-slate-600">
                    {bucket.count} round(s) ({bucket.share}%)
                  </span>
                </div>
                <div className="w-full bg-indigo-50 rounded-full h-3 overflow-hidden border border-indigo-100">
                  <div
                    className="bg-linear-to-r from-indigo-500 to-blue-600 h-full rounded-full"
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
      <section className="kg-clay-card p-6">
        <h2 className="font-display text-xl font-black text-slate-900 flex items-center gap-2 mb-4">
          <BookOpenIcon className="h-5 w-5 text-indigo-600" aria-hidden="true" />
          <span>Quiz Topic Popularity &amp; Accuracy</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {topicPerformance.map((topic) => {
            const widthPct = Math.round(
              ((topic.attemptsCount || 0) / maxTopicAttempts) * 100
            );
            return (
              <div
                key={topic.id}
                className="rounded-2xl border-2 border-indigo-100 bg-[#F8FAFF] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-extrabold text-slate-900 text-lg">
                    <span aria-hidden="true" className="mr-1.5">
                      {topic.icon}
                    </span>
                    {topic.name}
                  </span>
                  <span
                    className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${
                      topic.isActive
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-slate-200 text-slate-700 border-slate-300"
                    }`}
                  >
                    {topic.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <div className="flex flex-wrap justify-between text-sm text-slate-600">
                  <span>
                    Questions: <strong>{topic.activeQuestions}</strong>/
                    {topic.totalQuestions} active
                  </span>
                  <span>
                    Plays: <strong>{topic.attemptsCount}</strong> · Avg:{" "}
                    <strong>{topic.avgPercentage}%</strong>
                  </span>
                </div>
                <div className="w-full bg-white rounded-full h-2.5 overflow-hidden border border-indigo-100">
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
        <section className="xl:col-span-2 kg-clay-card p-6">
          <h2
            id="admin-leaderboard-heading"
            className="font-display text-xl font-black text-slate-900 flex items-center gap-2 mb-4"
          >
            <TrophyIcon className="h-5 w-5 text-amber-500" aria-hidden="true" />
            <span>User Scores Leaderboard</span>
          </h2>
          {leaderboard.length === 0 ? (
            <p className="text-slate-600 py-8 text-center">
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
                  <tr className="border-b-2 border-indigo-100 text-xs uppercase tracking-wider text-slate-600">
                    <th scope="col" className="py-3 px-3 font-extrabold">
                      Rank
                    </th>
                    <th scope="col" className="py-3 px-3 font-extrabold">
                      User
                    </th>
                    <th scope="col" className="py-3 px-3 font-extrabold">
                      Points
                    </th>
                    <th scope="col" className="py-3 px-3 font-extrabold">
                      Quizzes
                    </th>
                    <th scope="col" className="py-3 px-3 font-extrabold">
                      Avg %
                    </th>
                    <th scope="col" className="py-3 px-3 font-extrabold">
                      Best
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((row) => (
                    <tr
                      key={row.email}
                      className="border-b border-slate-100 hover:bg-indigo-50/35"
                    >
                      <td className="py-3 px-3 font-display font-black text-slate-900">
                        #{row.rank}
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-bold text-slate-900">{row.name}</p>
                        <p className="text-xs text-slate-500">{row.email}</p>
                      </td>
                      <td className="py-3 px-3 font-display font-black text-indigo-700">
                        {row.totalScore}
                      </td>
                      <td className="py-3 px-3 text-slate-700 font-semibold">
                        {row.quizzesPlayed}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-800">
                        {row.avgPercentage}%
                      </td>
                      <td className="py-3 px-3 text-slate-700 font-semibold">
                        {row.bestScore}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="kg-clay-card p-6">
          <h2 className="font-display text-xl font-black text-slate-900 flex items-center gap-2 mb-4">
            <BoltIcon className="h-5 w-5 text-amber-500" aria-hidden="true" />
            <span>Recent Quiz Activity</span>
          </h2>
          {recentAttempts.length === 0 ? (
            <p className="text-slate-600 py-8 text-center">
              No recent quiz attempts yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {recentAttempts.map((item) => (
                <li
                  key={item.id}
                  className="rounded-2xl border border-indigo-100 bg-[#F8FAFF] p-3.5 text-sm"
                >
                  <div className="flex items-center justify-between gap-2 font-bold text-slate-900">
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <span className="truncate">{item.userName}</span>
                      {item.isGuest && (
                        <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 shrink-0">
                          Guest
                        </span>
                      )}
                    </span>
                    <span className="font-display font-black text-indigo-700 shrink-0">
                      {item.score}/{item.totalQuestions} ({item.percentage}%)
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-slate-600 mt-1.5">
                    <span className="inline-flex items-center gap-1">
                      <span aria-hidden="true">{item.topicIcon}</span>
                      <span>{item.topicName}</span>
                      {item.durationSec ? (
                        <span className="inline-flex items-center gap-0.5 ml-1 text-slate-500">
                          · <ClockIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatDurationSec(item.durationSec)}
                        </span>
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
