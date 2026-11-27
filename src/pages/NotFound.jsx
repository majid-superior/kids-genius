import { Link } from "react-router-dom";
import { HomeIcon } from "@heroicons/react/24/outline";

const NotFound = () => {
  return (
    <section className="flex flex-col items-center justify-center text-center px-6 py-20 xl:py-32 bg-green-50">
      {/* Big 404 */}
      <div className="text-8xl xl:text-9xl font-bold text-blue-500 mb-6">
        404
      </div>

      {/* Friendly heading */}
      <h1 className="text-3xl xl:text-5xl font-bold text-gray-800 mb-4">
        Oops! Page Not Found
      </h1>

      {/* Message */}
      <p className="text-xl xl:text-2xl text-gray-600 mb-10 max-w-xl">
        The page you're looking for doesn't exist. Let's head back and keep
        learning!
      </p>

      {/* Back to Home button */}
      <Link
        to="/"
        className="inline-flex items-center justify-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-black text-xl xl:text-2xl font-semibold px-8 py-4 rounded-2xl shadow-lg transition"
      >
        <HomeIcon className="h-6 w-6" />
        Back to Home
      </Link>
    </section>
  );
};

export default NotFound;
