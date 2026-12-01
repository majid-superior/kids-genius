import { Link } from "react-router-dom";

const Logo = () => {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2 rounded-xl py-1 pr-2 focus-visible:outline-3 focus-visible:outline-indigo-600 transition-opacity hover:opacity-90"
      aria-label="Kids Genius Home"
    >
      <img
        src="/logo.png"
        alt="Kids Genius"
        className="h-9 sm:h-11 w-auto object-contain select-none"
      />
    </Link>
  );
};

export default Logo;
