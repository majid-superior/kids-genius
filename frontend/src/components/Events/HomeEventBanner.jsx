import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  ClockIcon,
  GiftIcon,
  SparklesIcon,
  TrophyIcon,
} from "@heroicons/react/24/solid";
import { fetchEventBanner } from "../../services/api";
import {
  formatEventDateShort,
  getCountdownParts,
} from "../../utils/eventUtils";

const HomeEventBanner = () => {
  const [data, setData] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const controller = new AbortController();
    fetchEventBanner({ signal: controller.signal })
      .then((res) => setData(res))
      .catch(() => {
        // Non-blocking: home page renders normally without banner
      });
    return () => controller.abort();
  }, []);

  const featured = data?.featuredEvent || null;
  const lastEnded = data?.lastEndedEvent || null;

  useEffect(() => {
    if (!featured) return undefined;
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [featured]);

  if (!featured && (!lastEnded || !(lastEnded.winners?.length > 0))) {
    return null;
  }

  // Case 1: Active (Current) or Upcoming Event Banner
  if (featured) {
    const isLive = featured.phase === "ACTIVE";
    const countdown = getCountdownParts(
      isLive ? featured.endDate : featured.startDate,
      nowMs
    );

    return (
      <section
        aria-label={isLive ? "Current live event" : "Upcoming event"}
        className="px-2.5 sm:px-5 lg:px-8 pt-3 sm:pt-5"
      >
        <div
          className={`max-w-7xl mx-auto rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 lg:px-7 border-2 shadow-lg transition ${
            isLive
              ? "bg-slate-900 text-white border-emerald-400"
              : "bg-slate-900 text-white border-amber-400"
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5 sm:gap-5">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-extrabold uppercase tracking-wide ${
                    isLive
                      ? "bg-emerald-400 text-slate-950"
                      : "bg-amber-300 text-slate-950"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isLive ? "bg-slate-950 animate-pulse" : "bg-slate-950"
                    }`}
                  />
                  {isLive ? "Live Event Now" : "Upcoming Event"}
                </span>

                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-bold bg-white/15 text-indigo-100">
                  <ClockIcon className="h-3.5 w-3.5 text-yellow-300" aria-hidden="true" />
                  <span>
                    {isLive
                      ? `Ends in ${countdown.label}`
                      : `Starts ${formatEventDateShort(featured.startDate)} · in ${countdown.label}`}
                  </span>
                </span>

                {featured.category && (
                  <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-500/30 text-indigo-100 border border-indigo-400/40">
                    {featured.category.icon || "📚"} {featured.category.name}
                  </span>
                )}
              </div>

              <h2 className="font-display text-lg sm:text-2xl font-black leading-tight text-white">
                {featured.title}
              </h2>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-indigo-100">
                <span className="inline-flex items-center gap-1.5 font-bold text-yellow-300">
                  <GiftIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>1st Prize: {featured.reward1st}</span>
                </span>
                <span className="text-indigo-200">
                  Top 3 winners earn rewards · {featured.participantCount}{" "}
                  joined
                </span>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
              <Link
                to={`/events/${featured.slug}`}
                className="kg-btn-cta flex-1 sm:flex-none min-h-10 sm:min-h-11 px-4 sm:px-6 py-2 text-xs sm:text-sm lg:text-base whitespace-nowrap"
              >
                <SparklesIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{isLive ? "Join & Compete" : "Pre-Register Now"}</span>
              </Link>
              <Link
                to="/events"
                className="inline-flex items-center justify-center gap-1.5 min-h-10 sm:min-h-11 px-3.5 sm:px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-display font-extrabold text-xs sm:text-sm whitespace-nowrap transition"
              >
                <CalendarDaysIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>All Events</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Case 2: No active/upcoming event, highlight last event winners
  return (
    <section
      aria-label="Last event winners"
      className="px-2.5 sm:px-5 lg:px-8 pt-3 sm:pt-5"
    >
      <div className="max-w-7xl mx-auto rounded-2xl sm:rounded-3xl bg-amber-100 border-2 border-amber-400 p-3.5 sm:p-5 lg:px-7 shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-amber-900">
            <TrophyIcon className="h-4 w-4 text-amber-600" aria-hidden="true" />
            <span>Last Event Winners Announced</span>
          </div>
          <h2 className="font-display text-base sm:text-xl font-black text-slate-900">
            {lastEnded.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 font-semibold">
            {lastEnded.winners
              .slice(0, 3)
              .map(
                (w) =>
                  `${w.rank === 1 ? "🥇" : w.rank === 2 ? "🥈" : "🥉"} ${w.name}`
              )
              .join("  ·  ")}
          </p>
        </div>

        <Link
          to="/events"
          className="kg-btn-primary min-h-10 px-4 sm:px-5 py-2 text-xs sm:text-sm shrink-0 whitespace-nowrap self-start md:self-auto"
        >
          <span>See Winners &amp; Events</span>
          <ArrowRightIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
};

export default HomeEventBanner;
