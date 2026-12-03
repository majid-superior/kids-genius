import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeftIcon,
  ArrowPathIcon,
  ArrowTopRightOnSquareIcon,
  ArrowUpTrayIcon,
  CalendarDaysIcon,
  CheckBadgeIcon,
  CheckCircleIcon,
  ClipboardDocumentIcon,
  GiftIcon,
  PencilSquareIcon,
  PhotoIcon,
  PlusIcon,
  ShareIcon,
  SparklesIcon,
  TrashIcon,
  TrophyIcon,
  UsersIcon,
  XCircleIcon,
} from "@heroicons/react/24/solid";
import {
  createAdminEvent,
  fetchAdminCategories,
  fetchAdminEventDetail,
  fetchAdminEvents,
  finalizeAdminEventWinners,
  reviewAdminEventParticipantShare,
  setAdminEventStatus,
  setAdminEventWinnerAwarded,
  updateAdminEvent,
} from "../../services/api";
import ModalDialog from "../../components/Modal/ModalDialog";
import {
  buildEventShareUrl,
  buildFacebookEventShareTargetUrl,
  formatEventDateTime,
  getEventShareImageUrl,
  getPhaseBadgeMeta,
  getRankingModeLabel,
  getShareStatusMeta,
  getSiteOrigin,
  prepareEventImageFile,
  slugifyText,
  toDateTimeLocalValue,
} from "../../utils/eventUtils";

function createInitialForm() {
  const now = new Date();
  const start = new Date(now.getTime() + 60 * 60 * 1000);
  const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  return {
    title: "",
    slug: "",
    slugManuallyEdited: false,
    description: "",
    startDate: toDateTimeLocalValue(start),
    endDate: toDateTimeLocalValue(end),
    categoryId: "all",
    rankingMode: "points",
    minQuizzes: 1,
    reward1st: "Gold Genius Trophy + Grand Prize",
    reward2nd: "Silver Genius Medal + Runner-Up Prize",
    reward3rd: "Bronze Genius Medal + 3rd Place Prize",
    requireFacebookShare: true,
    fbVerificationMode: "ADMIN_REVIEW",
    shareImageDataUrl: "",
    shareImageFileName: "",
    existingShareImageUrl: "",
    removeShareImage: false,
  };
}

const RANK_MEDALS = { 1: "🥇", 2: "🥈", 3: "🥉" };

