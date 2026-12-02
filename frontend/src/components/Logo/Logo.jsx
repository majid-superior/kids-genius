import { Link } from "react-router-dom";

const Logo = () => {
  return (
    <Link
      to="/"
      className="inline-flex shrink-0 items-center gap-2 rounded-xl py-1 pr-1 focus-visible:outline-3 focus-visible:outline-indigo-600 transition-opacity hover:opacity-90"
      aria-label="Kids Genius Home"
    >
      <img
        src="/logo.png"
        alt="Kids Genius"
        className="h-6 sm:h-7 xl:h-8 w-auto object-contain select-none"
      />
    </Link>
  );
};

export default Logo;
