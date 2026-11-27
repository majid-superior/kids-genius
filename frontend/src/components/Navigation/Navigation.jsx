import { useState } from "react";
import { NavLink } from "react-router-dom";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";

const NAV_ITEMS = [
  { to: "/", label: "Home", end: true },
  { to: "/quiz", label: "Quiz", end: false },
  { to: "/about", label: "About", end: false },
  { to: "/contact", label: "Contact", end: false },
];

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav aria-label="Primary">
      {/* Hamburger Button (Mobile) */}
      <button
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
        className="md:hidden text-gray-700 p-1 cursor-pointer"
      >
        <Bars3Icon className="h-8 w-8" aria-hidden="true" />
      </button>

      {/* Desktop Menu */}
      <div className="hidden md:flex gap-6 text-lg font-medium">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className="nav-link hover:text-blue-600 transition"
          >
            {item.label}
          </NavLink>
        ))}
      </div>

      {/* Mobile Drawer Menu */}
      <div
        className={`fixed top-0 left-0 h-full w-3/5 max-w-xs bg-white shadow-lg transform ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } transition-transform duration-300 ease-in-out z-50 md:hidden`}
      >
        <div className="flex justify-between items-center p-3 border-b">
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
          {NAV_ITEMS.map((item) => (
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
        </div>
      </div>

      {/* Overlay when menu is open */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black opacity-30 z-40 md:hidden"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}
    </nav>
  );
};

export default Navigation;
