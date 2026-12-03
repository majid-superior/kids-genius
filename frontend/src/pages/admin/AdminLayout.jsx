import { NavLink, Outlet } from "react-router-dom";
import {
  CalendarDaysIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  QuestionMarkCircleIcon,
  TagIcon,
  UsersIcon,
} from "@heroicons/react/24/solid";
import { useAuth } from "../../context/authContextStore";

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
  const { user } = useAuth();

  return (
    <div className="px-2.5 sm:px-5 lg:px-8 py-3 sm:py-6">
      <div className="max-w-7xl mx-auto space-y-3.5 sm:space-y-5">
        <section className="rounded-2xl sm:rounded-[2rem] bg-slate-900 text-white p-4 sm:p-6 shadow-xl border-2 border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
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

        <Outlet />
      </div>
    </div>
  );
};

export default AdminLayout;
