import { useState, useEffect, useCallback } from "react";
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
          updated.isActive ? "Active (visible to learners)" : "Deactivated (hidden from quizzes)"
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
    <section className="bg-white rounded-2xl shadow border border-gray-200 p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Quiz Topics ({topics.length})
          </h2>
          <p className="text-sm text-gray-600">
            Add or update quiz categories. Deleting works strictly as{" "}
            <strong>Active / Deactive</strong> so historical data is never lost.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="px-5 py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-bold text-base shadow cursor-pointer"
        >
          + Add Quiz Topic
        </button>
      </div>

      {banner.text && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 font-semibold border ${
            banner.type === "success"
              ? "bg-green-50 border-green-300 text-green-800"
              : "bg-red-50 border-red-300 text-red-700"
          }`}
        >
          {banner.text}
        </div>
      )}

      {loading ? (
        <div className="py-12 flex flex-col items-center">
          <progress aria-label="Loading topics" className="loading-spinner mb-3" />
          <p className="text-lg font-semibold text-gray-700">
            Loading quiz topics...
          </p>
        </div>
      ) : error ? (
        <div className="py-8 text-center">
          <p className="text-red-600 font-bold text-lg mb-3">{error}</p>
          <button
            type="button"
            onClick={() => loadTopics()}
            className="px-6 py-2.5 rounded-xl bg-yellow-400 text-black font-bold cursor-pointer"
          >
            Try Again
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {topics.map((topic) => (
            <div
              key={topic.id}
              className={`rounded-2xl border-2 p-5 flex flex-col justify-between transition ${
                topic.isActive
                  ? "border-blue-200 bg-blue-50/40"
                  : "border-gray-300 bg-gray-100 opacity-85"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-3">
                    <span className="text-4xl" aria-hidden="true">
                      {topic.icon || "📚"}
                    </span>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">
                        {topic.name}
                      </h3>
                      <p className="text-xs font-mono text-gray-500">
                        /{topic.slug}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                      topic.isActive
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {topic.isActive ? "Active" : "Deactivated"}
                  </span>
                </div>

                <div className="flex justify-between text-sm text-gray-700 mt-4 pt-3 border-t border-gray-200">
                  <span>
                    Questions: <strong>{topic.activeQuestions}</strong>/
                    {topic.totalQuestions} active
                  </span>
                  <span>
                    Plays: <strong>{topic.attemptsCount}</strong>
                  </span>
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => openEditModal(topic)}
                  className="flex-1 py-2 px-3 rounded-xl bg-white hover:bg-gray-50 border border-gray-300 text-gray-900 font-semibold text-sm cursor-pointer"
                >
                  Edit Topic
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleStatus(topic)}
                  className={`flex-1 py-2 px-3 rounded-xl font-semibold text-sm cursor-pointer ${
                    topic.isActive
                      ? "bg-red-100 hover:bg-red-200 text-red-800"
                      : "bg-green-600 hover:bg-green-700 text-white"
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
              className="block text-sm font-semibold text-gray-800 mb-1"
            >
              Topic Name <span aria-hidden="true">*</span>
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
              className="form-control w-full rounded-xl border-2 border-gray-400 px-3.5 py-2.5 text-gray-900"
            />
          </div>

          <div>
            <label
              htmlFor="topic-slug"
              className="block text-sm font-semibold text-gray-800 mb-0.5"
            >
              URL Slug (optional)
            </label>
            <span className="block text-xs text-gray-500 mb-1">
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
              className="form-control w-full rounded-xl border-2 border-gray-300 px-3.5 py-2.5 text-gray-900"
            />
          </div>

          <div>
            <label
              htmlFor="topic-icon"
              className="block text-sm font-semibold text-gray-800 mb-1"
            >
              Topic Emoji / Icon
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {EMOJI_PRESETS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setIcon(em)}
                  className={`text-2xl p-1.5 rounded-lg border cursor-pointer ${
                    icon === em
                      ? "border-blue-600 bg-blue-50"
                      : "border-gray-200 hover:bg-gray-100"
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
              className="form-control w-28 rounded-xl border-2 border-gray-400 px-3 py-2 text-2xl text-center"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 rounded-xl bg-gray-200 hover:bg-gray-300 text-gray-900 font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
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
