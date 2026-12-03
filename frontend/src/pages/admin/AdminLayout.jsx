import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  ArrowPathIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  CheckCircleIcon,
  Cog6ToothIcon,
  ExclamationTriangleIcon,
  QuestionMarkCircleIcon,
  TagIcon,
  UsersIcon,
} from "@heroicons/react/24/solid";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { useAuth } from "../../context/authContextStore";
import ModalDialog from "../../components/Modal/ModalDialog";
import { resetAdminDatabase, saveAuthSession } from "../../services/api";

const REQUIRED_RESET_PHRASE = "DB RESET";

const ADMIN_TABS = [
  {
    to: "/admin",
    label: "Analytics & Leaderboard",
    shortLabel: "Analytics",
    end: true,
    icon: ChartBarIcon,
  },
  { to: "/admin/users", label: "Manage Users", shortLabel: "Users", end: false, icon: UsersIcon },
  { to: "/admin/topics", label: "Quiz Topics", shortLabel: "Topics", end: false, icon: TagIcon },
  {
    to: "/admin/questions",
    label: "Questions",
    shortLabel: "Questions",
    end: false,
    icon: QuestionMarkCircleIcon,
  },
  {
    to: "/admin/events",
    label: "Events & Rewards",
    shortLabel: "Events",
    end: false,
    icon: CalendarDaysIcon,
  },
  {
    to: "/admin/settings",
    label: "Quiz Settings",
    shortLabel: "Settings",
    end: false,
    icon: Cog6ToothIcon,
  },
];

