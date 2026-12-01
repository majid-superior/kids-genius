import { Link } from "react-router-dom";
import { HomeIcon, PuzzlePieceIcon } from "@heroicons/react/24/solid";

const NotFound = () => {
  return (
    <section className="flex-1 flex items-center justify-center px-4 py-14 sm:py-20">
      <div className="kg-clay-card max-w-xl w-full p-8 sm:p-12 text-center">
        <div className="inline-flex items-center justify-center rounded-3xl bg-indigo-50 border-2 border-indigo-200 px-6 py-3 mb-6">
          <span className="font-display text-6xl sm:text-7xl font-black bg-linear-to-r from-indigo-600 via-blue-600 to-pink-500 bg-clip-text text-transparent">
            404
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-black text-slate-900 mb-3">
          Oops! This Page Went Exploring
        </h1>

        <p className="text-base sm:text-lg text-slate-600 mb-8 leading-relaxed">
          We couldn&apos;t find the page you were looking for—but there are
          plenty of fun quizzes waiting right around the corner!
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
          <Link to="/" className="kg-btn-cta w-full sm:w-auto min-h-13 px-7 py-3.5 text-lg">
            <HomeIcon className="h-5 w-5" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
          <Link to="/quiz" className="kg-btn-soft w-full sm:w-auto min-h-13 px-7 py-3.5 text-lg">
            <PuzzlePieceIcon className="h-5 w-5 text-indigo-600" aria-hidden="true" />
            <span>Play a Quiz</span>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default NotFound;
