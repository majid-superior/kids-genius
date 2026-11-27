import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import { useAuth } from "../../context/AuthContext";

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    setIsOpen(false);
    await logout();
    navigate("/");
  };

  return (
    <nav aria-label="Main navigation">
      {/* Hamburger Button (Mobile) */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open menu"
        className="md:hidden text-gray-800 p-1"
      >
        <Bars3Icon className="h-8 w-8" />
      </button>

      {/* Desktop Menu */}
      <div className="hidden md:flex items-center gap-5 font-medium text-gray-800">
        <Link to="/" className="hover:text-blue-600 transition">
          Home
        </Link>
        <Link to="/quiz" className="hover:text-blue-600 transition">
          Quiz
        </Link>
        <Link to="/about" className="hover:text-blue-600 transition">
          About
        </Link>
        <Link to="/contact" className="hover:text-blue-600 transition">
          Contact
        </Link>

        {user ? (
          <>
            <Link to="/dashboard" className="hover:text-blue-600 transition font-semibold">
              My Scores
            </Link>
            {user.role === "admin" && (
              <Link
                to="/admin"
                className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition font-semibold"
              >
                Admin
              </Link>
            )}
            <span className="text-sm text-gray-600 hidden lg:inline">
              Hi, <strong className="text-gray-900">{user.name}</strong>
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg border border-gray-400 hover:bg-white text-gray-800 transition cursor-pointer"
            >
              Sign Out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="hover:text-blue-600 transition font-semibold">
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-4 py-1.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-semibold shadow-sm transition"
            >
              Sign Up
            </Link>
          </>
        )}
      </div>

      {/* Mobile Drawer Menu */}
      <div
        className={`fixed top-0 left-0 h-full w-64 bg-white shadow-xl transform ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } transition-transform duration-300 ease-in-out z-50`}
      >
        <div className="flex justify-between items-center p-4 border-b">
          <span className="text-lg font-bold text-gray-900">Kids Genius</span>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close menu"
            className="text-gray-700"
          >
            <XMarkIcon className="h-7 w-7" />
          </button>
        </div>

        <div className="flex flex-col gap-4 p-4 text-lg font-medium">
          {user && (
            <div className="pb-3 border-b text-sm text-gray-600">
              Signed in as <strong className="text-gray-900 block">{user.name}</strong>
              <span className="inline-block mt-1 px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-800 uppercase font-semibold">
                {user.role}
              </span>
            </div>
          )}

          <Link to="/" className="hover:text-blue-600" onClick={() => setIsOpen(false)}>
            Home
          </Link>
          <Link to="/quiz" className="hover:text-blue-600" onClick={() => setIsOpen(false)}>
            Quiz
          </Link>
          <Link to="/about" className="hover:text-blue-600" onClick={() => setIsOpen(false)}>
            About
          </Link>
          <Link to="/contact" className="hover:text-blue-600" onClick={() => setIsOpen(false)}>
            Contact
          </Link>

          {user ? (
            <>
              <Link
                to="/dashboard"
                className="hover:text-blue-600 font-semibold"
                onClick={() => setIsOpen(false)}
              >
                My Scores
              </Link>
              {user.role === "admin" && (
                <Link
                  to="/admin"
                  className="text-indigo-700 font-bold hover:text-indigo-800"
                  onClick={() => setIsOpen(false)}
                >
                  Admin Dashboard
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="mt-2 w-full py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold text-left px-3"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="hover:text-blue-600 font-semibold"
                onClick={() => setIsOpen(false)}
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="text-center py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-semibold"
                onClick={() => setIsOpen(false)}
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Overlay when menu is open */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/35 z-40 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </nav>
  );
};

export default Navigation;
