import { Link } from "react-router-dom";
import { HomeIcon, PuzzlePieceIcon } from "@heroicons/react/24/solid";

const NotFound = () => {
  return (
    <section className="flex-1 flex items-center justify-center px-2.5 sm:px-4 py-8 sm:py-16">
      <div className="kg-clay-card max-w-xl w-full p-5 sm:p-10 text-center">
        <div className="inline-flex items-center justify-center rounded-2xl sm:rounded-3xl bg-indigo-50 border-2 border-indigo-200 px-5 py-2 sm:px-6 sm:py-3 mb-4 sm:mb-5">
          <span className="font-display text-5xl sm:text-6xl lg:text-7xl font-black text-indigo-600">
            404
          </span>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 mb-2 sm:mb-3">
          Oops! This Page Went Exploring
        </h1>

        <p className="text-sm sm:text-base lg:text-lg text-slate-600 mb-5 sm:mb-7 leading-relaxed">
          We couldn&apos;t find the page you were looking for—but there are
          plenty of fun quizzes waiting right around the corner!
        </p>

        <div className="grid grid-cols-2 sm:flex sm:flex-row items-center justify-center gap-2.5 sm:gap-3.5">
          <Link to="/" className="kg-btn-cta w-full sm:w-auto min-h-11 sm:min-h-12 px-4 sm:px-6 py-2.5 text-sm sm:text-base whitespace-nowrap">
            <HomeIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
          <Link to="/quiz" className="kg-btn-soft w-full sm:w-auto min-h-11 sm:min-h-12 px-4 sm:px-6 py-2.5 text-sm sm:text-base whitespace-nowrap">
            <PuzzlePieceIcon className="h-4 w-4 sm:h-5 sm:w-5 text-indigo-600 shrink-0" aria-hidden="true" />
            <span>Play a Quiz</span>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default NotFound;
