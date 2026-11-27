import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import { useAuth } from "../../context/authContextStore";

const BASE_NAV_ITEMS = [
  { to: "/", label: "Home", end: true },
  { to: "/quiz", label: "Quiz", end: false },
  { to: "/about", label: "About", end: false },
  { to: "/contact", label: "Contact", end: false },
];

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardItem = user
    ? user.role === "ADMIN"
      ? { to: "/admin", label: "Admin Panel", end: false }
      : { to: "/dashboard", label: "My Dashboard", end: false }
    : null;

  const navItems = dashboardItem
    ? [...BASE_NAV_ITEMS, dashboardItem]
    : BASE_NAV_ITEMS;

  const handleLogout = () => {
    logout();
    setIsOpen(false);
    navigate("/login");
  };

  return (
    <nav aria-label="Primary">
      {/* Hamburger Button (Mobile) */}
      <button
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
        className="lg:hidden text-gray-700 p-1 cursor-pointer"
      >
        <Bars3Icon className="h-8 w-8" aria-hidden="true" />
      </button>

      {/* Desktop Menu */}
      <div className="hidden lg:flex items-center gap-5 text-lg font-medium">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className="nav-link hover:text-blue-600 transition"
          >
            {item.label}
          </NavLink>
        ))}

        {user ? (
          <div className="flex items-center gap-3 pl-2 border-l-2 border-green-300">
            <span className="text-sm font-bold px-3 py-1 rounded-full bg-blue-100 text-blue-900">
              {user.role === "ADMIN" ? "🛡️ Admin" : `👋 ${user.name.split(" ")[0]}`}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-1.5 rounded-xl bg-gray-800 hover:bg-black text-white text-base font-semibold transition cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3 pl-2 border-l-2 border-green-300">
            <NavLink
              to="/login"
              className="nav-link hover:text-blue-600 transition"
            >
              Sign In
            </NavLink>
            <NavLink
              to="/register"
              className="px-4 py-1.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-bold shadow-sm transition"
            >
              Register
            </NavLink>
          </div>
        )}
      </div>

      {/* Mobile Drawer Menu */}
      <div
        className={`fixed top-0 left-0 h-full w-4/5 max-w-xs bg-white shadow-lg transform ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } transition-transform duration-300 ease-in-out z-50 lg:hidden`}
      >
        <div className="flex justify-between items-center p-4 border-b">
          <span className="text-lg font-bold">Menu</span>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setIsOpen(false)}
            className="text-gray-700 p-1 cursor-pointer"
          >
            <XMarkIcon className="h-8 w-8" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-4 p-4 text-lg font-medium">
          {user && (
            <div className="rounded-xl bg-blue-50 border border-blue-200 p-3">
              <p className="font-bold text-gray-900">{user.name}</p>
              <p className="text-sm text-gray-600 break-all">{user.email}</p>
              <span className="inline-block mt-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-600 text-white">
                {user.role}
              </span>
            </div>
          )}

          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className="nav-link hover:text-blue-600 transition"
              onClick={() => setIsOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}

          <div className="pt-3 border-t border-gray-200 flex flex-col gap-3">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2.5 rounded-xl bg-gray-800 hover:bg-black text-white font-semibold cursor-pointer"
              >
                Sign Out
              </button>
            ) : (
              <>
                <NavLink
                  to="/login"
                  onClick={() => setIsOpen(false)}
                  className="w-full py-2.5 text-center rounded-xl border-2 border-blue-500 text-blue-700 font-bold"
                >
                  Sign In
                </NavLink>
                <NavLink
                  to="/register"
                  onClick={() => setIsOpen(false)}
                  className="w-full py-2.5 text-center rounded-xl bg-yellow-400 text-black font-bold"
                >
                  Register
                </NavLink>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Overlay when menu is open */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black opacity-30 z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}
    </nav>
  );
};

export default Navigation;
