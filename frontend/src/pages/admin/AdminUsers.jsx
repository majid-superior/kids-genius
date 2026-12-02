import { useState, useEffect, useCallback } from "react";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { ArrowPathIcon, MagnifyingGlassIcon } from "@heroicons/react/24/solid";
import {
  fetchAdminUsers,
  updateAdminUser,
  setAdminUserStatus,
  resetAdminUserPassword,
} from "../../services/api";
import ModalDialog from "../../components/Modal/ModalDialog";

const SOLE_ADMIN_EMAIL = "majid.superior@gmail.com";

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState({ type: "", text: "" });

  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Edit user modal
  const [editingUser, setEditingUser] = useState(null);
  const [editName, setEditName] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [resetSaving, setResetSaving] = useState(false);

  const loadUsers = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const res = await fetchAdminUsers({
          search: appliedSearch,
          status: statusFilter,
          signal,
        });
        setUsers(Array.isArray(res) ? res : []);
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message || "Failed to load users.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [appliedSearch, statusFilter]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadUsers(controller.signal);
    return () => controller.abort();
  }, [loadUsers]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
  };

  const handleToggleStatus = async (u) => {
    setBanner({ type: "", text: "" });
    try {
      const updated = await setAdminUserStatus(u.email, !u.isActive);
      setUsers((prev) =>
        prev.map((item) =>
          item.email === u.email ? { ...item, isActive: updated.isActive } : item
        )
      );
      setBanner({
        type: "success",
        text: `${u.name} (${u.email}) is now ${updated.isActive ? "Active" : "Deactivated"}.`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: err.message || "Could not update user status.",
      });
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditSaving(true);
    setBanner({ type: "", text: "" });
    try {
      const updated = await updateAdminUser(editingUser.email, {
        name: editName.trim(),
      });
      setUsers((prev) =>
        prev.map((item) =>
          item.email === editingUser.email
            ? { ...item, name: updated.name }
            : item
        )
      );
      setBanner({
        type: "success",
        text: `Updated name for ${editingUser.email}.`,
      });
      setEditingUser(null);
    } catch (err) {
      setBanner({
        type: "error",
        text: err.message || "Could not update user.",
      });
    } finally {
      setEditSaving(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetSaving(true);
    setBanner({ type: "", text: "" });
    try {
      const res = await resetAdminUserPassword(
        resetTarget.email,
        newPassword
      );
      setBanner({
        type: "success",
        text: res.message || `Password reset for ${resetTarget.email}.`,
      });
      setResetTarget(null);
      setNewPassword("");
    } catch (err) {
      setBanner({
        type: "error",
        text: err.message || "Could not reset password.",
      });
    } finally {
      setResetSaving(false);
    }
  };

  return (
    <section className="kg-clay-card p-3 sm:p-5 space-y-3.5 sm:space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2
            id="admin-users-heading"
            className="font-display text-lg sm:text-2xl font-black text-slate-900"
          >
            Registered Users ({users.length})
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Manage user names, reset passwords, or toggle Active / Deactive
            access.
          </p>
        </div>

        <search className="w-full md:w-auto">
          <form
            onSubmit={handleSearchSubmit}
            className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2"
          >
            <label htmlFor="admin-user-search" className="visually-hidden">
              Search users by name or email
            </label>
            <input
              id="admin-user-search"
              name="search"
              type="search"
              spellCheck={false}
              placeholder="Search name or email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="form-control w-full sm:w-auto rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3 py-1.5 text-sm sm:text-base"
            />
            <div className="flex gap-2">
              <label htmlFor="admin-user-status" className="visually-hidden">
                Filter by status
              </label>
              <select
                id="admin-user-status"
                name="status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="form-control flex-1 sm:flex-none rounded-xl border-2 border-slate-300 bg-white px-3 py-1.5 text-sm sm:text-base"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="inactive">Deactivated Only</option>
              </select>
              <button
                type="submit"
                className="kg-btn-primary min-h-10 sm:min-h-11 px-3.5 py-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0"
              >
                <MagnifyingGlassIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Search</span>
              </button>
            </div>
          </form>
        </search>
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
          <progress aria-label="Loading users" className="loading-spinner mb-3" />
          <p className="font-display text-base sm:text-lg font-bold text-slate-700">
            Loading users...
          </p>
        </div>
      ) : error ? (
        <div className="py-6 text-center">
          <p className="text-rose-700 font-bold text-base sm:text-lg mb-3">{error}</p>
          <button
            type="button"
            onClick={() => loadUsers()}
            className="kg-btn-cta min-h-10 px-5 py-2 text-sm sm:text-base"
          >
            <ArrowPathIcon className="h-4 w-4" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      ) : users.length === 0 ? (
        <p className="py-8 text-center text-slate-600 text-sm sm:text-base">
          No users match your current filter.
        </p>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="admin-users-heading"
          className="overflow-x-auto"
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-indigo-100 text-[11px] sm:text-xs uppercase tracking-wider text-slate-600">
                <th scope="col" className="py-2 px-2 sm:py-3 sm:px-3 font-extrabold">
                  Name &amp; Email (PK)
                </th>
                <th scope="col" className="py-2 px-2 sm:py-3 sm:px-3 font-extrabold whitespace-nowrap">
                  Role
                </th>
                <th scope="col" className="py-2 px-2 sm:py-3 sm:px-3 font-extrabold whitespace-nowrap">
                  Status
                </th>
                <th scope="col" className="py-2 px-2 sm:py-3 sm:px-3 font-extrabold whitespace-nowrap">
                  Quiz Stats
                </th>
                <th scope="col" className="py-2 px-2 sm:py-3 sm:px-3 font-extrabold whitespace-nowrap">
                  Last Active
                </th>
                <th scope="col" className="py-2 px-2 sm:py-3 sm:px-3 font-extrabold whitespace-nowrap">
                  Joined
                </th>
                <th scope="col" className="py-2 px-2 sm:py-3 sm:px-3 font-extrabold text-right whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSoleAdmin = u.email === SOLE_ADMIN_EMAIL;
                return (
                  <tr
                    key={u.email}
                    className="border-b border-slate-100 hover:bg-indigo-50/35 text-xs sm:text-sm"
                  >
                    <td className="py-2 px-2 sm:py-3 sm:px-3">
                      <p className="font-bold text-slate-900">
                        {u.name}
                      </p>
                      <p className="text-[11px] sm:text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-2 px-2 sm:py-3 sm:px-3 whitespace-nowrap">
                      <span
                        className={`inline-block text-[11px] sm:text-xs font-extrabold px-2 py-0.5 rounded-full border ${
                          u.role === "ADMIN"
                            ? "bg-violet-50 text-violet-900 border-violet-200"
                            : "bg-indigo-50 text-indigo-900 border-indigo-200"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2 px-2 sm:py-3 sm:px-3 whitespace-nowrap">
                      <span
                        className={`inline-block text-[11px] sm:text-xs font-extrabold px-2 py-0.5 rounded-full border ${
                          u.isActive
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-rose-50 text-rose-800 border-rose-200"
                        }`}
                      >
                        {u.isActive ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className="py-2 px-2 sm:py-3 sm:px-3 text-slate-700 whitespace-nowrap">
                      <strong>{u.quizzesPlayed}</strong> plays ·{" "}
                      <strong>{u.totalScore}</strong> pts ({u.avgPercentage}%)
                    </td>
                    <td className="py-2 px-2 sm:py-3 sm:px-3 text-slate-600 whitespace-nowrap">
                      {u.lastLoginAt
                        ? new Date(u.lastLoginAt).toLocaleDateString()
                        : "Never"}
                    </td>
                    <td className="py-2 px-2 sm:py-3 sm:px-3 text-slate-600 whitespace-nowrap">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-2 px-2 sm:py-3 sm:px-3 text-right whitespace-nowrap">
                      <div className="inline-flex flex-nowrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingUser(u);
                            setEditName(u.name);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold transition cursor-pointer whitespace-nowrap"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(u);
                            setNewPassword("");
                            setShowPw(false);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-amber-200 hover:bg-amber-300 text-slate-950 text-xs font-bold transition cursor-pointer whitespace-nowrap"
                        >
                          Reset PW
                        </button>
                        {!isSoleAdmin && (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(u)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                              u.isActive
                                ? "bg-rose-100 hover:bg-rose-200 text-rose-800"
                                : "bg-emerald-600 hover:bg-emerald-700 text-white"
                            }`}
                          >
                            {u.isActive ? "Deactivate" : "Activate"}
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

      {/* Edit User Name Modal */}
      <ModalDialog
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title="Edit User Profile"
      >
        {editingUser && (
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-edit-user-email"
                className="block font-display text-sm font-extrabold text-slate-700 mb-1"
              >
                Email (Immutable Primary Key)
              </label>
              <input
                id="admin-edit-user-email"
                type="email"
                readOnly
                value={editingUser.email}
                className="form-control w-full rounded-xl border-2 border-slate-200 bg-slate-100 px-3.5 py-2.5 text-slate-600"
              />
            </div>
            <div>
              <label
                htmlFor="admin-edit-user-name"
                className="block font-display text-sm font-extrabold text-slate-800 mb-1"
              >
                Full Name <span className="text-rose-600" aria-hidden="true">*</span>
              </label>
              <input
                id="admin-edit-user-name"
                name="name"
                type="text"
                minLength={2}
                maxLength={80}
                required
                autoFocus
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3.5 py-2.5 text-slate-900"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="kg-btn-soft min-h-11 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={editSaving}
                className="kg-btn-primary min-h-11 px-5 py-2 text-sm"
              >
                {editSaving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      {/* Reset User Password Modal */}
      <ModalDialog
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title="Reset User Password"
      >
        {resetTarget && (
          <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
            <p className="text-slate-700">
              Set a new password for <strong>{resetTarget.name}</strong> (
              {resetTarget.email}).
            </p>
            <div>
              <label
                htmlFor="admin-reset-pw"
                className="block font-display text-sm font-extrabold text-slate-800 mb-1"
              >
                New Password (min 6 characters){" "}
                <span className="text-rose-600" aria-hidden="true">*</span>
              </label>
              <div className="password-input-wrap relative flex items-center">
                <input
                  id="admin-reset-pw"
                  name="newPassword"
                  type={showPw ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={128}
                  required
                  autoFocus
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3.5 py-2.5 pr-12 text-slate-900"
                />
                <button
                  type="button"
                  aria-pressed={showPw}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  onClick={() => setShowPw((p) => !p)}
                  className="absolute right-2 inline-flex items-center justify-center min-h-9 min-w-9 rounded-lg text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                >
                  {showPw ? (
                    <EyeSlashIcon className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <EyeIcon className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="kg-btn-soft min-h-11 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetSaving}
                className="kg-btn-cta min-h-11 px-5 py-2 text-sm"
              >
                {resetSaving ? "Resetting..." : "Reset Password"}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </section>
  );
};

export default AdminUsers;
