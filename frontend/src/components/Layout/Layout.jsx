import { useEffect, useRef } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { ShieldCheckIcon, SparklesIcon } from "@heroicons/react/24/solid";
import Navigation from "../Navigation/Navigation";
import Logo from "../Logo/Logo";
import { trackVisitApi } from "../../services/api";
import { useAuth } from "../../context/authContextStore";

const Layout = () => {
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();
  const lastTrackedKeyRef = useRef("");

  useEffect(() => {
    if (authLoading) return;
    if (user?.role === "ADMIN") return;

    const path = location.pathname || "/";
    if (path === "/admin" || path.startsWith("/admin/")) return;

    const trackingKey = `${path}::${user?.email || "guest"}`;
    if (lastTrackedKeyRef.current === trackingKey) return;
    lastTrackedKeyRef.current = trackingKey;

    trackVisitApi({ path }).catch(() => {
      if (lastTrackedKeyRef.current === trackingKey) {
        lastTrackedKeyRef.current = "";
      }
    });
  }, [location.pathname, user?.email, user?.role, authLoading]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FF] text-slate-900">
      {/* Keyboard Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-indigo-600 focus:px-4 focus:py-2.5 focus:text-white focus:font-bold focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Sticky Clay-Clean Header */}
      <header className="sticky top-0 z-30 bg-white/92 backdrop-blur-md border-b-2 border-indigo-100/90 shadow-[0_4px_16px_-6px_rgba(37,99,235,0.12)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 sm:h-20 flex items-center justify-between gap-4">
          <Logo />
          <Navigation />
        </div>
      </header>

      {/* Main Content Area */}
      <main id="main-content" className="flex-1 flex flex-col">
        <Outlet />
      </main>

      {/* Friendly Non-Overlapping Footer */}
      <footer className="mt-auto bg-white border-t-2 border-indigo-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <img
                src="/logo.png"
                alt="Kids Genius"
                className="h-8 w-auto object-contain self-start sm:self-auto"
              />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800 self-start sm:self-auto">
                <ShieldCheckIcon className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Kid-Safe · Ad-Free Learning (Ages 6–12)
              </span>
            </div>

            <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-bold text-slate-600">
              <Link to="/" className="hover:text-indigo-700 transition">
                Home
              </Link>
              <Link to="/quiz" className="hover:text-indigo-700 transition">
                Quizzes
              </Link>
              <Link to="/about" className="hover:text-indigo-700 transition">
                About
              </Link>
              <Link to="/contact" className="hover:text-indigo-700 transition">
                Contact
              </Link>
              {user ? (
                <Link
                  to={user.role === "ADMIN" ? "/admin" : "/dashboard"}
                  className="hover:text-indigo-700 transition"
                >
                  {user.role === "ADMIN" ? "Admin Portal" : "My Dashboard"}
                </Link>
              ) : (
                <Link to="/register" className="inline-flex items-center gap-1 text-indigo-700 hover:text-indigo-900 transition">
                  <SparklesIcon className="h-4 w-4" aria-hidden="true" />
                  Create Free Account
                </Link>
              )}
            </nav>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-slate-500">
            <p>© {new Date().getFullYear()} Kids Genius. All rights reserved.</p>
            <p>Built to spark curiosity, confidence, and joyful discovery.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
