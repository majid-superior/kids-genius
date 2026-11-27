import { useState, useEffect, useCallback } from "react";
import {
  fetchAdminCategories,
  fetchAdminQuestions,
  createAdminQuestion,
  updateAdminQuestion,
  setAdminQuestionStatus,
} from "../../services/api";
import ModalDialog from "../../components/Modal/ModalDialog";

const EMPTY_FORM = {
  categoryId: "",
  question: "",
  option1: "",
  option2: "",
  option3: "",
  option4: "",
  ans: 1,
  definition: "",
};

const AdminQuestions = () => {
  const [categories, setCategories] = useState([]);
  const [questionsData, setQuestionsData] = useState({
    items: [],
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState({ type: "", text: "" });

  // Filters
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchAdminCategories({ signal: controller.signal })
      .then((res) => setCategories(Array.isArray(res) ? res : []))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const loadQuestions = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const res = await fetchAdminQuestions({
          search: appliedSearch,
          categoryId: categoryFilter,
          status: statusFilter,
          page,
          pageSize: 15,
          signal,
        });
        setQuestionsData(res);
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message || "Failed to load questions.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [appliedSearch, categoryFilter, statusFilter, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadQuestions(controller.signal);
    return () => controller.abort();
  }, [loadQuestions]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const openAddModal = () => {
    setEditingQuestion(null);
    setFormState({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id ? String(categories[0].id) : "",
    });
    setModalOpen(true);
  };

  const openEditModal = (q) => {
    setEditingQuestion(q);
    setFormState({
      categoryId: String(q.categoryId),
      question: q.question,
      option1: q.option1,
      option2: q.option2,
      option3: q.option3,
      option4: q.option4,
      ans: Number(q.ans),
      definition: q.definition,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setBanner({ type: "", text: "" });

    const payload = {
      categoryId: Number(formState.categoryId),
      question: formState.question.trim(),
      option1: formState.option1.trim(),
      option2: formState.option2.trim(),
      option3: formState.option3.trim(),
      option4: formState.option4.trim(),
      ans: Number(formState.ans),
      definition: formState.definition.trim(),
    };

    try {
      if (editingQuestion) {
        await updateAdminQuestion(editingQuestion.id, payload);
        setBanner({
          type: "success",
          text: `Question #${editingQuestion.id} updated successfully.`,
        });
      } else {
        await createAdminQuestion(payload);
        setBanner({
          type: "success",
          text: "New quiz question added successfully!",
        });
      }
      setModalOpen(false);
      await loadQuestions();
    } catch (err) {
      setBanner({
        type: "error",
        text: err.message || "Could not save question.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (q) => {
    setBanner({ type: "", text: "" });
    try {
      const updated = await setAdminQuestionStatus(q.id, !q.isActive);
      setQuestionsData((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === q.id ? { ...item, isActive: updated.isActive } : item
        ),
      }));
      setBanner({
        type: "success",
        text: `Question #${q.id} is now ${
          updated.isActive ? "Active" : "Deactivated"
        }.`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: err.message || "Could not update question status.",
      });
    }
  };

  return (
    <section className="bg-white rounded-2xl shadow border border-gray-200 p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Question Bank ({questionsData.total})
          </h2>
          <p className="text-sm text-gray-600">
            Add new questions, edit existing ones, or toggle{" "}
            <strong>Active / Deactive</strong> status.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="px-5 py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-bold text-base shadow cursor-pointer"
        >
          + Add Question
        </button>
      </div>

      {/* Search & Filters */}
      <search>
        <form
          onSubmit={handleSearchSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-200"
        >
          <div>
            <label htmlFor="admin-q-search" className="visually-hidden">
              Search question text
            </label>
            <input
              id="admin-q-search"
              name="search"
              type="search"
              placeholder="Search questions or options..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="form-control w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2"
            />
          </div>

          <div>
            <label htmlFor="admin-q-topic" className="visually-hidden">
              Filter by topic
            </label>
            <select
              id="admin-q-topic"
              name="categoryId"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="form-control w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2"
            >
              <option value="all">All Topics</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="admin-q-status" className="visually-hidden">
              Filter by status
            </label>
            <select
              id="admin-q-status"
              name="status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="form-control w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Deactivated Only</option>
            </select>
          </div>

          <button
            type="submit"
            className="py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
          >
            Filter Questions
          </button>
        </form>
      </search>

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
          <progress
            aria-label="Loading questions"
            className="loading-spinner mb-3"
          />
          <p className="text-lg font-semibold text-gray-700">
            Loading questions...
          </p>
        </div>
      ) : error ? (
        <div className="py-8 text-center">
          <p className="text-red-600 font-bold text-lg mb-3">{error}</p>
          <button
            type="button"
            onClick={() => loadQuestions()}
            className="px-6 py-2.5 rounded-xl bg-yellow-400 text-black font-bold cursor-pointer"
          >
            Try Again
          </button>
        </div>
      ) : questionsData.items.length === 0 ? (
        <p className="py-10 text-center text-gray-600 text-lg">
          No questions found for this filter.
        </p>
      ) : (
        <div className="space-y-4">
          {questionsData.items.map((q) => (
            <article
              key={q.id}
              className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
                q.isActive
                  ? "border-gray-200 bg-white"
                  : "border-gray-300 bg-gray-100 opacity-85"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold bg-gray-200 text-gray-800 px-2.5 py-1 rounded-full">
                    #{q.id}
                  </span>
                  <span className="text-xs font-bold bg-blue-100 text-blue-900 px-3 py-1 rounded-full">
                    {q.category?.icon || "📚"} {q.category?.name}
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                      q.isActive
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {q.isActive ? "Active" : "Deactivated"}
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(q)}
                    className="px-3.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-900 text-sm font-semibold cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(q)}
                    className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold cursor-pointer ${
                      q.isActive
                        ? "bg-red-100 hover:bg-red-200 text-red-800"
                        : "bg-green-600 hover:bg-green-700 text-white"
                    }`}
                  >
                    {q.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </div>

              <h3 className="text-lg font-bold text-gray-900">{q.question}</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                {[1, 2, 3, 4].map((num) => {
                  const isCorrect = q.ans === num;
                  return (
                    <div
                      key={num}
                      className={`rounded-xl px-3 py-2 border ${
                        isCorrect
                          ? "border-green-500 bg-green-50 font-bold text-green-900"
                          : "border-gray-200 bg-gray-50 text-gray-700"
                      }`}
                    >
                      {num}. {q[`option${num}`]} {isCorrect ? "✅" : ""}
                    </div>
                  );
                })}
              </div>

              <p className="text-sm text-gray-600 bg-blue-50/60 rounded-xl px-3.5 py-2">
                <strong>Explanation:</strong> {q.definition}
              </p>
            </article>
          ))}

          {/* Pagination */}
          {questionsData.totalPages > 1 && (
            <div className="flex items-center justify-between pt-3 border-t border-gray-200">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 rounded-xl border border-gray-300 disabled:opacity-50 font-semibold cursor-pointer"
              >
                ← Previous
              </button>
              <span className="text-sm font-semibold text-gray-700">
                Page {questionsData.page} of {questionsData.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= questionsData.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(questionsData.totalPages, p + 1))
                }
                className="px-4 py-2 rounded-xl border border-gray-300 disabled:opacity-50 font-semibold cursor-pointer"
              >
                Next →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Question Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingQuestion ? "Update Quiz Question" : "Add New Quiz Question"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="q-topic"
              className="block text-sm font-semibold text-gray-800 mb-1"
            >
              Quiz Topic <span aria-hidden="true">*</span>
            </label>
            <select
              id="q-topic"
              name="categoryId"
              required
              value={formState.categoryId}
              onChange={(e) =>
                setFormState((s) => ({ ...s, categoryId: e.target.value }))
              }
              className="form-control w-full rounded-xl border-2 border-gray-400 bg-white px-3.5 py-2.5 text-gray-900"
            >
              <option value="" disabled>
                Select a topic...
              </option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {cat.name} {!cat.isActive ? "(Inactive)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="q-text"
              className="block text-sm font-semibold text-gray-800 mb-1"
            >
              Question Text <span aria-hidden="true">*</span>
            </label>
            <textarea
              id="q-text"
              name="question"
              rows={2}
              minLength={5}
              maxLength={500}
              required
              value={formState.question}
              onChange={(e) =>
                setFormState((s) => ({ ...s, question: e.target.value }))
              }
              className="form-control w-full rounded-xl border-2 border-gray-400 px-3.5 py-2.5 text-gray-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((num) => (
              <div key={num}>
                <label
                  htmlFor={`q-opt-${num}`}
                  className="block text-sm font-semibold text-gray-800 mb-1"
                >
                  Option {num} <span aria-hidden="true">*</span>
                </label>
                <input
                  id={`q-opt-${num}`}
                  name={`option${num}`}
                  type="text"
                  required
                  value={formState[`option${num}`]}
                  onChange={(e) =>
                    setFormState((s) => ({
                      ...s,
                      [`option${num}`]: e.target.value,
                    }))
                  }
                  className="form-control w-full rounded-xl border-2 border-gray-400 px-3.5 py-2 text-gray-900"
                />
              </div>
            ))}
          </div>

          <fieldset className="rounded-xl border border-gray-300 p-3.5">
            <legend className="px-2 text-sm font-bold text-gray-800">
              Correct Option <span aria-hidden="true">*</span>
            </legend>
            <div className="flex flex-wrap gap-5 pt-1">
              {[1, 2, 3, 4].map((num) => (
                <div key={num} className="inline-flex items-center gap-2">
                  <input
                    id={`q-ans-${num}`}
                    type="radio"
                    name="ans"
                    value={num}
                    checked={Number(formState.ans) === num}
                    onChange={() => setFormState((s) => ({ ...s, ans: num }))}
                    className="h-5 w-5 accent-blue-600 cursor-pointer"
                  />
                  <label
                    htmlFor={`q-ans-${num}`}
                    className="font-semibold text-gray-800 cursor-pointer"
                  >
                    Option {num}
                  </label>
                </div>
              ))}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="q-definition"
              className="block text-sm font-semibold text-gray-800 mb-1"
            >
              Kid-Friendly Explanation <span aria-hidden="true">*</span>
            </label>
            <textarea
              id="q-definition"
              name="definition"
              rows={2}
              minLength={5}
              maxLength={600}
              required
              value={formState.definition}
              onChange={(e) =>
                setFormState((s) => ({ ...s, definition: e.target.value }))
              }
              className="form-control w-full rounded-xl border-2 border-gray-400 px-3.5 py-2.5 text-gray-900"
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
                : editingQuestion
                  ? "Update Question"
                  : "Save Question"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </section>
  );
};

export default AdminQuestions;
