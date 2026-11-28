import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navigation from "../Navigation/Navigation";
import Logo from "../Logo/Logo";
import { trackVisitApi } from "../../services/api";

const Layout = () => {
  const location = useLocation();
  const lastTrackedPathRef = useRef("");

  useEffect(() => {
    const path = location.pathname || "/";
    if (path === "/admin" || path.startsWith("/admin/")) return;
    if (lastTrackedPathRef.current === path) return;
    lastTrackedPathRef.current = path;

    trackVisitApi({ path }).catch(() => {
      // Non-blocking background visit tracking
    });
  }, [location.pathname]);

  return (
    <div>
      {/* Header */}
      <header className="flex justify-center p-2 bg-green-100 border-b-2">
        <div className="flex items-center w-1/2 justify-start ml-2">
          <Logo />
        </div>
        <div className="flex items-center w-1/2 justify-end mr-6 md:mr-10">
          <Navigation />
        </div>
      </header>

      {/* Main Content Area */}
      <main>
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="flex justify-center p-2 bg-green-100 border-t-2 fixed bottom-0 w-full z-30">
        <p>© {new Date().getFullYear()} Kids Genius. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Layout;
