import { useState, useEffect, useCallback } from "react";
import {
  ArrowPathIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FunnelIcon,
  PlusIcon,
} from "@heroicons/react/24/solid";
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
    <section className="kg-clay-card p-3 sm:p-5 space-y-3.5 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4">
        <div>
          <h2 className="font-display text-lg sm:text-2xl font-black text-slate-900">
            Question Bank ({questionsData.total})
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Add new questions, edit existing ones, or toggle{" "}
            <strong>Active / Deactive</strong> status.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="kg-btn-cta min-h-10 sm:min-h-11 px-4 py-2 text-xs sm:text-sm shrink-0 self-start sm:self-auto whitespace-nowrap"
        >
          <PlusIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
          <span>Add Question</span>
        </button>
      </div>

      {/* Search & Filters */}
      <search>
        <form
          onSubmit={handleSearchSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 bg-[#F8FAFF] p-3 sm:p-4 rounded-xl sm:rounded-2xl border-2 border-indigo-100"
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
              className="form-control w-full rounded-xl border-2 border-slate-300 bg-white px-3 py-1.5 text-sm sm:text-base"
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
              className="form-control w-full rounded-xl border-2 border-slate-300 bg-white px-3 py-1.5 text-sm sm:text-base"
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
              className="form-control w-full rounded-xl border-2 border-slate-300 bg-white px-3 py-1.5 text-sm sm:text-base"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Deactivated Only</option>
            </select>
          </div>

          <button
            type="submit"
            className="kg-btn-primary min-h-10 sm:min-h-11 px-4 py-1.5 text-xs sm:text-sm whitespace-nowrap"
          >
            <FunnelIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Filter Questions</span>
          </button>
        </form>
      </search>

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
          <progress
            aria-label="Loading questions"
            className="loading-spinner mb-3"
          />
          <p className="font-display text-base sm:text-lg font-bold text-slate-700">
            Loading questions...
          </p>
        </div>
      ) : error ? (
        <div className="py-6 text-center">
          <p className="text-rose-700 font-bold text-base sm:text-lg mb-3">{error}</p>
          <button
            type="button"
            onClick={() => loadQuestions()}
            className="kg-btn-cta min-h-10 px-5 py-2 text-sm sm:text-base"
          >
            <ArrowPathIcon className="h-4 w-4" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      ) : questionsData.items.length === 0 ? (
        <p className="py-8 text-center text-slate-600 text-sm sm:text-base">
          No questions found for this filter.
        </p>
      ) : (
        <div className="space-y-2.5 sm:space-y-3.5">
          {questionsData.items.map((q) => (
            <article
              key={q.id}
              className={`rounded-xl sm:rounded-2xl border-2 p-3 sm:p-4 space-y-2 sm:space-y-2.5 ${
                q.isActive
                  ? "border-indigo-100 bg-white"
                  : "border-slate-300 bg-slate-100 opacity-85"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-mono font-bold bg-slate-200 text-slate-800 px-2 py-0.5 rounded-full">
                    #{q.id}
                  </span>
                  <span className="text-[11px] sm:text-xs font-extrabold bg-indigo-50 border border-indigo-200 text-indigo-900 px-2.5 py-0.5 rounded-full">
                    <span aria-hidden="true">{q.category?.icon || "📚"}</span>{" "}
                    {q.category?.name}
                  </span>
                  <span
                    className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full border ${
                      q.isActive
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-rose-50 text-rose-800 border-rose-200"
                    }`}
                  >
                    {q.isActive ? "Active" : "Deactivated"}
                  </span>
                </div>

                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(q)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-900 text-xs font-bold transition cursor-pointer whitespace-nowrap"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(q)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                      q.isActive
                        ? "bg-rose-100 hover:bg-rose-200 text-rose-800"
                        : "bg-emerald-600 hover:bg-emerald-700 text-white"
                    }`}
                  >
                    {q.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </div>

              <h3 className="font-display text-sm sm:text-lg font-extrabold text-slate-900 leading-snug">
                {q.question}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2 text-xs sm:text-sm">
                {[1, 2, 3, 4].map((num) => {
                  const isCorrect = q.ans === num;
                  return (
                    <div
                      key={num}
                      className={`rounded-lg sm:rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2 border-2 flex items-center justify-between gap-2 ${
                        isCorrect
                          ? "border-emerald-400 bg-emerald-50 font-bold text-emerald-950"
                          : "border-slate-200 bg-[#F8FAFF] text-slate-700"
                      }`}
                    >
                      <span>
                        {num}. {q[`option${num}`]}
                      </span>
                      {isCorrect && (
                        <CheckCircleIcon
                          className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-600 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="text-xs sm:text-sm text-slate-700 bg-indigo-50/60 border border-indigo-100 rounded-lg sm:rounded-xl px-3 py-2">
                <strong className="text-indigo-950">Explanation:</strong>{" "}
                {q.definition}
              </p>
            </article>
          ))}

          {/* Pagination */}
          {questionsData.totalPages > 1 && (
            <div className="flex items-center justify-between pt-3 border-t-2 border-indigo-50">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="kg-btn-soft min-h-9 sm:min-h-10 px-3 sm:px-4 py-1.5 text-xs sm:text-sm whitespace-nowrap"
              >
                <ChevronLeftIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Previous</span>
              </button>
              <span className="text-xs sm:text-sm font-bold text-slate-700">
                Page {questionsData.page} of {questionsData.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= questionsData.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(questionsData.totalPages, p + 1))
                }
                className="kg-btn-soft min-h-9 sm:min-h-10 px-3 sm:px-4 py-1.5 text-xs sm:text-sm whitespace-nowrap"
              >
                <span>Next</span>
                <ChevronRightIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Question Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingQuestion ? "Update Quiz Question" : "Add New Quiz Question"
        }
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="q-topic"
              className="block font-display text-sm font-extrabold text-slate-800 mb-1"
            >
              Quiz Topic <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <select
              id="q-topic"
              name="categoryId"
              required
              value={formState.categoryId}
              onChange={(e) =>
                setFormState((s) => ({ ...s, categoryId: e.target.value }))
              }
              className="form-control w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2.5 text-slate-900"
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
              className="block font-display text-sm font-extrabold text-slate-800 mb-1"
            >
              Question Text{" "}
              <span className="text-rose-600" aria-hidden="true">*</span>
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
              className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3.5 py-2.5 text-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((num) => (
              <div key={num}>
                <label
                  htmlFor={`q-opt-${num}`}
                  className="block font-display text-sm font-extrabold text-slate-800 mb-1"
                >
                  Option {num}{" "}
                  <span className="text-rose-600" aria-hidden="true">*</span>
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
                  className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3.5 py-2 text-slate-900"
                />
              </div>
            ))}
          </div>

          <fieldset className="rounded-xl border-2 border-indigo-100 bg-[#F8FAFF] p-3.5">
            <legend className="px-2 font-display text-sm font-extrabold text-slate-800">
              Correct Option{" "}
              <span className="text-rose-600" aria-hidden="true">*</span>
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
                    className="h-5 w-5 accent-indigo-600 cursor-pointer"
                  />
                  <label
                    htmlFor={`q-ans-${num}`}
                    className="font-bold text-slate-800 cursor-pointer"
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
              className="block font-display text-sm font-extrabold text-slate-800 mb-1"
            >
              Kid-Friendly Explanation{" "}
              <span className="text-rose-600" aria-hidden="true">*</span>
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
              className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3.5 py-2.5 text-slate-900"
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
