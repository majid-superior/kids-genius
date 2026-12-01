import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../context/authContextStore";

const ADMIN_TABS = [
  { to: "/admin", label: "📊 Analytics & Leaderboard", end: true },
  { to: "/admin/users", label: "👥 Manage Users", end: false },
  { to: "/admin/topics", label: "🏷️ Quiz Topics", end: false },
  { to: "/admin/questions", label: "❓ Questions", end: false },
];

const AdminLayout = () => {
  const { user } = useAuth();

  return (
    <div className="max-w-7xl mx-auto px-4 pt-6 pb-28 space-y-6">
      <section className="rounded-3xl bg-linear-to-r from-indigo-700 to-blue-700 text-white p-6 sm:p-7 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="inline-block bg-yellow-400 text-black text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full mb-2">
              🛡️ Administrator Portal
            </span>
            <h1 className="text-2xl sm:text-4xl font-bold">
              Kids Genius Control Center
            </h1>
            <p className="text-blue-100 mt-1">
              Signed in as <span className="font-semibold">{user?.name}</span> (
              {user?.email})
            </p>
          </div>
          {/* <div className="bg-white/15 rounded-2xl px-4 py-3 text-sm text-blue-50 max-w-xs">
            Soft-Delete Policy Active: Users, Topics, and Questions are toggled{" "}
            <strong className="text-white">Active / Deactive</strong>—nothing is
            permanently deleted.
          </div> */}
        </div>

        <nav
          aria-label="Admin sections"
          className="flex flex-wrap gap-2 mt-6 pt-4 border-t border-white/20"
        >
          {ADMIN_TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `px-4 py-2.5 rounded-xl font-bold text-base transition ${
                  isActive
                    ? "bg-yellow-400 text-black shadow"
                    : "bg-white/10 text-white hover:bg-white/20"
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </section>

      <Outlet />
    </div>
  );
};

export default AdminLayout;
