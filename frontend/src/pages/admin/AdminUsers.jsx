import { useState, useEffect, useCallback } from "react";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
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
    <section className="bg-white rounded-2xl shadow border border-gray-200 p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2
            id="admin-users-heading"
            className="text-2xl font-bold text-gray-900"
          >
            Registered Users ({users.length})
          </h2>
          <p className="text-sm text-gray-600">
            Manage user names, reset passwords, or toggle Active / Deactive access.
          </p>
        </div>

        <search>
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-wrap items-center gap-2"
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
              className="form-control rounded-xl border-2 border-gray-300 px-3.5 py-2 text-base"
            />
            <label htmlFor="admin-user-status" className="visually-hidden">
              Filter by status
            </label>
            <select
              id="admin-user-status"
              name="status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="form-control rounded-xl border-2 border-gray-300 px-3.5 py-2 text-base bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Deactivated Only</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
            >
              Search
            </button>
          </form>
        </search>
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
          <progress aria-label="Loading users" className="loading-spinner mb-3" />
          <p className="text-lg font-semibold text-gray-700">Loading users...</p>
        </div>
      ) : error ? (
        <div className="py-8 text-center">
          <p className="text-red-600 font-bold text-lg mb-3">{error}</p>
          <button
            type="button"
            onClick={() => loadUsers()}
            className="px-6 py-2.5 rounded-xl bg-yellow-400 text-black font-bold cursor-pointer"
          >
            Try Again
          </button>
        </div>
      ) : users.length === 0 ? (
        <p className="py-10 text-center text-gray-600 text-lg">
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
              <tr className="border-b-2 border-gray-200 text-sm text-gray-700">
                <th scope="col" className="py-3 px-3 font-bold">
                  Name &amp; Email (PK)
                </th>
                <th scope="col" className="py-3 px-3 font-bold">
                  Role
                </th>
                <th scope="col" className="py-3 px-3 font-bold">
                  Status
                </th>
                <th scope="col" className="py-3 px-3 font-bold">
                  Quiz Stats
                </th>
                <th scope="col" className="py-3 px-3 font-bold">
                  Last Active
                </th>
                <th scope="col" className="py-3 px-3 font-bold">
                  Joined
                </th>
                <th scope="col" className="py-3 px-3 font-bold text-right">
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
                    className="border-b border-gray-100 hover:bg-gray-50"
                  >
                    <td className="py-3.5 px-3">
                      <p className="font-bold text-gray-900 text-base">{u.name}</p>
                      <p className="text-sm text-gray-600">{u.email}</p>
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-block text-xs font-bold px-2.5 py-1 rounded-full ${
                          u.role === "ADMIN"
                            ? "bg-purple-100 text-purple-900"
                            : "bg-blue-100 text-blue-900"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-block text-xs font-bold px-2.5 py-1 rounded-full ${
                          u.isActive
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {u.isActive ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-sm text-gray-700">
                      <strong>{u.quizzesPlayed}</strong> plays ·{" "}
                      <strong>{u.totalScore}</strong> pts ({u.avgPercentage}%)
                    </td>
                    <td className="py-3.5 px-3 text-sm text-gray-600">
                      {u.lastLoginAt
                        ? new Date(u.lastLoginAt).toLocaleDateString()
                        : "Never"}
                    </td>
                    <td className="py-3.5 px-3 text-sm text-gray-600">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingUser(u);
                            setEditName(u.name);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-900 text-sm font-semibold cursor-pointer"
                        >
                          Edit Name
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(u);
                            setNewPassword("");
                            setShowPw(false);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-yellow-300 hover:bg-yellow-400 text-black text-sm font-semibold cursor-pointer"
                        >
                          Reset Password
                        </button>
                        {!isSoleAdmin && (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(u)}
                            className={`px-3 py-1.5 rounded-lg text-sm font-semibold cursor-pointer ${
                              u.isActive
                                ? "bg-red-100 hover:bg-red-200 text-red-800"
                                : "bg-green-600 hover:bg-green-700 text-white"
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
                className="block text-sm font-semibold text-gray-700 mb-1"
              >
                Email (Immutable Primary Key)
              </label>
              <input
                id="admin-edit-user-email"
                type="email"
                readOnly
                value={editingUser.email}
                className="form-control w-full rounded-xl border border-gray-300 bg-gray-100 px-3.5 py-2.5 text-gray-600"
              />
            </div>
            <div>
              <label
                htmlFor="admin-edit-user-name"
                className="block text-sm font-semibold text-gray-800 mb-1"
              >
                Full Name <span aria-hidden="true">*</span>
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
                className="form-control w-full rounded-xl border-2 border-gray-400 px-3.5 py-2.5 text-gray-900"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2.5 rounded-xl bg-gray-200 hover:bg-gray-300 text-gray-900 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={editSaving}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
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
            <p className="text-gray-700">
              Set a new password for{" "}
              <strong>{resetTarget.name}</strong> ({resetTarget.email}).
            </p>
            <div>
              <label
                htmlFor="admin-reset-pw"
                className="block text-sm font-semibold text-gray-800 mb-1"
              >
                New Password (min 6 characters) <span aria-hidden="true">*</span>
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
                  className="form-control w-full rounded-xl border-2 border-gray-400 px-3.5 py-2.5 pr-12 text-gray-900"
                />
                <button
                  type="button"
                  aria-pressed={showPw}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  onClick={() => setShowPw((p) => !p)}
                  className="absolute right-2 p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 cursor-pointer"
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
                className="px-4 py-2.5 rounded-xl bg-gray-200 hover:bg-gray-300 text-gray-900 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetSaving}
                className="px-5 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-bold cursor-pointer"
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