const AdminLayout = () => {
  const { user, updateLocalUser } = useAuth();
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetSuccessBanner, setResetSuccessBanner] = useState("");
  const [resetRevision, setResetRevision] = useState(0);

  const isConfirmed = confirmText === REQUIRED_RESET_PHRASE;

  const openResetModal = () => {
    setConfirmText("");
    setResetError("");
    setResetModalOpen(true);
  };

  const closeResetModal = () => {
    if (resetting) return;
    setResetModalOpen(false);
    setConfirmText("");
    setResetError("");
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    if (!isConfirmed || resetting) return;

    setResetting(true);
    setResetError("");
    try {
      const result = await resetAdminDatabase(confirmText);
      if (result?.token && result?.admin) {
        saveAuthSession(result.token, result.admin);
        updateLocalUser(result.admin);
      } else if (result?.admin) {
        updateLocalUser(result.admin);
      }

      setResetModalOpen(false);
      setConfirmText("");
      setResetSuccessBanner(
        result?.message ||
          "Database reset complete. Admin account, 50 categories, and all questions have been re-seeded."
      );
      setResetRevision((prev) => prev + 1);
    } catch (err) {
      setResetError(err.message || "Failed to reset database.");
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="px-2.5 sm:px-5 lg:px-8 py-3 sm:py-6">
      <div className="max-w-7xl mx-auto space-y-3.5 sm:space-y-5">
        <section className="rounded-2xl sm:rounded-[2rem] bg-slate-900 text-white p-4 sm:p-6 shadow-xl border-2 border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-3xl font-black tracking-tight">
                Kids Genius Control Center
              </h1>
              <p className="text-indigo-200 mt-0.5 text-xs sm:text-sm truncate">
                Signed in as{" "}
                <span className="font-bold text-white">{user?.name}</span> (
                {user?.email})
              </p>
            </div>

            <button
              type="button"
              onClick={openResetModal}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-9 sm:min-h-10 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-rose-600 hover:bg-rose-500 active:translate-y-0.5 text-white border-2 border-rose-400/70 shadow-sm font-display font-extrabold text-xs sm:text-sm whitespace-nowrap shrink-0 transition cursor-pointer self-start sm:self-center"
            >
              <ExclamationTriangleIcon
                className="h-4 w-4 sm:h-5 sm:w-5 shrink-0"
                aria-hidden="true"
              />
              <span>Reset Database</span>
            </button>
          </div>

          <nav
            aria-label="Admin sections"
            className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5 sm:gap-2 mt-3.5 sm:mt-5 pt-3.5 sm:pt-4 border-t border-white/15"
          >
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  end={tab.end}
                  className={({ isActive }) =>
                    `inline-flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 min-h-9 sm:min-h-10 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl font-display font-extrabold text-xs sm:text-sm whitespace-nowrap transition ${
                      isActive
                        ? "bg-yellow-400 text-slate-950 shadow-sm"
                        : "bg-white/10 text-indigo-50 hover:bg-white/20"
                    }`
                  }
                >
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </section>

        {resetSuccessBanner && (
          <div
            role="status"
            className="rounded-xl sm:rounded-2xl bg-emerald-50 border-2 border-emerald-300 px-4 py-3 text-emerald-950 flex items-start justify-between gap-3 shadow-sm"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircleIcon
                className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-xs sm:text-sm font-bold leading-relaxed">
                {resetSuccessBanner}
              </p>
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setResetSuccessBanner("")}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
            >
              <XMarkIcon className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div key={resetRevision}>
          <Outlet />
        </div>
      </div>

      <ModalDialog
        open={resetModalOpen}
        onClose={closeResetModal}
        title="Reset & Re-seed Database"
        maxWidthClass="max-w-lg"
        preventClose={resetting}
      >
        <form onSubmit={handleConfirmReset} className="space-y-4">
          <div className="rounded-xl border-2 border-rose-200 bg-rose-50 p-3.5 sm:p-4 space-y-2.5 text-rose-950">
            <div className="flex items-start gap-2.5">
              <ExclamationTriangleIcon
                className="h-6 w-6 text-rose-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-display font-black text-sm sm:text-base text-rose-800">
                  Danger: This action permanently deletes ALL data!
                </p>
                <p className="text-xs sm:text-sm text-rose-900 leading-relaxed">
                  Every user account, quiz attempt, daily visitor record,
                  leaderboard score, event, participant, winner, custom topic,
                  custom question, and setting will be wiped.
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-white/80 border border-rose-200 p-3 text-xs sm:text-sm text-slate-800 space-y-1">
              <p className="font-display font-extrabold text-slate-900">
                The database will immediately be re-seeded with:
              </p>
              <ul className="list-disc pl-5 space-y-0.5 text-slate-700">
                <li>
                  Admin account:{" "}
                  <code className="font-bold text-slate-900">
                    majid.superior@gmail.com
                  </code>{" "}
                  (password reset to{" "}
                  <code className="font-bold text-slate-900">P@ssw0rd</code>)
                </li>
                <li>All <strong>50</strong> default quiz categories</li>
                <li>All default questions from the question bank</li>
                <li>Default quiz &amp; leaderboard settings</li>
              </ul>
            </div>
          </div>

          {resetError && (
            <div
              role="alert"
              className="rounded-xl border-2 border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-rose-800"
            >
              {resetError}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="db-reset-confirm-input"
              className="block font-display text-sm sm:text-base font-extrabold text-slate-900"
            >
              Type{" "}
              <code className="rounded-md bg-rose-100 px-1.5 py-0.5 text-rose-800 font-black tracking-wide">
                {REQUIRED_RESET_PHRASE}
              </code>{" "}
              to confirm
            </label>
            <input
              id="db-reset-confirm-input"
              type="text"
              value={confirmText}
              onChange={(e) => {
                setConfirmText(e.target.value);
                if (resetError) setResetError("");
              }}
              placeholder={REQUIRED_RESET_PHRASE}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              disabled={resetting}
              className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3.5 py-2 font-mono text-sm sm:text-base font-bold tracking-wider text-slate-900 disabled:bg-slate-100 disabled:text-slate-400"
            />
            <p
              className={`text-xs font-semibold ${
                isConfirmed ? "text-emerald-700" : "text-slate-500"
              }`}
            >
              {isConfirmed
                ? "Confirmation matched. You can now run the database reset."
                : `Enter "${REQUIRED_RESET_PHRASE}" exactly (uppercase) to unlock the button.`}
            </p>
          </div>

          {resetting && (
            <div
              role="status"
              className="rounded-xl border-2 border-amber-200 bg-amber-50 px-3.5 py-2.5 flex items-center gap-2.5 text-xs sm:text-sm font-bold text-amber-950"
            >
              <ArrowPathIcon
                className="h-4 w-4 text-amber-700 animate-spin shrink-0"
                aria-hidden="true"
              />
              <span>
                Deleting all data and re-seeding Admin, 50 categories, and all
                questions. Please wait...
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={closeResetModal}
              disabled={resetting}
              className="kg-btn-soft min-h-10 px-4 py-2 text-xs sm:text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isConfirmed || resetting}
              className="inline-flex items-center justify-center gap-2 min-h-10 px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 active:translate-y-0.5 text-white border-2 border-rose-700 shadow-[0_3px_0_#9f1239] font-display font-extrabold text-xs sm:text-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-rose-600 disabled:active:translate-y-0"
            >
              {resetting ? (
                <>
                  <ArrowPathIcon
                    className="h-4 w-4 animate-spin shrink-0"
                    aria-hidden="true"
                  />
                  <span>Resetting Database...</span>
                </>
              ) : (
                <>
                  <ExclamationTriangleIcon
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Confirm DB Reset</span>
                </>
              )}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};

export default AdminLayout;
