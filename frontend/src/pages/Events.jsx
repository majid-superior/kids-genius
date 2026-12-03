import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowPathIcon,
  ArrowRightIcon,
  ArrowTopRightOnSquareIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  ClockIcon,
  GiftIcon,
  PlayIcon,
  ShareIcon,
  SparklesIcon,
  TrophyIcon,
  UsersIcon,
} from "@heroicons/react/24/solid";
import {
  fetchPublicEvents,
  recordEventFbShareClickApi,
} from "../services/api";
import {
  buildFacebookSharerUrl,
  formatEventDateTime,
  getCountdownParts,
  getEventShareImageUrl,
  getPhaseBadgeMeta,
  getRankingModeLabel,
  getShareStatusMeta,
} from "../utils/eventUtils";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "K";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const PODIUM_STYLES = {
  1: {
    card: "bg-amber-50 border-amber-400 shadow-md",
    badge: "bg-amber-400 text-slate-950",
    medal: "🥇",
    label: "1st Place Champion",
  },
  2: {
    card: "bg-slate-50 border-slate-300 shadow-xs",
    badge: "bg-slate-300 text-slate-950",
    medal: "🥈",
    label: "2nd Place Winner",
  },
  3: {
    card: "bg-orange-50 border-orange-300 shadow-xs",
    badge: "bg-orange-300 text-slate-950",
    medal: "🥉",
    label: "3rd Place Winner",
  },
};

