import { Outlet } from "react-router-dom";
import "./Layout.css";
import Navigation from "../Navigation/Navigation";
import Logo from "../Logo/Logo";

const Layout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Header */}
      <header className="flex items-center justify-between px-4 md:px-8 py-2 bg-green-100 border-b-2 border-green-200">
        <div className="flex items-center">
          <Logo />
        </div>
        <div className="flex items-center">
          <Navigation />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 pb-16">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="flex justify-center p-2 bg-green-100 border-t-2 border-green-200 fixed bottom-0 w-full z-10 text-sm md:text-base">
        <p>© {new Date().getFullYear()} Kids Genius. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Layout;
