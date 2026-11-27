import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";

const EMPTY_FORM = {
  question: "",
  option1: "",
  option2: "",
  option3: "",
  option4: "",
  ans: 1,
  category: "General",
  definition: "",
  is_active: true,
};

const DEFAULT_CATEGORIES = [
  "Animals",
  "General",
  "Geography",
  "Math",
  "Pakistan",
  "Science",
  "Sports",
];

const Admin = () => {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState("overview"); // overview | questions | users
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'error', text: string }

  // Overview state
  const [stats, setStats] = useState({
    total_users: 0,
    total_admins: 0,
    total_questions: 0,
    active_questions: 0,
    total_attempts: 0,
    avg_score_percent: 0,
  });
  const [recentAttempts, setRecentAttempts] = useState([]);

  // Questions state
  const [questions, setQuestions] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [filterCategory, setFilterCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  // Add/Edit Modal state
  const formDialogRef = useRef(null);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [savingQuestion, setSavingQuestion] = useState(false);

  // Delete Confirmation Modal state
  const deleteDialogRef = useRef(null);
  const [questionToDelete, setQuestionToDelete] = useState(null);

  // Users state
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const showNotice = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const loadStats = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/stats", { credentials: "same-origin" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.stats) setStats(data.stats);
      if (Array.isArray(data.recentAttempts)) setRecentAttempts(data.recentAttempts);
    } catch {
      // ignore transient error
    }
  }, []);

  const loadQuestions = useCallback(async () => {
    setLoadingQuestions(true);
    try {
      const params = new URLSearchParams();
      if (filterCategory !== "All") params.set("category", filterCategory);
      if (searchTerm.trim()) params.set("search", searchTerm.trim());
      const res = await fetch(`/api/admin/questions?${params.toString()}`, {
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.questions)) setQuestions(data.questions);
      if (Array.isArray(data.categories) && data.categories.length > 0) {
        setCategories(Array.from(new Set([...DEFAULT_CATEGORIES, ...data.categories])).sort());
      }
    } finally {
      setLoadingQuestions(false);
    }
  }, [filterCategory, searchTerm]);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const res = await fetch("/api/admin/users", { credentials: "same-origin" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.users)) setUsers(data.users);
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (activeTab === "questions") {
      loadQuestions();
    } else if (activeTab === "users") {
      loadUsers();
    } else {
      loadStats();
    }
  }, [activeTab, loadQuestions, loadUsers, loadStats]);

  // Question Modal Handlers
  const openCreateModal = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    formDialogRef.current?.showModal();
  };

  const openEditModal = (q) => {
    setEditingId(q.id);
    setFormData({
      question: q.question,
      option1: q.option1,
      option2: q.option2,
      option3: q.option3,
      option4: q.option4,
      ans: Number(q.ans),
      category: q.category || "General",
      definition: q.definition,
      is_active: Boolean(q.is_active),
    });
    formDialogRef.current?.showModal();
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    setSavingQuestion(true);
    try {
      const url = editingId
        ? `/api/admin/questions/${editingId}`
        : "/api/admin/questions";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(formData),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to save question.");
      }

      formDialogRef.current?.close();
      showNotice("success", editingId ? "Question updated!" : "New question added!");
      await Promise.all([loadQuestions(), loadStats()]);
    } catch (err) {
      showNotice("error", err.message);
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleToggleQuestionActive = async (q) => {
    try {
      const res = await fetch(`/api/admin/questions/${q.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ ...q, is_active: !q.is_active }),
      });
      if (!res.ok) throw new Error("Failed to update question status.");
      await Promise.all([loadQuestions(), loadStats()]);
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  const promptDeleteQuestion = (q) => {
    setQuestionToDelete(q);
    deleteDialogRef.current?.showModal();
  };

  const handleDeleteDialogClose = async () => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    const action = dialog.returnValue;
    dialog.returnValue = "";

    if (action === "confirm-delete" && questionToDelete) {
      try {
        const res = await fetch(`/api/admin/questions/${questionToDelete.id}`, {
          method: "DELETE",
          credentials: "same-origin",
        });
        if (!res.ok) throw new Error("Could not delete question.");
        showNotice("success", "Question deleted.");
        await Promise.all([loadQuestions(), loadStats()]);
      } catch (err) {
        showNotice("error", err.message);
      }
    }
    setQuestionToDelete(null);
  };

  const handleToggleUserRole = async (targetUser) => {
    const nextRole = targetUser.role === "admin" ? "student" : "admin";
    try {
      const res = await fetch(`/api/admin/users/${targetUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to update user role.");
      }
      showNotice("success", `Updated ${targetUser.name} to ${nextRole}.`);
      await Promise.all([loadUsers(), loadStats()]);
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600">
            Manage PostgreSQL questions, monitor student quiz results, and control roles.
          </p>
        </div>

        {/* Navigation Tabs */}
        <div role="tablist" aria-label="Admin sections" className="flex gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
          {[
            { id: "overview", label: "Overview" },
            { id: "questions", label: `Questions (${stats.total_questions})` },
            { id: "users", label: `Users (${stats.total_users})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg font-semibold text-sm md:text-base transition cursor-pointer ${
                activeTab === tab.id
                  ? "bg-indigo-600 text-white shadow"
                  : "text-gray-700 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`mb-6 p-3.5 rounded-xl font-medium border ${
            feedback.type === "success"
              ? "bg-green-50 border-green-300 text-green-800"
              : "bg-red-50 border-red-300 text-red-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-bold uppercase text-gray-500">Registered Users</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats.total_users}</p>
              <p className="text-xs text-gray-500 mt-1">{stats.total_admins} admin(s)</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-bold uppercase text-gray-500">Active Questions</p>
              <p className="text-3xl font-bold text-blue-600 mt-1">
                {stats.active_questions}{" "}
                <span className="text-lg text-gray-400 font-normal">
                  / {stats.total_questions}
                </span>
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-bold uppercase text-gray-500">Total Quizzes Played</p>
              <p className="text-3xl font-bold text-green-600 mt-1">{stats.total_attempts}</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-bold uppercase text-gray-500">Platform Avg Score</p>
              <p className="text-3xl font-bold text-indigo-600 mt-1">
                {stats.avg_score_percent}%
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 id="recent-attempts-caption" className="text-xl font-bold text-gray-900 mb-4">
              Latest Student Quiz Attempts
            </h2>
            {recentAttempts.length === 0 ? (
              <p className="text-gray-500 py-6 text-center">
                No logged-in quiz attempts recorded yet.
              </p>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="recent-attempts-caption"
                className="kg-table-wrapper border border-slate-200 rounded-xl"
              >
                <table>
                  <caption className="sr-only">Latest student quiz attempts</caption>
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 text-left">
                      <th className="py-3 px-4 border-b font-semibold">Student</th>
                      <th className="py-3 px-4 border-b font-semibold">Email</th>
                      <th className="py-3 px-4 border-b font-semibold">Category</th>
                      <th className="py-3 px-4 border-b font-semibold">Score</th>
                      <th className="py-3 px-4 border-b font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAttempts.map((a) => (
                      <tr key={a.id} className="border-b border-slate-200">
                        <th scope="row" className="py-3 px-4 text-left font-semibold text-gray-900">
                          {a.user_name}
                        </th>
                        <td data-label="Email" className="py-3 px-4 text-gray-600">
                          {a.user_email}
                        </td>
                        <td data-label="Category" className="py-3 px-4 text-gray-700">
                          {a.category}
                        </td>
                        <td data-label="Score" className="py-3 px-4 font-bold text-blue-700">
                          {a.score} / {a.total_questions}
                        </td>
                        <td data-label="Date" className="py-3 px-4 text-gray-600 text-sm">
                          {new Date(a.completed_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: QUESTIONS CRUD */}
      {activeTab === "questions" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-1 flex-col sm:flex-row gap-3">
              <input
                type="search"
                aria-label="Search questions"
                enterKeyHint="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search questions..."
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <select
                aria-label="Filter by category"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-4 py-2.5 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="All">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className="px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold shadow-sm transition cursor-pointer"
            >
              + Add Question
            </button>
          </div>

          <h2 id="questions-table-heading" className="sr-only">
            Questions Bank
          </h2>

          {loadingQuestions ? (
            <p className="text-center py-8 text-gray-600">Loading questions...</p>
          ) : questions.length === 0 ? (
            <p className="text-center py-8 text-gray-500">
              No questions matched your filter.
            </p>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="questions-table-heading"
              className="kg-table-wrapper border border-slate-200 rounded-xl"
            >
              <table>
                <caption className="sr-only">All quiz questions in PostgreSQL</caption>
                <thead>
                  <tr className="bg-slate-100 text-slate-800 text-left">
                    <th className="py-3 px-4 border-b font-semibold">Question</th>
                    <th className="py-3 px-4 border-b font-semibold">Category</th>
                    <th className="py-3 px-4 border-b font-semibold">Correct Answer</th>
                    <th className="py-3 px-4 border-b font-semibold">Status</th>
                    <th className="py-3 px-4 border-b font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map((q) => (
                    <tr key={q.id} className="border-b border-slate-200">
                      <th
                        scope="row"
                        className="py-3 px-4 text-left font-medium text-gray-900 max-w-md"
                      >
                        <div>{q.question}</div>
                        <div className="text-xs text-gray-500 font-normal mt-1">
                          1: {q.option1} · 2: {q.option2} · 3: {q.option3} · 4: {q.option4}
                        </div>
                      </th>
                      <td data-label="Category" className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                          {q.category}
                        </span>
                      </td>
                      <td
                        data-label="Correct Answer"
                        className="py-3 px-4 text-green-700 font-semibold"
                      >
                        {q[`option${q.ans}`]} (#{q.ans})
                      </td>
                      <td data-label="Status" className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleQuestionActive(q)}
                          className={`px-2.5 py-1 rounded-full text-xs font-bold cursor-pointer ${
                            q.is_active
                              ? "bg-green-100 text-green-800 hover:bg-green-200"
                              : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                          }`}
                        >
                          {q.is_active ? "Active" : "Hidden"}
                        </button>
                      </td>
                      <td data-label="Actions" className="py-3 px-4">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(q)}
                            className="px-3 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-semibold cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => promptDeleteQuestion(q)}
                            className="px-3 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-sm font-semibold cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: USERS MANAGEMENT */}
      {activeTab === "users" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 id="users-table-heading" className="text-xl font-bold text-gray-900 mb-4">
            Registered Users & Roles
          </h2>
          {loadingUsers ? (
            <p className="text-center py-8 text-gray-600">Loading users...</p>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="users-table-heading"
              className="kg-table-wrapper border border-slate-200 rounded-xl"
            >
              <table>
                <caption className="sr-only">Registered users and role controls</caption>
                <thead>
                  <tr className="bg-slate-100 text-slate-800 text-left">
                    <th className="py-3 px-4 border-b font-semibold">Name</th>
                    <th className="py-3 px-4 border-b font-semibold">Email</th>
                    <th className="py-3 px-4 border-b font-semibold">Role</th>
                    <th className="py-3 px-4 border-b font-semibold">Quizzes</th>
                    <th className="py-3 px-4 border-b font-semibold">Best Score</th>
                    <th className="py-3 px-4 border-b font-semibold">Role Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const isSelf = u.id === currentUser?.id;
                    return (
                      <tr key={u.id} className="border-b border-slate-200">
                        <th scope="row" className="py-3 px-4 text-left font-semibold text-gray-900">
                          {u.name} {isSelf && <span className="text-xs text-gray-400">(You)</span>}
                        </th>
                        <td data-label="Email" className="py-3 px-4 text-gray-600">
                          {u.email}
                        </td>
                        <td data-label="Role" className="py-3 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                              u.role === "admin"
                                ? "bg-indigo-100 text-indigo-800"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td data-label="Quizzes" className="py-3 px-4 text-gray-700">
                          {u.attempts_count}
                        </td>
                        <td data-label="Best Score" className="py-3 px-4 font-semibold text-gray-900">
                          {u.best_score}
                        </td>
                        <td data-label="Role Action" className="py-3 px-4">
                          {isSelf ? (
                            <span className="text-xs text-gray-400">Current Admin</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleUserRole(u)}
                              className="px-3 py-1 rounded-lg border border-gray-300 hover:bg-gray-100 text-xs font-semibold text-gray-800 cursor-pointer"
                            >
                              {u.role === "admin" ? "Set as Student" : "Make Admin"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal 1: Add / Edit Question (<dialog>) */}
      <dialog
        ref={formDialogRef}
        aria-labelledby="question-modal-title"
        className="w-full max-w-2xl rounded-2xl p-0 shadow-2xl border border-slate-200"
      >
        <form onSubmit={handleSaveQuestion} className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h1 id="question-modal-title" className="text-xl font-bold text-gray-900">
              {editingId ? "Edit Question" : "Add New Question"}
            </h1>
            <button
              type="button"
              onClick={() => formDialogRef.current?.close()}
              className="px-3 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div>
            <label htmlFor="q-prompt" className="block text-sm font-semibold text-gray-800 mb-1">
              Question Prompt
            </label>
            <input
              id="q-prompt"
              type="text"
              autoFocus
              required
              value={formData.question}
              onChange={(e) => setFormData({ ...formData, question: e.target.value })}
              className="w-full px-3.5 py-2 border border-gray-300 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((num) => (
              <div key={num}>
                <label
                  htmlFor={`q-opt-${num}`}
                  className="block text-sm font-semibold text-gray-800 mb-1"
                >
                  Option {num}
                </label>
                <input
                  id={`q-opt-${num}`}
                  type="text"
                  required
                  value={formData[`option${num}`]}
                  onChange={(e) =>
                    setFormData({ ...formData, [`option${num}`]: e.target.value })
                  }
                  className="w-full px-3.5 py-2 border border-gray-300 rounded-xl"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="q-ans" className="block text-sm font-semibold text-gray-800 mb-1">
                Correct Option (1–4)
              </label>
              <select
                id="q-ans"
                value={formData.ans}
                onChange={(e) => setFormData({ ...formData, ans: Number(e.target.value) })}
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl bg-white"
              >
                <option value={1}>Option 1</option>
                <option value={2}>Option 2</option>
                <option value={3}>Option 3</option>
                <option value={4}>Option 4</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="q-category"
                className="block text-sm font-semibold text-gray-800 mb-1"
              >
                Category
              </label>
              <input
                id="q-category"
                type="text"
                list="category-suggestions"
                required
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl"
              />
              <datalist id="category-suggestions">
                {categories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 font-semibold text-gray-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="h-4 w-4 rounded"
                />
                Active in Quizzes
              </label>
            </div>
          </div>

          <div>
            <label
              htmlFor="q-definition"
              className="block text-sm font-semibold text-gray-800 mb-1"
            >
              Kid-Friendly Explanation
            </label>
            <textarea
              id="q-definition"
              rows={3}
              required
              value={formData.definition}
              onChange={(e) => setFormData({ ...formData, definition: e.target.value })}
              className="w-full px-3.5 py-2 border border-gray-300 rounded-xl"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t">
            <button
              type="button"
              onClick={() => formDialogRef.current?.close()}
              className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingQuestion}
              className="px-6 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
            >
              {savingQuestion ? "Saving..." : editingId ? "Save Changes" : "Create Question"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Modal 2: Delete Confirmation (<dialog>) */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-confirm-title"
        onClose={handleDeleteDialogClose}
        className="w-full max-w-md rounded-2xl p-6 shadow-2xl border border-slate-200"
      >
        <h1 id="delete-confirm-title" className="text-xl font-bold text-gray-900 mb-2">
          Delete this question?
        </h1>
        <p className="text-gray-600 mb-6">
          &ldquo;{questionToDelete?.question}&rdquo; will be permanently removed from PostgreSQL.
        </p>
        <form method="dialog" className="flex justify-end gap-3">
          <button
            value="cancel"
            autoFocus
            className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            value="confirm-delete"
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer"
          >
            Delete Question
          </button>
        </form>
      </dialog>
    </div>
  );
};

export default Admin;
