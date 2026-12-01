import { NavLink, Outlet } from "react-router-dom";
import {
  ChartBarIcon,
  QuestionMarkCircleIcon,
  TagIcon,
  UsersIcon,
} from "@heroicons/react/24/solid";
import { useAuth } from "../../context/authContextStore";

const ADMIN_TABS = [
  {
    to: "/admin",
    label: "Analytics & Leaderboard",
    end: true,
    icon: ChartBarIcon,
  },
  { to: "/admin/users", label: "Manage Users", end: false, icon: UsersIcon },
  { to: "/admin/topics", label: "Quiz Topics", end: false, icon: TagIcon },
  {
    to: "/admin/questions",
    label: "Questions",
    end: false,
    icon: QuestionMarkCircleIcon,
  },
];

const AdminLayout = () => {
  const { user } = useAuth();

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-7">
      <div className="max-w-7xl mx-auto space-y-6">
        <section className="rounded-[2rem] bg-slate-900 text-white p-6 sm:p-8 shadow-xl border-2 border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-4xl font-black tracking-tight">
                Kids Genius Control Center
              </h1>
              <p className="text-indigo-200 mt-1 text-sm sm:text-base">
                Signed in as{" "}
                <span className="font-bold text-white">{user?.name}</span> (
                {user?.email})
              </p>
            </div>
          </div>

          <nav
            aria-label="Admin sections"
            className="flex flex-wrap gap-2 mt-6 pt-5 border-t border-white/15"
          >
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  end={tab.end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 min-h-11 px-4 py-2 rounded-xl font-display font-extrabold text-sm sm:text-base transition ${
                      isActive
                        ? "bg-yellow-400 text-slate-950 shadow-sm"
                        : "bg-white/10 text-indigo-50 hover:bg-white/20"
                    }`
                  }
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{tab.label}</span>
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
