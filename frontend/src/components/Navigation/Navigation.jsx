import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Bars3Icon,
  XMarkIcon,
  ShieldCheckIcon,
  ArrowRightOnRectangleIcon,
  SparklesIcon,
  HomeIcon,
  PuzzlePieceIcon,
  InformationCircleIcon,
  ChatBubbleLeftRightIcon,
  ChartBarSquareIcon,
  TrophyIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../../context/authContextStore";

const BASE_NAV_ITEMS = [
  { to: "/", label: "Home", end: true, icon: HomeIcon },
  { to: "/quiz", label: "Quizzes", end: false, icon: PuzzlePieceIcon },
  { to: "/leaderboard", label: "Leaderboard", end: false, icon: TrophyIcon },
  { to: "/about", label: "About", end: false, icon: InformationCircleIcon },
  { to: "/contact", label: "Contact", end: false, icon: ChatBubbleLeftRightIcon },
];

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "K";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const openBtnRef = useRef(null);
  const closeBtnRef = useRef(null);

  const closeDrawer = ({ restoreFocus = false } = {}) => {
    setIsOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => openBtnRef.current?.focus());
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        requestAnimationFrame(() => openBtnRef.current?.focus());
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const dashboardItem = user
    ? user.role === "ADMIN"
      ? {
          to: "/admin",
          label: "Admin",
          end: false,
          icon: ShieldCheckIcon,
        }
      : {
          to: "/dashboard",
          label: "Dashboard",
          end: false,
          icon: ChartBarSquareIcon,
        }
    : null;

  const navItems = dashboardItem
    ? [...BASE_NAV_ITEMS, dashboardItem]
    : BASE_NAV_ITEMS;

  const handleLogout = () => {
    logout();
    setIsOpen(false);
    navigate("/login");
  };

  const mobileDrawer =
    isOpen && typeof document !== "undefined"
      ? createPortal(
          <div className="lg:hidden">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs z-40"
              onClick={() => closeDrawer({ restoreFocus: true })}
              aria-hidden="true"
            />

            {/* Slide-out Drawer */}
            <div
              id="mobile-nav-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Site navigation"
              className="fixed inset-y-0 right-0 w-4/5 max-w-xs bg-white border-l-2 border-indigo-100 shadow-2xl z-50 flex flex-col"
            >
              <div className="flex justify-between items-center px-5 py-4 border-b-2 border-indigo-50 bg-[#F8FAFF]">
                <span className="font-display text-xl font-extrabold text-slate-900">
                  Explore
                </span>
                <button
                  ref={closeBtnRef}
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => closeDrawer({ restoreFocus: true })}
                  className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <XMarkIcon className="h-6 w-6" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto flex flex-col gap-2 p-4">
                {user && (
                  <div className="rounded-2xl bg-indigo-50/80 border-2 border-indigo-100 p-4 mb-2">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-display text-sm font-black text-white"
                      >
                        {getInitials(user.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="font-display font-extrabold text-slate-900 truncate">
                          {user.name}
                        </p>
                        <p className="text-xs text-slate-600 truncate">
                          {user.email}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 mt-2.5 text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-600 text-white">
                      {user.role === "ADMIN" && (
                        <ShieldCheckIcon
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      )}
                      {user.role}
                    </span>
                  </div>
                )}

                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className="nav-link w-full min-h-12 px-4 text-base"
                      onClick={() => closeDrawer()}
                    >
                      <Icon className="h-5 w-5 opacity-80" aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}

                <div className="mt-auto pt-4 border-t-2 border-indigo-50 flex flex-col gap-3">
                  {user ? (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="kg-btn-soft w-full min-h-12 px-4 py-2.5 text-base"
                    >
                      <ArrowRightOnRectangleIcon
                        className="h-5 w-5"
                        aria-hidden="true"
                      />
                      <span>Sign Out</span>
                    </button>
                  ) : (
                    <>
                      <NavLink
                        to="/login"
                        onClick={() => closeDrawer()}
                        className="kg-btn-soft w-full min-h-12 px-4 py-2.5 text-base"
                      >
                        Sign In
                      </NavLink>
                      <NavLink
                        to="/register"
                        onClick={() => closeDrawer()}
                        className="kg-btn-cta w-full min-h-12 px-4 py-2.5 text-base"
                      >
                        <SparklesIcon className="h-5 w-5" aria-hidden="true" />
                        <span>Join Free</span>
                      </NavLink>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <nav aria-label="Primary">
      {/* Hamburger Button (Mobile & Tablet) */}
      <button
        ref={openBtnRef}
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={isOpen}
        aria-controls="mobile-nav-drawer"
        onClick={() => setIsOpen(true)}
        className="lg:hidden inline-flex items-center justify-center min-h-12 min-w-12 rounded-xl border-2 border-indigo-100 bg-indigo-50/70 text-slate-800 hover:bg-indigo-100 transition cursor-pointer"
      >
        <Bars3Icon className="h-7 w-7" aria-hidden="true" />
      </button>

      {/* Desktop Menu */}
      <div className="hidden lg:flex items-center gap-1.5 text-base">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className="nav-link"
            >
              <Icon className="h-5 w-5 opacity-80" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        {user ? (
          <div className="flex items-center gap-2.5 ml-3 pl-4 border-l-2 border-indigo-100">
            <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1.5 text-sm font-bold text-indigo-950">
              {user.role === "ADMIN" ? (
                <ShieldCheckIcon
                  className="h-4 w-4 text-indigo-600"
                  aria-hidden="true"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs font-extrabold text-white"
                >
                  {getInitials(user.name)}
                </span>
              )}
              <span className="max-w-28 truncate">
                {user.role === "ADMIN" ? "Admin" : user.name.split(" ")[0]}
              </span>
            </span>

            <button
              type="button"
              onClick={handleLogout}
              className="kg-btn-soft px-3.5 py-2 text-sm min-h-11"
            >
              <ArrowRightOnRectangleIcon className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 ml-3 pl-4 border-l-2 border-indigo-100">
            <NavLink to="/login" className="nav-link">
              Sign In
            </NavLink>
            <NavLink
              to="/register"
              className="kg-btn-cta px-4 py-2 text-sm min-h-11"
            >
              <SparklesIcon className="h-4 w-4" aria-hidden="true" />
              <span>Join Free</span>
            </NavLink>
          </div>
        )}
      </div>

      {mobileDrawer}
    </nav>
  );
};

export default Navigation;
