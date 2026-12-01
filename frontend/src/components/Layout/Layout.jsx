import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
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
      // Allow retry if a transient network/cold-start error occurred
      if (lastTrackedKeyRef.current === trackingKey) {
        lastTrackedKeyRef.current = "";
      }
    });
  }, [location.pathname, user?.email, user?.role, authLoading]);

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