const AdminEvents = () => {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [phaseFilter, setPhaseFilter] = useState("ALL");
  const [banner, setBanner] = useState({ type: "", text: "" });
  const [copiedSlug, setCopiedSlug] = useState("");

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [form, setForm] = useState(() => createInitialForm());
  const [savingForm, setSavingForm] = useState(false);
  const [formError, setFormError] = useState("");
  const [processingImage, setProcessingImage] = useState(false);
  const imageInputRef = useRef(null);

  // Detail View (Participants, FB Share Verification, Winners)
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [shareStatusFilter, setShareStatusFilter] = useState("ALL");
  const [reviewingParticipant, setReviewingParticipant] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [finalizing, setFinalizing] = useState(false);

  const loadEvents = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const [eventsList, catsList] = await Promise.all([
        fetchAdminEvents({ signal }),
        fetchAdminCategories({ signal }),
      ]);
      setEvents(Array.isArray(eventsList) ? eventsList : []);
      setCategories(Array.isArray(catsList) ? catsList : []);
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Could not load events.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  const loadEventDetail = useCallback(async (eventId, signal) => {
    setDetailLoading(true);
    try {
      const data = await fetchAdminEventDetail(eventId, { signal });
      setDetailData(data);
    } catch (err) {
      if (err.name === "AbortError") return;
      setBanner({
        type: "error",
        text: err.message || "Failed to load event details.",
      });
    } finally {
      if (!signal?.aborted) setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadEvents(controller.signal);
    return () => controller.abort();
  }, [loadEvents]);

  useEffect(() => {
    if (!selectedEventId) {
      setDetailData(null);
      return;
    }
    const controller = new AbortController();
    loadEventDetail(selectedEventId, controller.signal);
    return () => controller.abort();
  }, [selectedEventId, loadEventDetail]);

  const handleCopyShareLink = async (ev) => {
    const url = ev.hasShareImage
      ? buildFacebookEventShareTargetUrl(ev.slug, "", ev.shareImageVersion)
      : buildEventShareUrl(ev.slug);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(ev.slug);
      setTimeout(() => setCopiedSlug(""), 2200);
    } catch {
      setBanner({ type: "error", text: `Share link: ${url}` });
    }
  };

  const openCreateModal = () => {
    setEditingEvent(null);
    setForm(createInitialForm());
    setFormError("");
    if (imageInputRef.current) imageInputRef.current.value = "";
    setModalOpen(true);
  };

  const openEditModal = (ev) => {
    setEditingEvent(ev);
    setFormError("");
    if (imageInputRef.current) imageInputRef.current.value = "";
    setForm({
      title: ev.title || "",
      slug: ev.slug || "",
      slugManuallyEdited: true,
      description: ev.description || "",
      startDate: toDateTimeLocalValue(ev.startDate),
      endDate: toDateTimeLocalValue(ev.endDate),
      categoryId: ev.categoryId ? String(ev.categoryId) : "all",
      rankingMode: ev.rankingMode || "points",
      minQuizzes: ev.minQuizzes || 1,
      reward1st: ev.reward1st || "",
      reward2nd: ev.reward2nd || "",
      reward3rd: ev.reward3rd || "",
      requireFacebookShare:
        typeof ev.requireFacebookShare === "boolean"
          ? ev.requireFacebookShare
          : true,
      fbVerificationMode: ev.fbVerificationMode || "ADMIN_REVIEW",
      shareImageDataUrl: "",
      shareImageFileName: ev.shareImageName || "",
      existingShareImageUrl: ev.hasShareImage
        ? getEventShareImageUrl(ev.slug, ev.shareImageVersion)
        : "",
      removeShareImage: false,
    });
    setModalOpen(true);
  };

  const handleEventPictureChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessingImage(true);
    setFormError("");
    try {
      const prepared = await prepareEventImageFile(file);
      setForm((prev) => ({
        ...prev,
        shareImageDataUrl: prepared.dataUrl,
        shareImageFileName: prepared.fileName,
        removeShareImage: false,
      }));
    } catch (err) {
      setFormError(err.message || "Could not process the selected picture.");
      if (imageInputRef.current) imageInputRef.current.value = "";
    } finally {
      setProcessingImage(false);
    }
  };

  const handleRemoveEventPicture = () => {
    setForm((prev) => ({
      ...prev,
      shareImageDataUrl: "",
      shareImageFileName: "",
      removeShareImage: Boolean(prev.existingShareImageUrl),
    }));
    setFormError("");
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setSavingForm(true);
    setFormError("");
    setBanner({ type: "", text: "" });
    try {
      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim() || slugifyText(form.title),
        description: form.description.trim(),
        startDate: new Date(form.startDate).toISOString(),
        endDate: new Date(form.endDate).toISOString(),
        categoryId: form.categoryId === "all" ? null : Number(form.categoryId),
        rankingMode: form.rankingMode,
        minQuizzes: Number(form.minQuizzes) || 1,
        reward1st: form.reward1st.trim(),
        reward2nd: form.reward2nd.trim(),
        reward3rd: form.reward3rd.trim(),
        requireFacebookShare: Boolean(form.requireFacebookShare),
        fbVerificationMode: form.fbVerificationMode,
      };

      if (form.shareImageDataUrl) {
        payload.shareImage = {
          dataUrl: form.shareImageDataUrl,
          fileName: form.shareImageFileName,
        };
      } else if (form.removeShareImage) {
        payload.removeShareImage = true;
      }

      if (editingEvent) {
        await updateAdminEvent(editingEvent.id, payload);
        setBanner({ type: "success", text: `Updated event "${payload.title}".` });
      } else {
        await createAdminEvent(payload);
        setBanner({ type: "success", text: `Created event "${payload.title}"!` });
      }
      setModalOpen(false);
      await loadEvents();
      if (selectedEventId) {
        await loadEventDetail(selectedEventId);
      }
    } catch (err) {
      const msg = err.message || "Could not save event.";
      setFormError(msg);
      setBanner({
        type: "error",
        text: msg,
      });
    } finally {
      setSavingForm(false);
    }
  };

  const handleToggleActive = async (ev) => {
    setBanner({ type: "", text: "" });
    try {
      await setAdminEventStatus(ev.id, !ev.isActive);
      setBanner({
        type: "success",
        text: `Event "${ev.title}" is now ${ev.isActive ? "hidden (inactive)" : "active"}.`,
      });
      await loadEvents();
      if (selectedEventId === ev.id) {
        await loadEventDetail(ev.id);
      }
    } catch (err) {
      setBanner({
        type: "error",
        text: err.message || "Failed to update event status.",
      });
    }
  };

  const handleQuickReviewShare = async (participantId, status, note = "") => {
    if (!selectedEventId) return;
    setSubmittingReview(true);
    setBanner({ type: "", text: "" });
    try {
      await reviewAdminEventParticipantShare(selectedEventId, participantId, {
        status,
        note,
      });
      setReviewingParticipant(null);
      setReviewNote("");
      setBanner({
        type: "success",
        text:
          status === "VERIFIED"
            ? "Participant Facebook share approved and verified!"
            : "Participant Facebook share marked as rejected.",
      });
      await Promise.all([loadEventDetail(selectedEventId), loadEvents()]);
    } catch (err) {
      setBanner({
        type: "error",
        text: err.message || "Failed to update share verification.",
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleFinalizeWinners = async () => {
    if (!selectedEventId) return;
    setFinalizing(true);
    setBanner({ type: "", text: "" });
    try {
      const result = await finalizeAdminEventWinners(selectedEventId);
      setBanner({
        type: "success",
        text: result?.message || "Top 3 winners finalized!",
      });
      await Promise.all([loadEventDetail(selectedEventId), loadEvents()]);
    } catch (err) {
      setBanner({
        type: "error",
        text: err.message || "Could not finalize winners.",
      });
    } finally {
      setFinalizing(false);
    }
  };

  const handleToggleRewardAwarded = async (winner) => {
    if (!selectedEventId) return;
    try {
      await setAdminEventWinnerAwarded(
        selectedEventId,
        winner.id,
        !winner.rewardAwarded
      );
      await Promise.all([loadEventDetail(selectedEventId), loadEvents()]);
    } catch (err) {
      setBanner({
        type: "error",
        text: err.message || "Could not update reward status.",
      });
    }
  };

  // KPI metrics
  const liveCount = events.filter((e) => e.phase === "ACTIVE" && e.isActive).length;
  const upcomingCount = events.filter(
    (e) => e.phase === "UPCOMING" && e.isActive
  ).length;
  const totalPendingShares = events.reduce(
    (sum, e) => sum + (e.pendingShareCount || 0),
    0
  );

  const filteredEvents =
    phaseFilter === "ALL"
      ? events
      : events.filter((e) => e.phase === phaseFilter);

  // ============================================================
  // DETAIL VIEW FOR A SELECTED EVENT
  // ============================================================
  if (selectedEventId) {
    const ev = detailData?.event;
    const participants = detailData?.participants || [];
    const winners = detailData?.winners || [];
    const filteredParticipants =
      shareStatusFilter === "ALL"
        ? participants
        : participants.filter((p) => p.shareStatus === shareStatusFilter);

    const pendingCount = participants.filter(
      (p) => p.shareStatus === "PENDING_REVIEW"
    ).length;

    return (
      <section className="kg-clay-card p-3 sm:p-5 lg:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => {
              setSelectedEventId(null);
              setShareStatusFilter("ALL");
            }}
            className="kg-btn-soft min-h-9 px-3.5 py-1.5 text-xs sm:text-sm"
          >
            <ArrowLeftIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Back to All Events</span>
          </button>

          {ev && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyShareLink(ev)}
                className="kg-btn-soft min-h-9 px-3 py-1.5 text-xs sm:text-sm"
              >
                <ClipboardDocumentIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {copiedSlug === ev.slug ? "Copied Link!" : "Copy Share Link"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => openEditModal(ev)}
                className="kg-btn-soft min-h-9 px-3 py-1.5 text-xs sm:text-sm"
              >
                <PencilSquareIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Edit Event</span>
              </button>
              <button
                type="button"
                onClick={handleFinalizeWinners}
                disabled={finalizing}
                className="kg-btn-cta min-h-9 px-4 py-1.5 text-xs sm:text-sm"
              >
                <TrophyIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {finalizing
                    ? "Finalizing..."
                    : ev.winnersFinalizedAt
                      ? "Recalculate Top 3 Winners"
                      : "Finalize Top 3 Winners"}
                </span>
              </button>
            </div>
          )}
        </div>

        {banner.text && (
          <div
            role="status"
            className={`rounded-xl px-3.5 py-2.5 text-sm font-bold border-2 ${
              banner.type === "success"
                ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                : "bg-rose-50 border-rose-300 text-rose-800"
            }`}
          >
            {banner.text}
          </div>
        )}

        {detailLoading || !ev ? (
          <div className="py-12 flex flex-col items-center">
            <progress
              aria-label="Loading event details"
              className="loading-spinner mb-3"
            />
            <p className="font-display font-bold text-slate-700">
              Loading event participants &amp; standings...
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Event Summary Header */}
            <div className="rounded-2xl border-2 border-indigo-100 bg-[#F8FAFF] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${
                        getPhaseBadgeMeta(ev.phase).className
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          getPhaseBadgeMeta(ev.phase).dotClass
                        }`}
                      />
                      {getPhaseBadgeMeta(ev.phase).label}
                    </span>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-200">
                      {ev.category
                        ? `${ev.category.icon || "📚"} ${ev.category.name}`
                        : "🎲 All Topics"}
                    </span>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200">
                      {getRankingModeLabel(ev.rankingMode)} · Min {ev.minQuizzes}{" "}
                      quiz{ev.minQuizzes === 1 ? "" : "zes"}
                    </span>
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-black text-slate-900">
                    {ev.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    {formatEventDateTime(ev.startDate)} →{" "}
                    {formatEventDateTime(ev.endDate)}
                  </p>
                </div>

                {ev.hasShareImage && (
                  <div className="shrink-0">
                    <img
                      src={getEventShareImageUrl(ev.slug, ev.shareImageVersion)}
                      alt={`${ev.title} Facebook share picture`}
                      className="max-h-24 w-auto max-w-52 object-contain rounded-xl border-2 border-indigo-200 shadow-xs bg-slate-100"
                    />
                  </div>
                )}

                <div className="flex flex-wrap gap-2 text-xs font-bold">
                  <div className="rounded-xl bg-white border border-indigo-100 px-3 py-2 text-center">
                    <p className="text-slate-500">Participants</p>
                    <p className="font-display text-lg font-black text-slate-900">
                      {ev.participantCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white border border-emerald-200 px-3 py-2 text-center">
                    <p className="text-slate-500">Prize Eligible</p>
                    <p className="font-display text-lg font-black text-emerald-700">
                      {ev.eligibleCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white border border-amber-200 px-3 py-2 text-center">
                    <p className="text-slate-500">Pending FB Review</p>
                    <p className="font-display text-lg font-black text-amber-700">
                      {pendingCount}
                    </p>
                  </div>
                </div>
              </div>

              {/* Configured Top 3 Rewards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-indigo-100">
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                  <p className="text-[11px] font-extrabold uppercase text-amber-800">
                    🥇 1st Place Reward
                  </p>
                  <p className="font-display text-sm font-black text-slate-900 mt-0.5">
                    {ev.reward1st}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-100 border border-slate-300 p-3">
                  <p className="text-[11px] font-extrabold uppercase text-slate-700">
                    🥈 2nd Place Reward
                  </p>
                  <p className="font-display text-sm font-black text-slate-900 mt-0.5">
                    {ev.reward2nd}
                  </p>
                </div>
                <div className="rounded-xl bg-orange-50 border border-orange-200 p-3">
                  <p className="text-[11px] font-extrabold uppercase text-orange-800">
                    🥉 3rd Place Reward
                  </p>
                  <p className="font-display text-sm font-black text-slate-900 mt-0.5">
                    {ev.reward3rd}
                  </p>
                </div>
              </div>
            </div>

            {/* Finalized Winners Section */}
            <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/50 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TrophyIcon className="h-5 w-5 text-amber-600" aria-hidden="true" />
                  <h3 className="font-display text-base sm:text-lg font-black text-slate-900">
                    Finalized Top 3 Winners
                  </h3>
                </div>
                {ev.winnersFinalizedAt ? (
                  <span className="text-xs font-bold text-emerald-800 bg-emerald-100 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    Finalized {formatEventDateTime(ev.winnersFinalizedAt)}
                  </span>
                ) : (
                  <span className="text-xs font-bold text-amber-900 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full">
                    Not finalized yet — click &quot;Finalize Top 3 Winners&quot; when ready
                  </span>
                )}
              </div>

              {winners.length === 0 ? (
                <p className="text-xs sm:text-sm text-slate-600">
                  No winners have been finalized yet. Verify participants&apos;
                  Facebook shares below and click{" "}
                  <strong>Finalize Top 3 Winners</strong> to lock in official
                  winners and display them on the public Events page.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {winners.map((w) => (
                    <div
                      key={w.id}
                      className="rounded-xl bg-white border-2 border-amber-200 p-3.5 space-y-2 shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-base font-black text-slate-900">
                          {RANK_MEDALS[w.rank] || `#${w.rank}`} #{w.rank}{" "}
                          {w.userName}
                        </span>
                        <span
                          className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full border ${
                            w.rewardAwarded
                              ? "bg-emerald-100 text-emerald-900 border-emerald-300"
                              : "bg-amber-100 text-amber-900 border-amber-300"
                          }`}
                        >
                          {w.rewardAwarded ? "Awarded" : "Pending"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {w.userEmail}
                      </p>
                      <p className="text-xs font-bold text-indigo-800 bg-indigo-50 rounded-lg px-2.5 py-1.5 border border-indigo-100">
                        <GiftIcon
                          className="h-3.5 w-3.5 inline mr-1 -mt-0.5"
                          aria-hidden="true"
                        />
                        {w.reward}
                      </p>
                      <p className="text-xs text-slate-600">
                        <strong>{w.totalScore}</strong> pts ·{" "}
                        <strong>{w.avgPercentage}%</strong> accuracy ·{" "}
                        <strong>{w.quizzesPlayed}</strong> quiz
                        {w.quizzesPlayed === 1 ? "" : "zes"}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleToggleRewardAwarded(w)}
                        className={`w-full min-h-9 px-3 py-1.5 rounded-xl text-xs font-display font-extrabold border-2 transition cursor-pointer ${
                          w.rewardAwarded
                            ? "bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200"
                            : "bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700"
                        }`}
                      >
                        {w.rewardAwarded
                          ? "Mark Reward Pending"
                          : "Mark Reward Awarded ✓"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Participants & Facebook Share Verification Table */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                    <UsersIcon className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                    <span>
                      Participants &amp; Facebook Share Verification (
                      {participants.length})
                    </span>
                  </h3>
                  <p className="text-xs text-slate-600">
                    Verification mode:{" "}
                    <strong>
                      {ev.requireFacebookShare
                        ? ev.fbVerificationMode === "AUTO_REFERRAL"
                          ? "Auto-verify on referral click (Admin can override)"
                          : "Admin Review Required"
                        : "Facebook share optional"}
                    </strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "ALL", label: "All" },
                    { id: "PENDING_REVIEW", label: `Pending (${pendingCount})` },
                    { id: "VERIFIED", label: "Verified" },
                    { id: "NOT_SUBMITTED", label: "Not Shared" },
                    { id: "REJECTED", label: "Rejected" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setShareStatusFilter(tab.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-display font-extrabold border transition cursor-pointer ${
                        shareStatusFilter === tab.id
                          ? "bg-indigo-600 text-white border-indigo-700"
                          : "bg-white text-slate-700 border-indigo-200 hover:bg-indigo-50"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredParticipants.length === 0 ? (
                <div className="rounded-xl border-2 border-dashed border-indigo-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
                  No participants match this filter yet.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border-2 border-indigo-100">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-indigo-50/80 border-b-2 border-indigo-100 text-slate-600 text-[11px] uppercase tracking-wider">
                        <th className="py-2.5 px-3 font-extrabold">Rank</th>
                        <th className="py-2.5 px-3 font-extrabold">Participant</th>
                        <th className="py-2.5 px-3 font-extrabold">Event Score</th>
                        <th className="py-2.5 px-3 font-extrabold">
                          Facebook Share Proof
                        </th>
                        <th className="py-2.5 px-3 font-extrabold text-right">
                          Verification Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {filteredParticipants.map((p) => {
                        const shareMeta = getShareStatusMeta(p.shareStatus);
                        return (
                          <tr
                            key={p.participantId}
                            className="hover:bg-indigo-50/30 align-top"
                          >
                            <td className="py-3 px-3 whitespace-nowrap">
                              {p.rank ? (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-950 font-display font-black text-xs">
                                  {RANK_MEDALS[p.rank] || ""} #{p.rank}
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 font-bold text-[11px]">
                                  Unqualified
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <p className="font-display font-extrabold text-slate-900">
                                {p.name}
                              </p>
                              <p className="text-xs text-slate-500">{p.email}</p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                Code:{" "}
                                <code className="bg-slate-100 px-1.5 py-0.5 rounded font-bold text-indigo-800">
                                  #KidsGenius-{p.shareCode}
                                </code>
                              </p>
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <p className="font-display font-black text-indigo-800">
                                {p.totalScore} pts ({p.avgPercentage}%)
                              </p>
                              <p className="text-xs text-slate-600">
                                {p.quizzesPlayed} quiz
                                {p.quizzesPlayed === 1 ? "" : "zes"} played
                              </p>
                              {!p.eligible && p.ineligibleReason && (
                                <p className="text-[11px] text-amber-800 font-semibold mt-0.5">
                                  {p.ineligibleReason}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-3 space-y-1">
                              <span
                                className={`inline-flex items-center text-[11px] font-extrabold px-2 py-0.5 rounded-full border ${shareMeta.className}`}
                              >
                                {shareMeta.label}
                              </span>
                              <p className="text-xs text-slate-600">
                                Referral visits:{" "}
                                <strong className="text-indigo-700">
                                  {p.referralClicks}
                                </strong>
                                {p.fbShareClickedAt && (
                                  <span className="text-slate-400">
                                    {" "}
                                    · Shared btn clicked
                                  </span>
                                )}
                              </p>
                              {p.fbPostUrl ? (
                                <a
                                  href={p.fbPostUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline break-all"
                                >
                                  <span>Inspect Facebook Post</span>
                                  <ArrowTopRightOnSquareIcon
                                    className="h-3.5 w-3.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                </a>
                              ) : (
                                <p className="text-[11px] text-slate-400">
                                  No Facebook post URL submitted yet
                                </p>
                              )}
                              {p.shareReviewNote && (
                                <p className="text-[11px] text-slate-600 italic">
                                  Note: {p.shareReviewNote}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-3 text-right whitespace-nowrap">
                              <div className="inline-flex flex-wrap justify-end gap-1.5">
                                {p.shareStatus !== "VERIFIED" && (
                                  <button
                                    type="button"
                                    disabled={submittingReview}
                                    onClick={() =>
                                      handleQuickReviewShare(
                                        p.participantId,
                                        "VERIFIED",
                                        "Verified by admin"
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                                  >
                                    <CheckCircleIcon
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>Verify</span>
                                  </button>
                                )}
                                {p.shareStatus !== "REJECTED" && (
                                  <button
                                    type="button"
                                    disabled={submittingReview}
                                    onClick={() => {
                                      setReviewingParticipant(p);
                                      setReviewNote(p.shareReviewNote || "");
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 border border-rose-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                                  >
                                    <XCircleIcon
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>Reject</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Rejection Note Modal */}
        <ModalDialog
          open={Boolean(reviewingParticipant)}
          onClose={() => setReviewingParticipant(null)}
          title="Reject Facebook Share Proof"
          maxWidthClass="max-w-md"
        >
          {reviewingParticipant && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleQuickReviewShare(
                  reviewingParticipant.participantId,
                  "REJECTED",
                  reviewNote.trim() ||
                    "Could not verify public Facebook post with event link. Please share publicly and resubmit."
                );
              }}
              className="space-y-4"
            >
              <p className="text-sm text-slate-600">
                Let <strong>{reviewingParticipant.name}</strong> know why their
                Facebook share could not be verified so they can resubmit.
              </p>
              <div>
                <label
                  htmlFor="reject-note-input"
                  className="block text-sm font-bold text-slate-800 mb-1"
                >
                  Reason / Feedback
                </label>
                <textarea
                  id="reject-note-input"
                  rows={3}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="e.g., Post is private or missing the event link and #KidsGenius verification tag."
                  className="form-control w-full rounded-xl border-2 border-indigo-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewingParticipant(null)}
                  className="kg-btn-soft px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-display font-extrabold text-sm cursor-pointer disabled:opacity-50"
                >
                  {submittingReview ? "Updating..." : "Reject Share"}
                </button>
              </div>
            </form>
          )}
        </ModalDialog>

        {/* Reuse Create/Edit Modal inside detail view too */}
        {renderEventFormModal()}
      </section>
    );
  }

  function renderEventFormModal() {
    const activePreviewUrl =
      form.shareImageDataUrl ||
      (!form.removeShareImage ? form.existingShareImageUrl : "");
    const previewDomain = getSiteOrigin().replace(/^https?:\/\//, "");

    return (
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEvent ? "Edit Event" : "Create New Event"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmitForm} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border-2 border-rose-300 px-3.5 py-2 text-xs sm:text-sm font-bold text-rose-800"
            >
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="event-title-input"
                className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1"
              >
                Event Title *
              </label>
              <input
                id="event-title-input"
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={form.title}
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    title: nextTitle,
                    slug: prev.slugManuallyEdited
                      ? prev.slug
                      : slugifyText(nextTitle),
                  }));
                }}
                placeholder="e.g., Winter Genius Championship 2026"
                className="form-control w-full rounded-xl border-2 border-indigo-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="event-slug-input"
                className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1"
              >
                Share Link Slug *
              </label>
              <input
                id="event-slug-input"
                type="text"
                required
                value={form.slug}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    slug: slugifyText(e.target.value),
                    slugManuallyEdited: true,
                  }))
                }
                placeholder="winter-genius-2026"
                className="form-control w-full rounded-xl border-2 border-indigo-200 px-3 py-2 text-sm"
              />
              <p className="text-[11px] text-slate-500 mt-1 truncate">
                Link: /events/{form.slug || "your-event-slug"}
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="event-desc-input"
              className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1"
            >
              Event Description &amp; Rules *
            </label>
            <textarea
              id="event-desc-input"
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Explain how kids can compete, play quizzes during the event window, share on Facebook, and win top 3 rewards!"
              className="form-control w-full rounded-xl border-2 border-indigo-200 px-3 py-2 text-sm"
            />
          </div>

          {/* Event Picture Upload (Used for Facebook Link Share) */}
          <div className="rounded-xl border-2 border-indigo-200 bg-[#F8FAFF] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label
                  htmlFor="event-share-image-input"
                  className="font-display text-xs sm:text-sm font-black text-slate-900 flex items-center gap-1.5"
                >
                  <PhotoIcon className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  <span>Event Picture (Facebook Share Preview)</span>
                </label>
                <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">
                  Shown automatically as the preview image when learners click{" "}
                  <strong>Share on Facebook</strong>. Recommended: 1200 × 630 px
                  (JPG, PNG, WebP, or GIF, max 3 MB).
                </p>
              </div>
            </div>

            <input
              ref={imageInputRef}
              id="event-share-image-input"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleEventPictureChange}
              className="sr-only"
            />

            {activePreviewUrl ? (
              <div className="space-y-2.5">
                {/* Facebook Link Card Preview */}
                <div className="rounded-xl overflow-hidden border-2 border-blue-200 bg-white shadow-xs">
                  <div className="w-full bg-slate-100 overflow-hidden flex items-center justify-center">
                    <img
                      src={activePreviewUrl}
                      alt="Event Facebook share preview"
                      className="w-full h-auto max-h-64 object-contain mx-auto block"
                    />
                  </div>
                  <div className="px-3 py-2 bg-slate-50 border-t border-slate-200">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
                      {previewDomain} · Facebook Link Preview
                    </p>
                    <p className="font-display text-xs sm:text-sm font-black text-slate-900 truncate">
                      {form.title.trim() || "Your Event Title"} — Kids Genius Quiz Event
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600 truncate max-w-xs">
                    {form.shareImageFileName || "Uploaded event picture"}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={processingImage}
                      onClick={() => imageInputRef.current?.click()}
                      className="kg-btn-soft min-h-8 px-3 py-1 text-xs"
                    >
                      <ArrowUpTrayIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{processingImage ? "Processing..." : "Change Picture"}</span>
                    </button>
                    <button
                      type="button"
                      disabled={processingImage}
                      onClick={handleRemoveEventPicture}
                      className="inline-flex items-center gap-1 min-h-8 px-3 py-1 rounded-xl border-2 border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-display text-xs font-extrabold cursor-pointer transition"
                    >
                      <TrashIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={processingImage}
                onClick={() => imageInputRef.current?.click()}
                className="w-full rounded-xl border-2 border-dashed border-indigo-300 bg-white hover:bg-indigo-50/70 px-4 py-5 text-center transition cursor-pointer flex flex-col items-center justify-center gap-1.5"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                  <ArrowUpTrayIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-display text-sm font-extrabold text-indigo-900">
                  {processingImage
                    ? "Processing picture..."
                    : "Click to Upload Event Picture"}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  JPG, PNG, WebP, or GIF · Ideal size 1200 × 630 px for Facebook
                </span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="event-start-input"
                className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1"
              >
                Start Date &amp; Time *
              </label>
              <input
                id="event-start-input"
                type="datetime-local"
                required
                value={form.startDate}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, startDate: e.target.value }))
                }
                className="form-control w-full rounded-xl border-2 border-indigo-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="event-end-input"
                className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1"
              >
                End Date &amp; Time *
              </label>
              <input
                id="event-end-input"
                type="datetime-local"
                required
                value={form.endDate}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, endDate: e.target.value }))
                }
                className="form-control w-full rounded-xl border-2 border-indigo-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="event-topic-select"
                className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1"
              >
                Quiz Topic
              </label>
              <select
                id="event-topic-select"
                value={form.categoryId}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, categoryId: e.target.value }))
                }
                className="form-control w-full rounded-xl border-2 border-indigo-200 px-3 py-2 text-sm bg-white"
              >
                <option value="all">🎲 All Topics</option>
                {categories
                  .filter((c) => c.isActive)
                  .map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.icon || "📚"} {c.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="event-ranking-select"
                className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1"
              >
                Ranking Rule
              </label>
              <select
                id="event-ranking-select"
                value={form.rankingMode}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, rankingMode: e.target.value }))
                }
                className="form-control w-full rounded-xl border-2 border-indigo-200 px-3 py-2 text-sm bg-white"
              >
                <option value="points">Most Points</option>
                <option value="accuracy">Best Accuracy %</option>
                <option value="rating">Smart Genius Rating</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="event-min-quizzes"
                className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1"
              >
                Min Quizzes
              </label>
              <input
                id="event-min-quizzes"
                type="number"
                min={1}
                max={50}
                value={form.minQuizzes}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    minQuizzes: Number(e.target.value),
                  }))
                }
                className="form-control w-full rounded-xl border-2 border-indigo-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Top 3 Rewards Configuration */}
          <div className="rounded-xl border-2 border-amber-200 bg-amber-50/70 p-3.5 space-y-3">
            <h3 className="font-display text-sm sm:text-base font-black text-slate-900 flex items-center gap-1.5">
              <GiftIcon className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <span>Top 3 Winner Rewards *</span>
            </h3>
            <div className="grid grid-cols-1 gap-2.5">
              <div>
                <label
                  htmlFor="reward-1st"
                  className="block text-xs font-extrabold text-amber-900 mb-1"
                >
                  🥇 1st Place Reward
                </label>
                <input
                  id="reward-1st"
                  type="text"
                  required
                  maxLength={160}
                  value={form.reward1st}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, reward1st: e.target.value }))
                  }
                  placeholder="e.g., Rs. 5,000 + Gold Champion Certificate"
                  className="form-control w-full rounded-xl border-2 border-amber-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="reward-2nd"
                  className="block text-xs font-extrabold text-slate-700 mb-1"
                >
                  🥈 2nd Place Reward
                </label>
                <input
                  id="reward-2nd"
                  type="text"
                  required
                  maxLength={160}
                  value={form.reward2nd}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, reward2nd: e.target.value }))
                  }
                  placeholder="e.g., Rs. 3,000 + Silver Medal"
                  className="form-control w-full rounded-xl border-2 border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="reward-3rd"
                  className="block text-xs font-extrabold text-orange-900 mb-1"
                >
                  🥉 3rd Place Reward
                </label>
                <input
                  id="reward-3rd"
                  type="text"
                  required
                  maxLength={160}
                  value={form.reward3rd}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, reward3rd: e.target.value }))
                  }
                  placeholder="e.g., Rs. 1,500 + Bronze Medal"
                  className="form-control w-full rounded-xl border-2 border-orange-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Facebook Share Verification Configuration */}
          <div className="rounded-xl border-2 border-blue-200 bg-blue-50/60 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-display text-sm sm:text-base font-black text-slate-900 flex items-center gap-1.5">
                  <ShareIcon className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  <span>Require Facebook Share Verification</span>
                </p>
                <p className="text-xs text-slate-600">
                  Participants must share the event link on Facebook and verify
                  it to qualify for Top 3 rewards.
                </p>
              </div>
              <input
                type="checkbox"
                aria-label="Require Facebook share verification"
                checked={form.requireFacebookShare}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    requireFacebookShare: e.target.checked,
                  }))
                }
                className="h-5 w-5 accent-blue-600 cursor-pointer shrink-0"
              />
            </div>

            {form.requireFacebookShare && (
              <div>
                <label
                  htmlFor="fb-verification-mode"
                  className="block text-xs font-extrabold text-slate-800 mb-1"
                >
                  Verification Mechanism
                </label>
                <select
                  id="fb-verification-mode"
                  value={form.fbVerificationMode}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      fbVerificationMode: e.target.value,
                    }))
                  }
                  className="form-control w-full rounded-xl border-2 border-blue-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="ADMIN_REVIEW">
                    Admin Review — User submits FB post URL &amp; Admin approves
                  </option>
                  <option value="AUTO_REFERRAL">
                    Auto-Verify via Referral Link — Auto-verifies when FB post URL
                    is submitted &amp; 1+ friend clicks their share link
                  </option>
                </select>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="kg-btn-soft px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingForm}
              className="kg-btn-cta px-5 py-2 text-sm sm:text-base"
            >
              <CheckCircleIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {savingForm
                  ? "Saving..."
                  : editingEvent
                    ? "Save Changes"
                    : "Create Event"}
              </span>
            </button>
          </div>
        </form>
      </ModalDialog>
    );
  }

  // ============================================================
  // MAIN EVENTS LIST VIEW
  // ============================================================
  return (
    <section className="kg-clay-card p-3 sm:p-5 lg:p-6 space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-2.5 sm:gap-3">
          <div className="inline-flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 border border-amber-200">
            <CalendarDaysIcon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-2xl font-black text-slate-900">
              Events &amp; Rewards Manager
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Schedule quiz events with start/end dates, configure Top 3 prizes,
              verify Facebook shares, and announce official winners.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="kg-btn-cta min-h-10 sm:min-h-11 px-4 sm:px-5 py-2 text-xs sm:text-sm whitespace-nowrap self-start sm:self-auto"
        >
          <PlusIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
          <span>Create Event</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="rounded-xl bg-[#F8FAFF] border-2 border-indigo-100 p-3">
          <p className="text-[11px] font-bold uppercase text-slate-500">
            Total Events
          </p>
          <p className="font-display text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
            {events.length}
          </p>
        </div>
        <div className="rounded-xl bg-emerald-50/80 border-2 border-emerald-200 p-3">
          <p className="text-[11px] font-bold uppercase text-emerald-700">
            Live Now
          </p>
          <p className="font-display text-xl sm:text-2xl font-black text-emerald-800 mt-0.5">
            {liveCount}
          </p>
        </div>
        <div className="rounded-xl bg-amber-50/80 border-2 border-amber-200 p-3">
          <p className="text-[11px] font-bold uppercase text-amber-800">
            Upcoming
          </p>
          <p className="font-display text-xl sm:text-2xl font-black text-amber-900 mt-0.5">
            {upcomingCount}
          </p>
        </div>
        <div className="rounded-xl bg-blue-50/80 border-2 border-blue-200 p-3">
          <p className="text-[11px] font-bold uppercase text-blue-800">
            Pending FB Shares
          </p>
          <p className="font-display text-xl sm:text-2xl font-black text-blue-900 mt-0.5">
            {totalPendingShares}
          </p>
        </div>
      </div>

      {banner.text && (
        <div
          role="status"
          className={`rounded-xl px-3.5 py-2.5 text-sm font-bold border-2 ${
            banner.type === "success"
              ? "bg-emerald-50 border-emerald-300 text-emerald-900"
              : "bg-rose-50 border-rose-300 text-rose-800"
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Phase Filter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: "ALL", label: "All Events" },
          { id: "ACTIVE", label: "Live Now" },
          { id: "UPCOMING", label: "Upcoming" },
          { id: "ENDED", label: "Ended" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPhaseFilter(tab.id)}
            className={`px-3 py-1.5 rounded-xl font-display text-xs sm:text-sm font-extrabold border-2 transition cursor-pointer ${
              phaseFilter === tab.id
                ? "bg-indigo-600 text-white border-indigo-700"
                : "bg-white text-slate-700 border-indigo-100 hover:bg-indigo-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-10 flex flex-col items-center">
          <progress aria-label="Loading events" className="loading-spinner mb-3" />
          <p className="font-display font-bold text-slate-700">
            Loading events...
          </p>
        </div>
      ) : error ? (
        <div className="py-8 text-center">
          <p className="text-rose-700 font-bold mb-3">{error}</p>
          <button
            type="button"
            onClick={() => loadEvents()}
            className="kg-btn-cta px-5 py-2 text-sm"
          >
            <ArrowPathIcon className="h-4 w-4" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-indigo-200 bg-[#F8FAFF] p-8 text-center space-y-3">
          <SparklesIcon
            className="h-10 w-10 text-indigo-400 mx-auto"
            aria-hidden="true"
          />
          <h3 className="font-display text-lg font-extrabold text-slate-900">
            No events found
          </h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Create your first quiz event with start &amp; end dates, Top 3
            rewards, and a shareable event link.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="kg-btn-cta px-5 py-2 text-sm"
          >
            <PlusIcon className="h-4 w-4" aria-hidden="true" />
            <span>Create First Event</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredEvents.map((ev) => {
            const phaseMeta = getPhaseBadgeMeta(ev.phase);
            return (
              <article
                key={ev.id}
                className={`rounded-2xl border-2 p-4 sm:p-5 transition ${
                  ev.isActive
                    ? "bg-white border-indigo-100 hover:border-indigo-300"
                    : "bg-slate-50 border-slate-200 opacity-75"
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  {ev.hasShareImage && (
                    <div className="shrink-0 lg:w-52">
                      <img
                        src={getEventShareImageUrl(ev.slug, ev.shareImageVersion)}
                        alt={`${ev.title} picture`}
                        className="w-full h-auto max-h-40 lg:max-h-32 object-contain rounded-xl border-2 border-indigo-100 bg-slate-100 block"
                      />
                    </div>
                  )}

                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${phaseMeta.className}`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${phaseMeta.dotClass}`}
                        />
                        {phaseMeta.label}
                      </span>
                      {!ev.isActive && (
                        <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                          Hidden
                        </span>
                      )}
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200">
                        {ev.category
                          ? `${ev.category.icon || "📚"} ${ev.category.name}`
                          : "🎲 All Topics"}
                      </span>
                      {ev.pendingShareCount > 0 && (
                        <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-950 border border-amber-300">
                          {ev.pendingShareCount} FB share
                          {ev.pendingShareCount === 1 ? "" : "s"} pending review
                        </span>
                      )}
                      {ev.winnersFinalizedAt && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300">
                          <CheckBadgeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          Winners Finalized
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-lg sm:text-xl font-black text-slate-900">
                      {ev.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-600 line-clamp-2">
                      {ev.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-600">
                      <span>
                        <strong>Start:</strong> {formatEventDateTime(ev.startDate)}
                      </span>
                      <span>
                        <strong>End:</strong> {formatEventDateTime(ev.endDate)}
                      </span>
                      <span>
                        <strong>Participants:</strong> {ev.participantCount} (
                        {ev.verifiedShareCount} verified)
                      </span>
                    </div>

                    {/* Top 3 Rewards Preview */}
                    <div className="flex flex-wrap gap-1.5 pt-1 text-xs font-bold">
                      <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-950">
                        🥇 {ev.reward1st}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-800">
                        🥈 {ev.reward2nd}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-orange-950">
                        🥉 {ev.reward3rd}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap lg:flex-col gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedEventId(ev.id)}
                      className="kg-btn-primary min-h-9 px-3.5 py-1.5 text-xs sm:text-sm"
                    >
                      <UsersIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Participants &amp; Winners</span>
                    </button>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyShareLink(ev)}
                        className="kg-btn-soft min-h-9 px-3 py-1.5 text-xs"
                      >
                        <ClipboardDocumentIcon
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {copiedSlug === ev.slug ? "Copied!" : "Share Link"}
                        </span>
                      </button>

                      <Link
                        to={`/events/${ev.slug}`}
                        className="kg-btn-soft min-h-9 px-3 py-1.5 text-xs"
                      >
                        <ArrowTopRightOnSquareIcon
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>View</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => openEditModal(ev)}
                        className="kg-btn-soft min-h-9 px-3 py-1.5 text-xs"
                      >
                        <PencilSquareIcon
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleActive(ev)}
                        className={`min-h-9 px-3 py-1.5 rounded-xl border-2 font-display text-xs font-extrabold cursor-pointer ${
                          ev.isActive
                            ? "bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100"
                            : "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                        }`}
                      >
                        {ev.isActive ? "Hide" : "Activate"}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {renderEventFormModal()}
    </section>
  );
};

export default AdminEvents;