const Events = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadEvents = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchPublicEvents({ signal });
      setData(res);
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Could not load Kids Genius events right now.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadEvents(controller.signal);
    return () => controller.abort();
  }, [loadEvents]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const handleShareEventOnFacebook = (ev) => {
    const shareCode = ev.myParticipation?.shareCode || "";
    const fbUrl = buildFacebookSharerUrl({
      slug: ev.slug,
      shareCode,
      shareImageVersion: ev.shareImageVersion,
    });
    window.open(fbUrl, "_blank", "noopener,noreferrer,width=680,height=640");
    if (shareCode) {
      recordEventFbShareClickApi(ev.slug).catch(() => {});
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center px-3 py-10">
        <div className="kg-clay-card flex flex-col items-center p-6 sm:p-10 max-w-md w-full text-center">
          <progress
            aria-label="Loading events"
            className="loading-spinner mb-4"
          />
          <p className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
            Loading Kids Genius Events...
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
            <CalendarDaysIcon className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl sm:text-3xl font-black text-rose-700 mb-1.5">
            Couldn&apos;t load events right now.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mb-5">{error}</p>
          <button
            type="button"
            onClick={() => loadEvents()}
            className="kg-btn-cta min-h-11 px-6 py-2.5 text-base"
          >
            <ArrowPathIcon className="h-5 w-5" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    );
  }

  const activeEvents = data?.activeEvents || [];
  const upcomingEvents = data?.upcomingEvents || [];
  const lastEvent = data?.lastEvent || null;
  const olderPastEvents = (data?.pastEvents || []).slice(1);

  const renderEventCard = (ev, { isLive }) => {
    const phaseMeta = getPhaseBadgeMeta(ev.phase);
    const countdown = getCountdownParts(
      isLive ? ev.endDate : ev.startDate,
      nowMs
    );
    const myPart = ev.myParticipation;

    return (
      <article
        key={ev.id}
        className={`kg-clay-card p-4 sm:p-6 space-y-4 ${
          isLive ? "border-emerald-300 bg-white" : "bg-white"
        }`}
      >
        {ev.hasShareImage && (
          <div className="rounded-xl sm:rounded-2xl overflow-hidden border-2 border-indigo-100 bg-slate-100/80">
            <img
              src={getEventShareImageUrl(ev.slug, ev.shareImageVersion)}
              alt={ev.title}
              className="w-full h-auto max-h-[420px] object-contain mx-auto block"
            />
          </div>
        )}

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${phaseMeta.className}`}
              >
                <span className={`h-2 w-2 rounded-full ${phaseMeta.dotClass}`} />
                {phaseMeta.label}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-900 border border-indigo-200">
                {ev.category
                  ? `${ev.category.icon || "📚"} ${ev.category.name}`
                  : "🎲 All Topics"}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                <ClockIcon className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                {isLive
                  ? `Ends in ${countdown.label}`
                  : `Starts in ${countdown.label}`}
              </span>
              {myPart && (
                <span
                  className={`inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${
                    getShareStatusMeta(myPart.shareStatus).className
                  }`}
                >
                  <CheckCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  Joined · {getShareStatusMeta(myPart.shareStatus).label}
                </span>
              )}
            </div>

            <h3 className="font-display text-xl sm:text-2xl font-black text-slate-900">
              {ev.title}
            </h3>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 border border-indigo-100 px-3 py-1.5 text-xs sm:text-sm font-extrabold text-indigo-900 shrink-0">
            <UsersIcon className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <span>
              {ev.participantCount} participant
              {ev.participantCount === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          {ev.description}
        </p>

        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs sm:text-sm font-semibold text-slate-600">
          <span>
            <strong>Starts:</strong> {formatEventDateTime(ev.startDate)}
          </span>
          <span>
            <strong>Ends:</strong> {formatEventDateTime(ev.endDate)}
          </span>
          <span>
            <strong>Rule:</strong> {getRankingModeLabel(ev.rankingMode)} (Min{" "}
            {ev.minQuizzes} quiz{ev.minQuizzes === 1 ? "" : "zes"})
          </span>
        </div>

        {/* Top 3 Rewards Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-amber-50 border-2 border-amber-200 p-3">
            <p className="text-[11px] font-extrabold uppercase text-amber-800">
              🥇 1st Place Reward
            </p>
            <p className="font-display text-sm sm:text-base font-black text-slate-900 mt-0.5">
              {ev.reward1st}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 border-2 border-slate-200 p-3">
            <p className="text-[11px] font-extrabold uppercase text-slate-600">
              🥈 2nd Place Reward
            </p>
            <p className="font-display text-sm sm:text-base font-black text-slate-900 mt-0.5">
              {ev.reward2nd}
            </p>
          </div>
          <div className="rounded-xl bg-orange-50 border-2 border-orange-200 p-3">
            <p className="text-[11px] font-extrabold uppercase text-orange-800">
              🥉 3rd Place Reward
            </p>
            <p className="font-display text-sm sm:text-base font-black text-slate-900 mt-0.5">
              {ev.reward3rd}
            </p>
          </div>
        </div>

        {ev.requireFacebookShare && (
          <p className="text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-xl px-3 py-2 flex items-center gap-2">
            <ShareIcon className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
            <span>
              Facebook share verification is required to unlock Top 3 prize
              eligibility.
            </span>
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          {myPart?.shareCode && (
            <button
              type="button"
              onClick={() => handleShareEventOnFacebook(ev)}
              className="inline-flex items-center gap-1.5 min-h-10 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-extrabold text-xs sm:text-sm cursor-pointer transition"
            >
              <ShareIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Share on Facebook</span>
              <ArrowTopRightOnSquareIcon
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
            </button>
          )}

          <Link
            to={`/events/${ev.slug}`}
            className={`${isLive ? "kg-btn-cta" : "kg-btn-primary"} min-h-10 sm:min-h-11 px-5 py-2 text-xs sm:text-sm lg:text-base`}
          >
            {isLive ? (
              <>
                <PlayIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{myPart ? "Open Event & Play" : "Join & Compete"}</span>
              </>
            ) : (
              <>
                <SparklesIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {myPart ? "View Registration" : "Pre-Register & Details"}
                </span>
              </>
            )}
          </Link>
        </div>
      </article>
    );
  };

  return (
    <div className="px-2.5 sm:px-5 lg:px-8 py-3 sm:py-6">
      <div className="max-w-6xl mx-auto space-y-5 sm:space-y-7">
        {/* Page Header */}
        <section className="rounded-2xl sm:rounded-[2rem] bg-indigo-600 text-white p-4 sm:p-7 lg:p-9 shadow-xl border-2 border-indigo-500">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-extrabold uppercase tracking-wide text-yellow-300">
                <TrophyIcon className="h-4 w-4" aria-hidden="true" />
                <span>Quiz Competitions &amp; Rewards</span>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight">
                Kids Genius Events
              </h1>
              <p className="text-sm sm:text-base lg:text-lg text-indigo-100 leading-relaxed">
                Join exciting timed quiz challenges, share the event with
                friends on Facebook, and climb to the Top 3 to win awesome
                rewards!
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 shrink-0">
              <div className="rounded-2xl bg-white/15 border border-white/20 px-4 py-3 text-center">
                <p className="text-[11px] font-bold uppercase text-indigo-100">
                  Live Now
                </p>
                <p className="font-display text-2xl sm:text-3xl font-black text-yellow-300">
                  {activeEvents.length}
                </p>
              </div>
              <div className="rounded-2xl bg-white/15 border border-white/20 px-4 py-3 text-center">
                <p className="text-[11px] font-bold uppercase text-indigo-100">
                  Upcoming
                </p>
                <p className="font-display text-2xl sm:text-3xl font-black text-white">
                  {upcomingEvents.length}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Active / Live Events Section */}
        {activeEvents.length > 0 && (
          <section aria-labelledby="live-events-heading" className="space-y-3.5">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
              <h2
                id="live-events-heading"
                className="font-display text-xl sm:text-2xl lg:text-3xl font-black text-slate-900"
              >
                Live Events Right Now
              </h2>
            </div>
            <div className="space-y-4">
              {activeEvents.map((ev) => renderEventCard(ev, { isLive: true }))}
            </div>
          </section>
        )}

        {/* Upcoming Events Section */}
        <section aria-labelledby="upcoming-events-heading" className="space-y-3.5">
          <div className="flex items-center gap-2">
            <CalendarDaysIcon
              className="h-6 w-6 text-amber-500 shrink-0"
              aria-hidden="true"
            />
            <h2
              id="upcoming-events-heading"
              className="font-display text-xl sm:text-2xl lg:text-3xl font-black text-slate-900"
            >
              Upcoming Events
            </h2>
          </div>

          {upcomingEvents.length === 0 ? (
            <div className="kg-clay-card p-5 sm:p-7 text-center space-y-2">
              <p className="font-display text-lg font-extrabold text-slate-900">
                {activeEvents.length > 0
                  ? "Jump into the live event above!"
                  : "New upcoming events are being prepared!"}
              </p>
              <p className="text-sm text-slate-600 max-w-lg mx-auto">
                Keep practicing your favorite quiz topics so you&apos;re ready
                to claim a Top 3 reward as soon as the next competition opens.
              </p>
              <div className="pt-2">
                <Link to="/quiz" className="kg-btn-cta px-5 py-2.5 text-sm">
                  <PlayIcon className="h-4 w-4" aria-hidden="true" />
                  <span>Practice Quizzes Now</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {upcomingEvents.map((ev) =>
                renderEventCard(ev, { isLive: false })
              )}
            </div>
          )}
        </section>

        {/* Last Event Winners Showcase */}
        <section aria-labelledby="last-winners-heading" className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrophyIcon
                className="h-6 w-6 text-amber-500 shrink-0"
                aria-hidden="true"
              />
              <h2
                id="last-winners-heading"
                className="font-display text-xl sm:text-2xl lg:text-3xl font-black text-slate-900"
              >
                Last Event Winners
              </h2>
            </div>
            {lastEvent && (
              <Link
                to={`/events/${lastEvent.slug}`}
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-extrabold text-indigo-700 hover:text-indigo-900"
              >
                <span>View Full Standings</span>
                <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>

          {!lastEvent ? (
            <div className="kg-clay-card p-5 sm:p-7 text-center">
              <p className="font-display text-lg font-extrabold text-slate-800">
                No completed events yet
              </p>
              <p className="text-sm text-slate-600 mt-1">
                Once our first event finishes, the Top 3 champions and their
                rewards will be celebrated right here!
              </p>
            </div>
          ) : (
            <div className="kg-clay-card p-4 sm:p-6 lg:p-7 space-y-5 bg-white">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b-2 border-indigo-50">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-extrabold uppercase tracking-wide px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900">
                      Most Recent Event
                    </span>
                    {lastEvent.isFinalized ? (
                      <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200">
                        Official Winners
                      </span>
                    ) : (
                      <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                        Provisional Standings
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-black text-slate-900">
                    {lastEvent.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500">
                    {formatEventDateTime(lastEvent.startDate)} –{" "}
                    {formatEventDateTime(lastEvent.endDate)}
                  </p>
                </div>

                <Link
                  to={`/events/${lastEvent.slug}`}
                  className="kg-btn-soft min-h-10 px-4 py-2 text-xs sm:text-sm self-start sm:self-auto"
                >
                  <span>Event Details</span>
                  <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              {!lastEvent.winners || lastEvent.winners.length === 0 ? (
                <p className="text-sm text-slate-600 text-center py-4">
                  Winners for this event are being verified and will appear here
                  shortly!
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
                  {lastEvent.winners.map((w) => {
                    const style = PODIUM_STYLES[w.rank] || PODIUM_STYLES[3];
                    return (
                      <div
                        key={w.rank}
                        className={`rounded-2xl border-2 p-4 sm:p-5 flex flex-col justify-between gap-3 ${style.card}`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-display font-black ${style.badge}`}
                            >
                              <span>{style.medal}</span>
                              <span>{style.label}</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white font-display text-base font-black shadow-xs"
                            >
                              {getInitials(w.name)}
                            </span>
                            <div className="min-w-0">
                              <p className="font-display text-lg font-black text-slate-900 truncate">
                                {w.name}
                              </p>
                              <p className="text-xs font-bold text-slate-600">
                                {w.totalScore} pts · {w.avgPercentage}% ·{" "}
                                {w.quizzesPlayed} quiz
                                {w.quizzesPlayed === 1 ? "" : "zes"}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl bg-white/90 border border-indigo-100 p-2.5 text-xs font-extrabold text-indigo-900 flex items-center gap-1.5">
                          <GiftIcon
                            className="h-4 w-4 text-amber-500 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{w.reward}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Earlier Past Events Archive */}
        {olderPastEvents.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-display text-lg sm:text-xl font-black text-slate-900">
              Previous Events Hall of Fame
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {olderPastEvents.map((ev) => (
                <article
                  key={ev.id}
                  className="kg-clay-card p-4 space-y-2.5 bg-white"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base sm:text-lg font-black text-slate-900">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Ended {formatEventDateTime(ev.endDate)}
                      </p>
                    </div>
                    <Link
                      to={`/events/${ev.slug}`}
                      className="text-xs font-extrabold text-indigo-700 hover:underline shrink-0"
                    >
                      View →
                    </Link>
                  </div>
                  {ev.winners?.length > 0 ? (
                    <ul className="space-y-1 text-xs sm:text-sm">
                      {ev.winners.map((w) => (
                        <li
                          key={w.rank}
                          className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5"
                        >
                          <span className="font-bold text-slate-900 truncate">
                            {w.rank === 1 ? "🥇" : w.rank === 2 ? "🥈" : "🥉"}{" "}
                            {w.name}
                          </span>
                          <span className="text-xs font-semibold text-indigo-700 truncate">
                            {w.reward}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">
                      No winners recorded for this event.
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default Events;
