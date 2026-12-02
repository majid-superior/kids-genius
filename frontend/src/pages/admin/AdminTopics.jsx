import { useState, useEffect, useCallback } from "react";
import { ArrowPathIcon, PlusIcon } from "@heroicons/react/24/solid";
import {
  fetchAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  setAdminCategoryStatus,
} from "../../services/api";
import ModalDialog from "../../components/Modal/ModalDialog";

const EMOJI_PRESETS = ["🚀", "🐾", "🌍", "🇵🇰", "🔢", "🎨", "🏛️", "⚽", "💻", "🌿", "🎵", "📚"];

const AdminTopics = () => {
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState({ type: "", text: "" });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [icon, setIcon] = useState("📚");
  const [saving, setSaving] = useState(false);

  const loadTopics = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAdminCategories({ signal });
      setTopics(Array.isArray(res) ? res : []);
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Failed to load quiz topics.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadTopics(controller.signal);
    return () => controller.abort();
  }, [loadTopics]);

  const openAddModal = () => {
    setEditingTopic(null);
    setName("");
    setSlug("");
    setIcon("🚀");
    setModalOpen(true);
  };

  const openEditModal = (topic) => {
    setEditingTopic(topic);
    setName(topic.name);
    setSlug(topic.slug);
    setIcon(topic.icon || "📚");
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setBanner({ type: "", text: "" });

    try {
      if (editingTopic) {
        await updateAdminCategory(editingTopic.id, {
          name: name.trim(),
          slug: slug.trim() || undefined,
          icon: icon.trim() || "📚",
        });
        setBanner({
          type: "success",
          text: `Topic "${name.trim()}" updated successfully.`,
        });
      } else {
        await createAdminCategory({
          name: name.trim(),
          slug: slug.trim() || undefined,
          icon: icon.trim() || "📚",
        });
        setBanner({
          type: "success",
          text: `New topic "${name.trim()}" added successfully.`,
        });
      }
      setModalOpen(false);
      await loadTopics();
    } catch (err) {
      setBanner({
        type: "error",
        text: err.message || "Could not save topic.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (topic) => {
    setBanner({ type: "", text: "" });
    try {
      const updated = await setAdminCategoryStatus(topic.id, !topic.isActive);
      setTopics((prev) =>
        prev.map((item) =>
          item.id === topic.id ? { ...item, isActive: updated.isActive } : item
        )
      );
      setBanner({
        type: "success",
        text: `Topic "${topic.name}" is now ${
          updated.isActive
            ? "Active (visible to learners)"
            : "Deactivated (hidden from quizzes)"
        }.`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: err.message || "Could not update topic status.",
      });
    }
  };

  return (
    <section className="kg-clay-card p-3 sm:p-5 space-y-3.5 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4">
        <div>
          <h2 className="font-display text-lg sm:text-2xl font-black text-slate-900">
            Quiz Topics ({topics.length})
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Add or update quiz categories. Deleting works strictly as{" "}
            <strong>Active / Deactive</strong> so historical data is never lost.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="kg-btn-cta min-h-10 sm:min-h-11 px-4 py-2 text-xs sm:text-sm shrink-0 self-start sm:self-auto whitespace-nowrap"
        >
          <PlusIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
          <span>Add Quiz Topic</span>
        </button>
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

      {loading ? (
        <div className="py-8 flex flex-col items-center">
          <progress aria-label="Loading topics" className="loading-spinner mb-3" />
          <p className="font-display text-base sm:text-lg font-bold text-slate-700">
            Loading quiz topics...
          </p>
        </div>
      ) : error ? (
        <div className="py-6 text-center">
          <p className="text-rose-700 font-bold text-base sm:text-lg mb-3">{error}</p>
          <button
            type="button"
            onClick={() => loadTopics()}
            className="kg-btn-cta min-h-10 px-5 py-2 text-sm sm:text-base"
          >
            <ArrowPathIcon className="h-4 w-4" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-4">
          {topics.map((topic) => (
            <div
              key={topic.id}
              className={`rounded-xl sm:rounded-2xl border-2 p-3.5 sm:p-4 flex flex-col justify-between transition ${
                topic.isActive
                  ? "border-indigo-200 bg-[#F8FAFF]"
                  : "border-slate-300 bg-slate-100 opacity-85"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-white border border-indigo-100 text-2xl shadow-xs"
                    >
                      {topic.icon || "📚"}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 truncate">
                        {topic.name}
                      </h3>
                      <p className="text-[11px] sm:text-xs font-mono text-slate-500 truncate">
                        /{topic.slug}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full border shrink-0 ${
                      topic.isActive
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-rose-50 text-rose-800 border-rose-200"
                    }`}
                  >
                    {topic.isActive ? "Active" : "Deactivated"}
                  </span>
                </div>

                <div className="flex justify-between text-xs sm:text-sm text-slate-700 mt-2.5 pt-2.5 border-t border-indigo-100">
                  <span>
                    Questions: <strong>{topic.activeQuestions}</strong>/
                    {topic.totalQuestions}
                  </span>
                  <span>
                    Plays: <strong>{topic.attemptsCount}</strong>
                  </span>
                </div>
              </div>

              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => openEditModal(topic)}
                  className="flex-1 py-1.5 px-2.5 rounded-lg sm:rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-slate-900 font-bold text-xs sm:text-sm transition cursor-pointer"
                >
                  Edit Topic
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleStatus(topic)}
                  className={`flex-1 py-1.5 px-2.5 rounded-lg sm:rounded-xl font-bold text-xs sm:text-sm transition cursor-pointer ${
                    topic.isActive
                      ? "bg-rose-100 hover:bg-rose-200 text-rose-800"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white"
                  }`}
                >
                  {topic.isActive ? "Deactivate" : "Activate"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTopic ? "Update Quiz Topic" : "Add New Quiz Topic"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="topic-name"
              className="block font-display text-sm font-extrabold text-slate-800 mb-1"
            >
              Topic Name <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <input
              id="topic-name"
              name="name"
              type="text"
              minLength={2}
              maxLength={60}
              required
              autoFocus
              placeholder="e.g., Space & Planets"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3.5 py-2.5 text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="topic-slug"
              className="block font-display text-sm font-extrabold text-slate-800 mb-0.5"
            >
              URL Slug (optional)
            </label>
            <span className="block text-xs text-slate-500 mb-1">
              Leave blank to generate automatically from the topic name.
            </span>
            <input
              id="topic-slug"
              name="slug"
              type="text"
              spellCheck={false}
              placeholder="e.g., space-planets"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3.5 py-2.5 text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="topic-icon"
              className="block font-display text-sm font-extrabold text-slate-800 mb-1"
            >
              Topic Emoji / Icon
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {EMOJI_PRESETS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setIcon(em)}
                  className={`text-2xl p-1.5 rounded-xl border-2 transition cursor-pointer ${
                    icon === em
                      ? "border-indigo-600 bg-indigo-50"
                      : "border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
            <input
              id="topic-icon"
              name="icon"
              type="text"
              maxLength={8}
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              className="form-control w-28 rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3 py-2 text-2xl text-center"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="kg-btn-soft min-h-11 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="kg-btn-primary min-h-11 px-5 py-2 text-sm"
            >
              {saving
                ? "Saving..."
                : editingTopic
                  ? "Update Topic"
                  : "Create Topic"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </section>
  );
};

export default AdminTopics;
