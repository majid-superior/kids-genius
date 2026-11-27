import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import {
  fetchCategories,
  fetchQuestions,
  recordQuizAttempt,
} from "../services/api";
import { useAuth } from "../context/authContextStore";
import ShareResultModal from "../components/Share/ShareResultModal";

const ALL_TOPICS = {
  slug: "all",
  name: "All Topics",
  icon: "🎲",
};

const Quiz = () => {
  const { user } = useAuth();

  const [stage, setStage] = useState("select"); // "select" | "playing" | "result"
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");

  const [selectedCategory, setSelectedCategory] = useState(ALL_TOPICS);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [questionsError, setQuestionsError] = useState("");

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [wrongAnswers, setWrongAnswers] = useState([]);

  const [savedRankInfo, setSavedRankInfo] = useState(null);
  const [savingScore, setSavingScore] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const quizAbortRef = useRef(null);
  const startedAtRef = useRef(null);

  const loadCategories = useCallback(async (signal) => {
    setCategoriesLoading(true);
    setCategoriesError("");
    try {
      const data = await fetchCategories({ signal });
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err.name === "AbortError") return;
      setCategoriesError(
        err.message || "Oops! Couldn't load quiz topics right now."
      );
    } finally {
      if (!signal?.aborted) {
        setCategoriesLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadCategories(controller.signal);
    return () => {
      controller.abort();
      quizAbortRef.current?.abort();
    };
  }, [loadCategories]);

  const startQuiz = useCallback(async (categoryObj) => {
    quizAbortRef.current?.abort();
    const controller = new AbortController();
    quizAbortRef.current = controller;

    setSelectedCategory(categoryObj);
    setStage("playing");
    setQuestionsLoading(true);
    setQuestionsError("");
    setQuizQuestions([]);
    setCurrentQuestion(0);
    setScore(0);
    setWrongAnswers([]);
    setSavedRankInfo(null);

    try {
      const questions = await fetchQuestions({
        category: categoryObj.slug,
        limit: 10,
        signal: controller.signal,
      });
      setQuizQuestions(Array.isArray(questions) ? questions : []);
      startedAtRef.current = Date.now();
    } catch (err) {
      if (err.name === "AbortError") return;
      setQuestionsError(
        err.message || "Oops! Couldn't load questions right now."
      );
    } finally {
      if (!controller.signal.aborted) {
        setQuestionsLoading(false);
      }
    }
  }, []);

  const handleBackToTopics = () => {
    quizAbortRef.current?.abort();
    setStage("select");
    setQuestionsError("");
  };

  const handleAnswer = (selected) => {
    const active = quizQuestions[currentQuestion];
    if (!active) return;

    const isCorrect = selected === active.ans;
    const nextScore = isCorrect ? score + 1 : score;

    if (isCorrect) {
      setScore(nextScore);
    } else {
      setWrongAnswers((prev) => [
        ...prev,
        {
          question: active.question,
          yourAnswer: active[`option${selected}`],
          correctAnswer: active[`option${active.ans}`],
          explanation: active.definition,
        },
      ]);
    }

    const next = currentQuestion + 1;
    if (next < quizQuestions.length) {
      setCurrentQuestion(next);
    } else {
      setStage("result");
      const elapsedSec = startedAtRef.current
        ? Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
        : null;

      if (user) {
        setSavingScore(true);
        recordQuizAttempt({
          categorySlug: selectedCategory.slug,
          score: nextScore,
          totalQuestions: quizQuestions.length,
          durationSec: elapsedSec,
        })
          .then((res) => {
            setSavedRankInfo(res);
          })
          .catch(() => {
            // Non-blocking if network drops after quiz completion
          })
          .finally(() => {
            setSavingScore(false);
          });
      }
    }
  };

  const totalQuestionsCount = categories.reduce(
    (sum, cat) => sum + (cat.questionCount || 0),
    0
  );

  // 1. CATEGORY SELECTION VIEW
  if (stage === "select") {
    return (
      <div className="flex justify-center px-4 pt-10 pb-24">
        <div className="w-full max-w-5xl bg-white shadow-lg rounded-2xl p-6 xl:p-10 text-center">
          <h1 className="text-3xl xl:text-6xl font-bold text-gray-900 mb-3">
            Choose Your Quiz Topic 🎯
          </h1>
          <p className="text-xl xl:text-3xl text-gray-600 mb-8">
            Pick a topic below to play a fun 10-question round!
          </p>

          {categoriesLoading && (
            <div className="py-12 flex flex-col items-center justify-center gap-4">
              <progress
                aria-label="Loading quiz topics"
                className="loading-spinner"
              />
              <p className="text-2xl xl:text-3xl font-semibold text-gray-700">
                Loading quiz topics...
              </p>
            </div>
          )}

          {!categoriesLoading && categoriesError && (
            <div className="py-10 px-4 bg-red-50 border-2 border-red-300 rounded-2xl max-w-2xl mx-auto">
              <p className="text-2xl xl:text-3xl font-bold text-red-600 mb-2">
                Oops! Couldn&apos;t load topics right now.
              </p>
              <p className="text-lg xl:text-xl text-gray-700 mb-6">
                {categoriesError}
              </p>
              <button
                type="button"
                onClick={() => loadCategories()}
                className="bg-yellow-400 hover:bg-yellow-300 text-black text-xl xl:text-2xl font-semibold px-8 py-4 rounded-2xl shadow-md transition cursor-pointer"
              >
                Try Again
              </button>
            </div>
          )}

          {!categoriesLoading && !categoriesError && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 xl:gap-6">
              <button
                type="button"
                onClick={() => startQuiz(ALL_TOPICS)}
                className="flex flex-col items-center justify-center p-6 bg-yellow-100 hover:bg-yellow-200 border-2 border-yellow-400 rounded-2xl shadow-md hover:shadow-lg transition cursor-pointer"
              >
                <span className="text-5xl mb-3" aria-hidden="true">
                  {ALL_TOPICS.icon}
                </span>
                <span className="text-2xl xl:text-3xl font-bold text-gray-900">
                  {ALL_TOPICS.name}
                </span>
                <span className="text-lg text-gray-700 mt-1">
                  {totalQuestionsCount > 0
                    ? `${totalQuestionsCount} Questions`
                    : "Mixed Quiz"}
                </span>
              </button>

              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => startQuiz(cat)}
                  className="flex flex-col items-center justify-center p-6 bg-blue-50 hover:bg-blue-100 border-2 border-blue-300 rounded-2xl shadow-md hover:shadow-lg transition cursor-pointer"
                >
                  <span className="text-5xl mb-3" aria-hidden="true">
                    {cat.icon || "📚"}
                  </span>
                  <span className="text-2xl xl:text-3xl font-bold text-gray-900">
                    {cat.name}
                  </span>
                  <span className="text-lg text-gray-600 mt-1">
                    {cat.questionCount ?? 0} Questions
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. PLAYING VIEW
  if (stage === "playing") {
    if (questionsLoading) {
      return (
        <div className="flex justify-center px-4 pt-14 pb-24">
          <div className="flex flex-col items-center text-center w-full max-w-2xl bg-white shadow-lg rounded-2xl p-8">
            <progress
              aria-label="Loading your quiz"
              className="loading-spinner mb-4"
            />
            <h2 className="text-2xl xl:text-4xl font-bold text-gray-800">
              Loading your quiz...
            </h2>
          </div>
        </div>
      );
    }

    if (questionsError) {
      return (
        <div className="flex justify-center px-4 pt-14 pb-24">
          <div className="w-full max-w-2xl bg-white border-2 border-red-300 shadow-lg rounded-2xl p-8 text-center">
            <h2 className="text-2xl xl:text-4xl font-bold text-red-600 mb-3">
              Oops! Couldn&apos;t load questions right now.
            </h2>
            <p className="text-lg xl:text-xl text-gray-700 mb-6">
              {questionsError}
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <button
                type="button"
                onClick={() => startQuiz(selectedCategory)}
                className="bg-yellow-400 hover:bg-yellow-300 text-black text-xl xl:text-2xl font-semibold px-8 py-4 rounded-2xl shadow-md transition cursor-pointer"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={handleBackToTopics}
                className="bg-gray-200 hover:bg-gray-300 text-gray-900 text-xl xl:text-2xl font-semibold px-8 py-4 rounded-2xl transition cursor-pointer"
              >
                Choose Topic
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (quizQuestions.length === 0) {
      return (
        <div className="flex justify-center px-4 pt-14 pb-24">
          <div className="w-full max-w-2xl bg-white shadow-lg rounded-2xl p-8 text-center">
            <h2 className="text-2xl xl:text-4xl font-bold text-gray-800 mb-4">
              No active questions found for {selectedCategory.name} right now!
            </h2>
            <button
              type="button"
              onClick={handleBackToTopics}
              className="bg-yellow-400 hover:bg-yellow-300 text-black text-xl xl:text-2xl font-semibold px-8 py-4 rounded-2xl shadow-md transition cursor-pointer"
            >
              Choose Another Topic
            </button>
          </div>
        </div>
      );
    }

    const activeQuestion = quizQuestions[currentQuestion];
    const progressPercent = Math.round(
      ((currentQuestion + 1) / quizQuestions.length) * 100
    );

    return (
      <div className="flex justify-center px-4 pt-10 pb-24">
        <div className="flex flex-col text-center bg-white shadow-lg rounded-2xl p-6 xl:p-8 w-full max-w-3xl">
          <div className="flex items-center justify-between gap-2 mb-4">
            <span className="inline-flex items-center gap-2 bg-blue-100 text-blue-900 font-semibold px-4 py-1.5 rounded-full text-lg">
              <span aria-hidden="true">{selectedCategory.icon || "📚"}</span>
              {selectedCategory.name}
            </span>
            <button
              type="button"
              onClick={handleBackToTopics}
              className="text-lg text-blue-700 hover:underline font-medium cursor-pointer"
            >
              Change Topic
            </button>
          </div>

          <h2 className="text-2xl xl:text-4xl font-bold mb-3">
            Question {currentQuestion + 1} of {quizQuestions.length}
          </h2>

          <div
            className="w-full bg-gray-200 rounded-full h-3 mb-6 overflow-hidden"
            aria-hidden="true"
          >
            <div
              className="bg-blue-500 h-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <p className="text-2xl xl:text-4xl font-medium text-gray-900 mb-8">
            {activeQuestion?.question}
          </p>

          <div className="grid gap-4 xl:gap-5">
            {[
              activeQuestion?.option1,
              activeQuestion?.option2,
              activeQuestion?.option3,
              activeQuestion?.option4,
            ].map(
              (option, index) =>
                option && (
                  <button
                    key={index}
                    type="button"
                    onClick={() => handleAnswer(index + 1)}
                    className="w-full px-5 py-3.5 bg-blue-500 text-white text-2xl xl:text-4xl rounded-xl hover:bg-blue-600 transition cursor-pointer"
                  >
                    {option}
                  </button>
                )
            )}
          </div>
        </div>
      </div>
    );
  }

  // 3. RESULTS VIEW
  const pct =
    quizQuestions.length > 0
      ? Math.round((score / quizQuestions.length) * 100)
      : 0;

  return (
    <div className="flex justify-center px-4 pt-10 pb-24">
      <div className="flex flex-col text-center bg-white shadow-lg rounded-2xl p-6 xl:p-10 w-full max-w-5xl">
        <div className="mb-3">
          <span className="inline-flex items-center gap-2 bg-blue-100 text-blue-900 font-semibold px-4 py-1.5 rounded-full text-lg">
            <span aria-hidden="true">{selectedCategory.icon || "📚"}</span>
            {selectedCategory.name}
          </span>
        </div>

        <h2 className="text-3xl xl:text-6xl font-bold mb-3">
          Quiz Completed 🎉
        </h2>

        <p className="text-2xl xl:text-4xl mb-4">
          Your Score: <span className="font-bold">{score}</span> /{" "}
          {quizQuestions.length} ({pct}%)
        </p>

        {user ? (
          <div
            role="status"
            className="mb-6 mx-auto max-w-xl rounded-xl bg-green-50 border border-green-300 px-5 py-3 text-green-900 font-semibold text-lg"
          >
            {savingScore
              ? "Saving your score to your dashboard..."
              : savedRankInfo?.rank
                ? `🏆 Saved to your Quiz History! Your Leaderboard Rank: #${savedRankInfo.rank} of ${savedRankInfo.totalRankedPlayers}`
                : "✅ Saved to your Quiz Participation History!"}
          </div>
        ) : (
          <div className="mb-6 mx-auto max-w-xl rounded-xl bg-blue-50 border border-blue-200 px-5 py-3 text-gray-800 text-lg">
            Want to track your quiz history and climb the Leaderboard?{" "}
            <Link to="/login" className="text-blue-700 font-bold hover:underline">
              Sign In
            </Link>{" "}
            or{" "}
            <Link
              to="/register"
              className="text-blue-700 font-bold hover:underline"
            >
              Register
            </Link>
            !
          </div>
        )}

        {wrongAnswers.length === 0 ? (
          <p className="text-2xl xl:text-4xl mb-10 text-green-600 font-bold">
            Perfect! You got all answers correct! 🎉
          </p>
        ) : (
          <div className="mb-10 text-left">
            <h3
              id="wrong-answers-heading"
              className="text-2xl xl:text-4xl font-bold mb-4 text-red-600 text-center"
            >
              Questions You Got Wrong:
            </h3>

            <div
              tabIndex={0}
              role="region"
              aria-labelledby="wrong-answers-heading"
              className="wrong-answers-table-wrapper rounded-xl border border-gray-200 p-1"
            >
              <table className="wrong-answers-table bg-white">
                <thead>
                  <tr className="bg-gray-100">
                    <th
                      scope="col"
                      className="py-3 px-4 border-b text-xl xl:text-2xl text-left font-bold text-gray-800"
                    >
                      Question
                    </th>
                    <th
                      scope="col"
                      className="py-3 px-4 border-b text-xl xl:text-2xl text-left font-bold text-gray-800"
                    >
                      Your Answer
                    </th>
                    <th
                      scope="col"
                      className="py-3 px-4 border-b text-xl xl:text-2xl text-left font-bold text-gray-800"
                    >
                      Correct Answer
                    </th>
                    <th
                      scope="col"
                      className="py-3 px-4 border-b text-xl xl:text-2xl text-left font-bold text-gray-800"
                    >
                      Explanation
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {wrongAnswers.map((item, index) => (
                    <tr key={index} className="border-b border-gray-200">
                      <th
                        scope="row"
                        className="py-3 px-4 text-xl text-gray-900 font-semibold text-left align-top"
                      >
                        {item.question}
                      </th>
                      <td className="py-3 px-4 text-xl text-red-600 font-medium align-top">
                        {item.yourAnswer}
                      </td>
                      <td className="py-3 px-4 text-xl text-green-600 font-medium align-top">
                        {item.correctAnswer}
                      </td>
                      <td className="py-3 px-4 text-lg xl:text-xl text-gray-800 align-top">
                        {item.explanation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-4 mb-4">
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="px-7 py-4 bg-indigo-600 text-white text-xl xl:text-2xl font-semibold rounded-2xl hover:bg-indigo-700 shadow-md transition cursor-pointer"
          >
            📣 Share Result
          </button>
          <button
            type="button"
            onClick={() => startQuiz(selectedCategory)}
            className="px-7 py-4 bg-green-500 text-white text-xl xl:text-2xl font-semibold rounded-2xl hover:bg-green-600 shadow-md transition cursor-pointer"
          >
            Restart Quiz
          </button>
          <button
            type="button"
            onClick={handleBackToTopics}
            className="px-7 py-4 bg-yellow-400 text-black text-xl xl:text-2xl font-semibold rounded-2xl hover:bg-yellow-300 shadow-md transition cursor-pointer"
          >
            Choose Topic
          </button>
          {user && (
            <Link
              to={user.role === "ADMIN" ? "/admin" : "/dashboard"}
              className="px-7 py-4 bg-blue-100 text-blue-900 text-xl xl:text-2xl font-semibold rounded-2xl hover:bg-blue-200 transition"
            >
              My Dashboard
            </Link>
          )}
        </div>
      </div>

      <ShareResultModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        shareData={{
          headline: `${selectedCategory.icon || "📚"} ${selectedCategory.name} Quiz`,
          text: `🎉 I scored ${score}/${quizQuestions.length} (${pct}%) in ${selectedCategory.name} on Kids Genius!${
            savedRankInfo?.rank ? ` I'm ranked #${savedRankInfo.rank} on the Leaderboard!` : ""
          } Think you can beat my score?`,
        }}
      />
    </div>
  );
};

export default Quiz;
