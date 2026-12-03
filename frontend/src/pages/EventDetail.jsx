import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeftIcon,
  ArrowPathIcon,
  ArrowTopRightOnSquareIcon,
  CheckBadgeIcon,
  CheckCircleIcon,
  ClipboardDocumentIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  GiftIcon,
  PlayIcon,
  ShareIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TrophyIcon,
  UserPlusIcon,
  UsersIcon,
} from "@heroicons/react/24/solid";
import {
  fetchPublicEventDetail,
  joinEventApi,
  recordEventFbShareClickApi,
  submitEventShareProofApi,
  trackEventShareVisitApi,
} from "../services/api";
import { useAuth } from "../context/authContextStore";
import {
  buildEventShareCaption,
  buildEventShareUrl,
  buildFacebookEventShareTargetUrl,
  buildFacebookSharerUrl,
  formatEventDateTime,
  getCountdownParts,
  getEventShareImageUrl,
  getPhaseBadgeMeta,
  getRankingModeLabel,
  getShareStatusMeta,
  isLocalApiEnvironment,
} from "../utils/eventUtils";

const MEDALS = { 1: "🥇", 2: "🥈", 3: "🥉" };

const EventDetail = () => {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const refCode = (searchParams.get("ref") || "").trim().toUpperCase();
  const { user } = useAuth();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [joining, setJoining] = useState(false);
  const [fbPostUrl, setFbPostUrl] = useState("");
  const [submittingProof, setSubmittingProof] = useState(false);
  const [actionBanner, setActionBanner] = useState({ type: "", text: "" });
  const [copiedTarget, setCopiedTarget] = useState("");

  const trackedRefKey = useRef("");

  const loadDetail = useCallback(
    async (signal) => {
      if (!slug) return;
      setLoading(true);
      setError("");
      try {
        const res = await fetchPublicEventDetail(slug, { signal });
        setDetail(res);
        if (res?.myParticipation?.fbPostUrl) {
          setFbPostUrl(res.myParticipation.fbPostUrl);
        }
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message || "Could not load this event.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [slug]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadDetail(controller.signal);
    return () => controller.abort();
  }, [loadDetail]);

  // Track referral visit when opened via a shared personal link (?ref=CODE)
  useEffect(() => {
    if (!slug || !refCode) return;
    const key = `${slug}::${refCode}`;
    if (trackedRefKey.current === key) return;
    trackedRefKey.current = key;
    trackEventShareVisitApi(slug, refCode).catch(() => {
      // Non-blocking
    });
  }, [slug, refCode]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleCopy = async (text, targetKey) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(targetKey);
      setTimeout(() => setCopiedTarget(""), 2200);
    } catch {
      setActionBanner({ type: "error", text: `Link: ${text}` });
    }
  };

  const handleJoinEvent = async () => {
    if (!slug) return;
    setJoining(true);
    setActionBanner({ type: "", text: "" });
    try {
      await joinEventApi(slug);
      setActionBanner({
        type: "success",
        text: "You're registered for this event! Complete the Facebook share verification below to unlock Top 3 rewards.",
      });
      await loadDetail();
    } catch (err) {
      setActionBanner({
        type: "error",
        text: err.message || "Could not join this event.",
      });
    } finally {
      setJoining(false);
    }
  };

  const buildCaptionForShare = (shareCode = "") => {
    const ev = detail?.event;
    if (!ev) return "";
    const targetUrl = buildFacebookEventShareTargetUrl(
      ev.slug,
      shareCode,
      ev.shareImageVersion
    );
    return buildEventShareCaption({
      title: ev.title,
      description: ev.description,
      shareUrl: targetUrl,
      reward1st: ev.reward1st,
      reward2nd: ev.reward2nd,
      reward3rd: ev.reward3rd,
      categoryName: ev.category?.name || "",
    });
  };

  const handleShareOnFacebook = (shareCode = "") => {
    const ev = detail?.event;
    if (!ev) return;

    const caption = buildCaptionForShare(shareCode);
    const fbUrl = buildFacebookSharerUrl({
      slug: ev.slug,
      shareCode,
      shareImageVersion: ev.shareImageVersion,
    });

    // Open Facebook synchronously on user click so popup blockers never block it
    window.open(fbUrl, "_blank", "noopener,noreferrer,width=680,height=640");

    // Copy single-line caption and notify user so they can paste it in Facebook (Meta blocks pre-filling post text)
    if (navigator.clipboard?.writeText && caption) {
      navigator.clipboard
        .writeText(caption)
        .then(() => {
          setCopiedTarget("fb-caption");
          setActionBanner({
            type: "success",
            text: "Caption copied! Paste (Ctrl+V) it into your Facebook post.",
          });
          setTimeout(() => setCopiedTarget(""), 4000);
        })
        .catch(() => {});
    }

    if (user && detail?.myParticipation) {
      recordEventFbShareClickApi(ev.slug)
        .then(() => loadDetail())
        .catch(() => {});
    }
  };

  const handleSubmitShareProof = async (e) => {
    e.preventDefault();
    if (!slug) return;
    setSubmittingProof(true);
    setActionBanner({ type: "", text: "" });
    try {
      const res = await submitEventShareProofApi(slug, { fbPostUrl });
      setActionBanner({
        type: "success",
        text:
          res?.message ||
          "Facebook share link submitted for verification!",
      });
      await loadDetail();
    } catch (err) {
      setActionBanner({
        type: "error",
        text: err.message || "Could not submit your Facebook post link.",
      });
    } finally {
      setSubmittingProof(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center px-3 py-10">
        <div className="kg-clay-card flex flex-col items-center p-6 sm:p-10 max-w-md w-full text-center">
          <progress
            aria-label="Loading event"
            className="loading-spinner mb-4"
          />
          <p className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
            Loading event details...
          </p>
        </div>
      </div>
    );
  }

  if (error || !detail?.event) {
    return (
      <div className="flex-1 flex items-center justify-center px-3 py-10">
        <div className="kg-clay-card w-full max-w-xl border-rose-200 p-5 sm:p-8 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600 mb-3">
            <ExclamationTriangleIcon className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl sm:text-3xl font-black text-rose-700 mb-1.5">
            Event not found
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mb-5">
            {error || "This event link may have expired or been removed."}
          </p>
          <div className="flex flex-wrap justify-center gap-2.5">
            <Link to="/events" className="kg-btn-primary px-5 py-2.5 text-sm">
              <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
              <span>All Events</span>
            </Link>
            <button
              type="button"
              onClick={() => loadDetail()}
              className="kg-btn-soft px-5 py-2.5 text-sm"
            >
              <ArrowPathIcon className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const ev = detail.event;
  const leaderboard = detail.leaderboard || [];
  const myPart = detail.myParticipation;
  const phaseMeta = getPhaseBadgeMeta(ev.phase);
  const isLive = ev.phase === "ACTIVE";
  const isUpcoming = ev.phase === "UPCOMING";
  const isEnded = ev.phase === "ENDED";

  const countdown = !isEnded
    ? getCountdownParts(isLive ? ev.endDate : ev.startDate, nowMs)
    : null;

  const useOgShareLink = ev.hasShareImage && !isLocalApiEnvironment();
  const publicShareUrl = useOgShareLink
    ? buildFacebookEventShareTargetUrl(ev.slug, "", ev.shareImageVersion)
    : buildEventShareUrl(ev.slug);
  const personalShareUrl = myPart
    ? useOgShareLink
      ? buildFacebookEventShareTargetUrl(
          ev.slug,
          myPart.shareCode,
          ev.shareImageVersion
        )
      : buildEventShareUrl(ev.slug, myPart.shareCode)
    : publicShareUrl;
  const eventShareImageUrl = ev.hasShareImage
    ? getEventShareImageUrl(ev.slug, ev.shareImageVersion)
    : "";
  const quizPlayUrl = ev.category
    ? `/quiz?event=${encodeURIComponent(ev.slug)}&category=${encodeURIComponent(ev.category.slug)}`
    : `/quiz?event=${encodeURIComponent(ev.slug)}`;

  return (
    <div className="px-2.5 sm:px-5 lg:px-8 py-3 sm:py-6">
      <div className="max-w-6xl mx-auto space-y-4 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-indigo-700 hover:text-indigo-950"
          >
            <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
            <span>Back to All Events</span>
          </Link>

          {refCode && (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-blue-50 text-blue-900 border border-blue-200">
              <SparklesIcon className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
              <span>Invited via a friend&apos;s event share link!</span>
            </span>
          )}
        </div>

        {/* Hero Banner Card */}
        <section className="rounded-2xl sm:rounded-[2rem] bg-indigo-600 text-white p-4 sm:p-7 lg:p-9 shadow-xl border-2 border-indigo-500 space-y-5">
          {eventShareImageUrl && (
            <div className="rounded-xl sm:rounded-2xl overflow-hidden border-2 border-white/25 bg-indigo-950/25 shadow-md">
              <img
                src={eventShareImageUrl}
                alt={ev.title}
                className="w-full h-auto max-h-[520px] object-contain mx-auto block"
              />
            </div>
          )}

          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div className="space-y-2.5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-0.5 rounded-full border ${phaseMeta.className}`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${phaseMeta.dotClass}`}
                  />
                  {phaseMeta.label}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-0.5 rounded-full bg-white/15 border border-white/25 text-white">
                  {ev.category
                    ? `${ev.category.icon || "📚"} ${ev.category.name}`
                    : "🎲 All Topics"}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-0.5 rounded-full bg-white/15 border border-white/25 text-indigo-100">
                  {getRankingModeLabel(ev.rankingMode)} · Min {ev.minQuizzes}{" "}
                  quiz{ev.minQuizzes === 1 ? "" : "zes"}
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-black leading-tight">
                {ev.title}
              </h1>

              <p className="text-sm sm:text-base lg:text-lg text-indigo-100 leading-relaxed">
                {ev.description}
              </p>

              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs sm:text-sm font-semibold text-indigo-100 pt-1">
                <span>
                  <strong className="text-white">Starts:</strong>{" "}
                  {formatEventDateTime(ev.startDate)}
                </span>
                <span>
                  <strong className="text-white">Ends:</strong>{" "}
                  {formatEventDateTime(ev.endDate)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <UsersIcon className="h-4 w-4 text-yellow-300" aria-hidden="true" />
                  <strong className="text-white">{ev.participantCount}</strong>{" "}
                  joined ({ev.eligibleCount || 0} qualified)
                </span>
              </div>
            </div>

            {/* Countdown Box */}
            {countdown && (
              <div className="rounded-2xl bg-slate-900/50 border-2 border-white/20 px-4 py-3.5 sm:px-5 sm:py-4 text-center shrink-0 min-w-44">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-yellow-300 flex items-center justify-center gap-1">
                  <ClockIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isLive ? "Event Ends In" : "Event Starts In"}</span>
                </p>
                <p className="font-display text-2xl sm:text-3xl font-black text-white mt-1 tabular-nums">
                  {countdown.label}
                </p>
              </div>
            )}
          </div>

          {/* Public Event Share Link Bar */}
          <div className="rounded-xl sm:rounded-2xl bg-white/12 border border-white/20 p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-indigo-100">
                Event Share Link
              </p>
              <p className="text-xs sm:text-sm font-mono font-bold text-white truncate">
                {publicShareUrl}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopy(publicShareUrl, "public")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-indigo-900 hover:bg-indigo-50 font-display font-extrabold text-xs sm:text-sm cursor-pointer transition"
              >
                <ClipboardDocumentIcon className="h-4 w-4" aria-hidden="true" />
                <span>
                  {copiedTarget === "public" ? "Copied!" : "Copy Event Link"}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    buildCaptionForShare(myPart?.shareCode || ""),
                    "caption-hero"
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-500/40 hover:bg-indigo-500/60 text-white border border-white/30 font-display font-extrabold text-xs sm:text-sm cursor-pointer transition"
              >
                <ClipboardDocumentIcon className="h-4 w-4" aria-hidden="true" />
                <span>
                  {copiedTarget === "caption-hero"
                    ? "Caption Copied!"
                    : "Copy Caption"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleShareOnFacebook(myPart?.shareCode || "")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white border border-blue-400 font-display font-extrabold text-xs sm:text-sm cursor-pointer transition"
              >
                <ShareIcon className="h-4 w-4" aria-hidden="true" />
                <span>
                  {copiedTarget === "fb-caption"
                    ? "Caption Copied — Paste in FB!"
                    : "Share on Facebook"}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Top 3 Rewards Section */}
        <section className="kg-clay-card p-4 sm:p-6 space-y-3.5">
          <div className="flex items-center gap-2">
            <GiftIcon className="h-6 w-6 text-amber-500 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-lg sm:text-2xl font-black text-slate-900">
              Top 3 Winner Rewards
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-amber-50 border-2 border-amber-300 p-4">
              <p className="text-xs font-extrabold uppercase tracking-wide text-amber-800">
                🥇 1st Place Champion
              </p>
              <p className="font-display text-base sm:text-lg font-black text-slate-900 mt-1">
                {ev.reward1st}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 border-2 border-slate-300 p-4">
              <p className="text-xs font-extrabold uppercase tracking-wide text-slate-700">
                🥈 2nd Place Runner-Up
              </p>
              <p className="font-display text-base sm:text-lg font-black text-slate-900 mt-1">
                {ev.reward2nd}
              </p>
            </div>
            <div className="rounded-2xl bg-orange-50 border-2 border-orange-300 p-4">
              <p className="text-xs font-extrabold uppercase tracking-wide text-orange-800">
                🥉 3rd Place Winner
              </p>
              <p className="font-display text-base sm:text-lg font-black text-slate-900 mt-1">
                {ev.reward3rd}
              </p>
            </div>
          </div>
        </section>

        {actionBanner.text && (
          <div
            role="status"
            className={`rounded-2xl px-4 py-3 text-sm font-bold border-2 ${
              actionBanner.type === "success"
                ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                : "bg-rose-50 border-rose-300 text-rose-800"
            }`}
          >
            {actionBanner.text}
          </div>
        )}

        {/* Official Top 3 Winners Podium (when Ended) */}
        {isEnded && ev.winners && ev.winners.length > 0 && (
          <section className="kg-clay-card p-4 sm:p-6 bg-amber-50/60 border-amber-300 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
                <TrophyIcon className="h-6 w-6 text-amber-500" aria-hidden="true" />
                <span>Event Winners Podium</span>
              </h2>
              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300">
                {ev.isFinalized ? "Official Final Results" : "Provisional Results"}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {ev.winners.map((w) => (
                <div
                  key={w.rank}
                  className="rounded-2xl bg-white border-2 border-amber-200 p-4 space-y-2 shadow-xs"
                >
                  <p className="font-display text-lg font-black text-slate-900">
                    {MEDALS[w.rank] || `#${w.rank}`} #{w.rank} {w.name}
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-indigo-700 bg-indigo-50 rounded-xl px-3 py-1.5 border border-indigo-100">
                    🎁 {w.reward}
                  </p>
                  <p className="text-xs text-slate-600 font-semibold">
                    {w.totalScore} pts · {w.avgPercentage}% accuracy ·{" "}
                    {w.quizzesPlayed} quiz{w.quizzesPlayed === 1 ? "" : "zes"}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Participation & Facebook Share Verification Card */}
        {!isEnded && (
          <section className="kg-clay-card p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg sm:text-2xl font-black text-slate-900 flex items-center gap-2">
                <UserPlusIcon
                  className="h-6 w-6 text-indigo-600 shrink-0"
                  aria-hidden="true"
                />
                <span>Participate &amp; Win</span>
              </h2>
              {myPart && (
                <span
                  className={`inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1 rounded-full border ${
                    myPart.eligible
                      ? "bg-emerald-100 text-emerald-900 border-emerald-300"
                      : "bg-amber-100 text-amber-950 border-amber-300"
                  }`}
                >
                  {myPart.eligible ? (
                    <>
                      <CheckBadgeIcon className="h-4 w-4" aria-hidden="true" />
                      <span>Eligible for Top 3 Rewards!</span>
                    </>
                  ) : (
                    <span>Action Needed to Qualify</span>
                  )}
                </span>
              )}
            </div>

            {!user ? (
              <div className="rounded-2xl bg-[#F8FAFF] border-2 border-indigo-100 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                    Registered Users Only
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Sign in or create a free Kids Genius account to join this
                    event, verify your Facebook share, and compete for Top 3
                    prizes!
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Link to="/register" className="kg-btn-cta px-5 py-2.5 text-sm">
                    Create Free Account
                  </Link>
                  <Link to="/login" className="kg-btn-primary px-5 py-2.5 text-sm">
                    Sign In
                  </Link>
                </div>
              </div>
            ) : user.role === "ADMIN" ? (
              <div className="rounded-2xl bg-slate-50 border-2 border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-700 font-semibold flex items-center gap-2">
                  <ShieldCheckIcon
                    className="h-5 w-5 text-indigo-600 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Signed in as Admin. Manage participants, verify Facebook
                    shares, and finalize winners in the Admin Panel.
                  </span>
                </p>
                <Link to="/admin/events" className="kg-btn-primary px-4 py-2 text-xs sm:text-sm">
                  Open Admin Events Manager
                </Link>
              </div>
            ) : !myPart ? (
              <div className="rounded-2xl bg-amber-50 border-2 border-amber-300 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="font-display text-base sm:text-lg font-black text-slate-900">
                    Ready to join {ev.title}?
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700">
                    Click below to register and get your personal event share
                    link &amp; verification code.
                    {isUpcoming &&
                      " You can pre-register and verify your Facebook share right now before the event starts!"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={joining}
                  onClick={handleJoinEvent}
                  className="kg-btn-cta min-h-11 px-6 py-2.5 text-sm sm:text-base shrink-0"
                >
                  <SparklesIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>
                    {joining
                      ? "Joining..."
                      : isUpcoming
                        ? "Pre-Register for Event"
                        : "Join Event Now"}
                  </span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Participant Progress Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-xl bg-[#F8FAFF] border-2 border-indigo-100 p-3">
                    <p className="text-[11px] font-bold uppercase text-slate-500">
                      Your Event Rank
                    </p>
                    <p className="font-display text-xl font-black text-indigo-700 mt-0.5">
                      {myPart.rank ? `#${myPart.rank}` : "Pending"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFF] border-2 border-indigo-100 p-3">
                    <p className="text-[11px] font-bold uppercase text-slate-500">
                      Event Points
                    </p>
                    <p className="font-display text-xl font-black text-slate-900 mt-0.5">
                      {myPart.totalScore} pts
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFF] border-2 border-indigo-100 p-3">
                    <p className="text-[11px] font-bold uppercase text-slate-500">
                      Accuracy
                    </p>
                    <p className="font-display text-xl font-black text-emerald-700 mt-0.5">
                      {myPart.avgPercentage}%
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFF] border-2 border-indigo-100 p-3">
                    <p className="text-[11px] font-bold uppercase text-slate-500">
                      Event Quizzes
                    </p>
                    <p className="font-display text-xl font-black text-slate-900 mt-0.5">
                      {myPart.quizzesPlayed} / {ev.minQuizzes} min
                    </p>
                  </div>
                </div>

                {/* Play Event Quiz CTA */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald-50 border-2 border-emerald-200 p-4">
                  <div>
                    <p className="font-display text-base font-black text-emerald-950">
                      {isLive
                        ? "Event is LIVE! Every quiz you complete counts automatically."
                        : `You're pre-registered! Quizzes will count starting ${formatEventDateTime(ev.startDate)}.`}
                    </p>
                    <p className="text-xs sm:text-sm text-emerald-900">
                      {ev.category
                        ? `Play quizzes in "${ev.category.name}" during the event dates.`
                        : "Play any quiz topic during the event dates to boost your score."}
                    </p>
                  </div>
                  {isLive && (
                    <Link
                      to={quizPlayUrl}
                      className="kg-btn-success min-h-11 px-5 py-2.5 text-sm sm:text-base shrink-0"
                    >
                      <PlayIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>Play Event Quiz</span>
                    </Link>
                  )}
                </div>

                {/* Mandatory Facebook Share & Verification Box */}
                {ev.requireFacebookShare && (
                  <div className="rounded-2xl border-2 border-blue-200 bg-blue-50/60 p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                          <ShareIcon
                            className="h-5 w-5 text-blue-600 shrink-0"
                            aria-hidden="true"
                          />
                          <span>Facebook Share Verification (Required to Win)</span>
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                          Share your unique event link on Facebook with your
                          verification tag, then paste your Facebook post link
                          below.
                        </p>
                      </div>

                      <span
                        className={`text-xs font-extrabold px-3 py-1 rounded-full border ${
                          getShareStatusMeta(myPart.shareStatus).className
                        }`}
                      >
                        {getShareStatusMeta(myPart.shareStatus).label}
                      </span>
                    </div>

                    {myPart.shareStatus === "REJECTED" &&
                      myPart.shareReviewNote && (
                        <div className="rounded-xl bg-rose-50 border-2 border-rose-200 p-3 text-xs sm:text-sm text-rose-900 font-semibold">
                          <strong>Admin feedback:</strong>{" "}
                          {myPart.shareReviewNote}
                        </div>
                      )}

                    {myPart.shareStatus === "VERIFIED" ? (
                      <div className="rounded-xl bg-emerald-100/80 border-2 border-emerald-300 p-3.5 text-sm font-bold text-emerald-950 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2">
                          <CheckCircleIcon
                            className="h-5 w-5 text-emerald-700 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            Your Facebook share is verified! You are eligible
                            for Top 3 rewards once you meet the minimum quiz
                            count.
                          </span>
                        </span>
                        <span className="text-xs font-extrabold bg-white px-2.5 py-1 rounded-full border border-emerald-300">
                          {myPart.referralClicks} friend click
                          {myPart.referralClicks === 1 ? "" : "s"}
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* Step 1: Share personal link on Facebook */}
                        <div className="rounded-xl bg-white border-2 border-blue-100 p-3.5 space-y-2.5">
                          <p className="font-display text-sm font-black text-slate-900">
                            Step 1: Share Your Personal Event Link on Facebook
                          </p>
                          {eventShareImageUrl && (
                            <div className="rounded-xl overflow-hidden border border-blue-200 bg-slate-50 flex flex-col sm:flex-row items-stretch">
                              <div className="w-full sm:w-56 bg-slate-100 flex items-center justify-center shrink-0">
                                <img
                                  src={eventShareImageUrl}
                                  alt={`${ev.title} Facebook preview`}
                                  className="w-full h-auto max-h-40 object-contain block"
                                />
                              </div>
                              <div className="p-2.5 flex flex-col justify-center min-w-0">
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
                                  Facebook Share Picture
                                </span>
                                <p className="font-display text-xs sm:text-sm font-black text-slate-900 truncate">
                                  {ev.title}
                                </p>
                                <p className="text-[11px] text-slate-600 line-clamp-2">
                                  This event picture is attached automatically when you click Share on Facebook.
                                </p>
                              </div>
                            </div>
                          )}
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <code className="flex-1 text-xs bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 text-indigo-900 font-bold break-all">
                              {personalShareUrl}
                            </code>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(personalShareUrl, "personal")
                              }
                              className="kg-btn-soft min-h-9 px-3 py-1.5 text-xs shrink-0"
                            >
                              <ClipboardDocumentIcon
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                              <span>
                                {copiedTarget === "personal"
                                  ? "Copied!"
                                  : "Copy Link"}
                              </span>
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                            <span>
                              Your personal share code:{" "}
                              <strong className="text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                {myPart.shareCode}
                              </strong>
                            </span>
                            <span>
                              Referral visits tracked:{" "}
                              <strong className="text-indigo-700">
                                {myPart.referralClicks}
                              </strong>
                            </span>
                          </div>

                          <div className="pt-1 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleShareOnFacebook(myPart.shareCode)
                              }
                              className="inline-flex items-center justify-center gap-2 min-h-10 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-extrabold text-xs sm:text-sm shadow-sm cursor-pointer transition"
                            >
                              <ShareIcon className="h-4 w-4" aria-hidden="true" />
                              <span>Share on Facebook</span>
                              <ArrowTopRightOnSquareIcon
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(
                                  buildCaptionForShare(myPart.shareCode),
                                  "caption-step"
                                )
                              }
                              className="kg-btn-soft min-h-10 px-3.5 py-2 text-xs sm:text-sm"
                            >
                              <ClipboardDocumentIcon
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                              <span>
                                {copiedTarget === "caption-step"
                                  ? "Caption Copied!"
                                  : "Copy Caption"}
                              </span>
                            </button>
                            {copiedTarget === "fb-caption" ? (
                              <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1">
                                <CheckCircleIcon
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                                Caption copied — paste (Ctrl+V) in Facebook!
                              </span>
                            ) : myPart.fbShareClickedAt ? (
                              <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1">
                                <CheckCircleIcon
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                                Share button opened
                              </span>
                            ) : null}
                          </div>
                        </div>

                        {/* Step 2: Submit Facebook Post Link */}
                        <form
                          onSubmit={handleSubmitShareProof}
                          className="rounded-xl bg-white border-2 border-blue-100 p-3.5 space-y-2.5"
                        >
                          <label
                            htmlFor="fb-post-url-input"
                            className="font-display text-sm font-black text-slate-900 block"
                          >
                            Step 2: Paste Your Public Facebook Post Link to
                            Verify
                          </label>
                          <p className="text-xs text-slate-600">
                            {ev.fbVerificationMode === "AUTO_REFERRAL"
                              ? "Paste your Facebook post URL below. Your entry auto-verifies as soon as 1 friend opens your shared link (or when an admin approves it)."
                              : "After posting publicly on Facebook, copy the post's link and submit it below. Our admin will inspect and verify it quickly."}
                          </p>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              id="fb-post-url-input"
                              type="url"
                              required
                              value={fbPostUrl}
                              onChange={(e) => setFbPostUrl(e.target.value)}
                              placeholder="https://www.facebook.com/yourname/posts/..."
                              className="form-control flex-1 rounded-xl border-2 border-blue-200 px-3 py-2 text-sm"
                            />
                            <button
                              type="submit"
                              disabled={submittingProof}
                              className="kg-btn-primary min-h-10 px-5 py-2 text-xs sm:text-sm shrink-0"
                            >
                              <CheckCircleIcon
                                className="h-4 w-4 shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                {submittingProof
                                  ? "Submitting..."
                                  : myPart.shareStatus === "PENDING_REVIEW"
                                    ? "Update Post Link"
                                    : "Submit for Verification"}
                              </span>
                            </button>
                          </div>
                        </form>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* Live Event Standings Table */}
        <section className="kg-clay-card p-4 sm:p-6 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg sm:text-2xl font-black text-slate-900 flex items-center gap-2">
                <TrophyIcon
                  className="h-6 w-6 text-amber-500 shrink-0"
                  aria-hidden="true"
                />
                <span>Event Leaderboard</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Ranked by <strong>{getRankingModeLabel(ev.rankingMode)}</strong>{" "}
                · Top 3 verified participants win rewards!
              </p>
            </div>
            <button
              type="button"
              onClick={() => loadDetail()}
              className="kg-btn-soft min-h-9 px-3 py-1.5 text-xs"
            >
              <ArrowPathIcon className="h-4 w-4" aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>

          {leaderboard.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-indigo-200 bg-[#F8FAFF] p-7 text-center">
              <p className="font-display text-base sm:text-lg font-extrabold text-slate-800">
                No participants yet — be the first to join!
              </p>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Join this event, share it on Facebook, and take the #1 spot on
                the podium.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b-2 border-indigo-100 text-slate-600 text-[11px] uppercase tracking-wider">
                    <th className="py-2.5 px-2.5 font-extrabold">Rank</th>
                    <th className="py-2.5 px-2.5 font-extrabold">Player</th>
                    <th className="py-2.5 px-2.5 font-extrabold">Points</th>
                    <th className="py-2.5 px-2.5 font-extrabold">Accuracy</th>
                    <th className="py-2.5 px-2.5 font-extrabold">Quizzes</th>
                    <th className="py-2.5 px-2.5 font-extrabold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaderboard.map((row, idx) => (
                    <tr
                      key={`${row.name}-${idx}`}
                      className={
                        row.isCurrentUser
                          ? "bg-amber-50/90 font-bold"
                          : !row.eligible
                            ? "bg-slate-50/60 text-slate-500"
                            : "hover:bg-indigo-50/35"
                      }
                    >
                      <td className="py-2.5 px-2.5 whitespace-nowrap">
                        {row.rank ? (
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full border font-display text-xs font-black ${
                              row.rank === 1
                                ? "bg-amber-100 text-amber-950 border-amber-400"
                                : row.rank === 2
                                  ? "bg-slate-200 text-slate-900 border-slate-400"
                                  : row.rank === 3
                                    ? "bg-orange-100 text-orange-950 border-orange-300"
                                    : "bg-indigo-50 text-indigo-900 border-indigo-200"
                            }`}
                          >
                            {MEDALS[row.rank] || ""} #{row.rank}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-bold">
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 font-display font-extrabold text-slate-900">
                        {row.name}
                        {row.isCurrentUser && (
                          <span className="ml-1.5 text-[10px] bg-indigo-600 text-white px-2 py-0.5 rounded-full">
                            You
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 font-display font-black text-indigo-800 whitespace-nowrap">
                        {row.totalScore} pts
                      </td>
                      <td className="py-2.5 px-2.5 font-bold text-emerald-700 whitespace-nowrap">
                        {row.avgPercentage}%
                      </td>
                      <td className="py-2.5 px-2.5 whitespace-nowrap">
                        {row.quizzesPlayed}
                      </td>
                      <td className="py-2.5 px-2.5">
                        {row.eligible ? (
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-800 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-full whitespace-nowrap">
                            <CheckCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            Verified &amp; Qualified
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-amber-800">
                            {row.ineligibleReason}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default EventDetail;
