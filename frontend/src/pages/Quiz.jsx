import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import {
  fetchCategories,
  fetchQuestions,
  recordQuizAttempt,
  recordGuestQuizAttemptApi,
} from "../services/api";
import {
  getGuestAttempts,
  addGuestAttempt,
  markGuestAttemptServerSaved,
  clearGuestAttempts,
  getGuestStats,
  saveActiveQuizSession,
  loadActiveQuizSession,
  clearActiveQuizSession,
} from "../services/guestStorage";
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
  const [topicSearch, setTopicSearch] = useState("");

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

  const [resumableSession, setResumableSession] = useState(() =>
    loadActiveQuizSession()
  );
  const [guestAttempts, setGuestAttempts] = useState(() => getGuestAttempts());
  const [guestSavedBanner, setGuestSavedBanner] = useState(false);

  const quizAbortRef = useRef(null);
  const startedAtRef = useRef(null);

  const guestStats = getGuestStats(guestAttempts);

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

  useEffect(() => {
    if (
      stage === "playing" &&
      quizQuestions.length > 0 &&
      currentQuestion < quizQuestions.length
    ) {
      saveActiveQuizSession({
        selectedCategory,
        quizQuestions,
        currentQuestion,
        score,
        wrongAnswers,
        startedAt: startedAtRef.current || Date.now(),
      });
    }
  }, [
    stage,
    selectedCategory,
    quizQuestions,
    currentQuestion,
    score,
    wrongAnswers,
  ]);

  const startQuiz = useCallback(async (categoryObj) => {
    quizAbortRef.current?.abort();
    const controller = new AbortController();
    quizAbortRef.current = controller;

    clearActiveQuizSession();
    setResumableSession(null);
    setGuestSavedBanner(false);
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

  const handleResumeSession = () => {
    if (!resumableSession) return;
    setSelectedCategory(resumableSession.selectedCategory || ALL_TOPICS);
    setQuizQuestions(resumableSession.quizQuestions || []);
    setCurrentQuestion(resumableSession.currentQuestion || 0);
    setScore(resumableSession.score || 0);
    setWrongAnswers(resumableSession.wrongAnswers || []);
    setQuestionsError("");
    setQuestionsLoading(false);
    setSavedRankInfo(null);
    setGuestSavedBanner(false);
    startedAtRef.current = resumableSession.startedAt || Date.now();
    setResumableSession(null);
    setStage("playing");
  };

  const handleDiscardResumeSession = () => {
    clearActiveQuizSession();
    setResumableSession(null);
  };

  const handleClearGuestHistory = () => {
    clearGuestAttempts();
    setGuestAttempts([]);
  };

  const handleBackToTopics = () => {
    quizAbortRef.current?.abort();
    clearActiveQuizSession();
    setResumableSession(null);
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
      clearActiveQuizSession();
      setResumableSession(null);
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
      } else {
        const localEntry = addGuestAttempt({
          categorySlug: selectedCategory.slug,
          topicName: selectedCategory.name,
          topicIcon: selectedCategory.icon || "📚",
          score: nextScore,
          totalQuestions: quizQuestions.length,
          durationSec: elapsedSec,
          serverSaved: false,
        });
        setGuestAttempts(getGuestAttempts());
        setGuestSavedBanner(true);

        recordGuestQuizAttemptApi({
          categorySlug: selectedCategory.slug,
          score: nextScore,
          totalQuestions: quizQuestions.length,
          durationSec: elapsedSec,
        })
          .then(() => {
            markGuestAttemptServerSaved(localEntry.localId);
            setGuestAttempts(getGuestAttempts());
          })
          .catch(() => {
            // Kept locally so it still syncs when the guest creates an account
          });
      }
    }
  };

  const totalQuestionsCount = categories.reduce(
    (sum, cat) => sum + (cat.questionCount || 0),
    0
  );

  const trimmedTopicSearch = topicSearch.trim().toLowerCase();
  const filteredCategories = trimmedTopicSearch
    ? categories.filter(
        (cat) =>
          cat.name.toLowerCase().includes(trimmedTopicSearch) ||
          cat.slug.toLowerCase().includes(trimmedTopicSearch)
      )
    : categories;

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

          {resumableSession && (
            <section
              aria-label="Unfinished quiz round"
              className="mb-8 rounded-2xl bg-amber-50 border-2 border-amber-400 p-5 text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div>
                <h2 className="text-xl xl:text-2xl font-bold text-gray-900">
                  ⏸️ Unfinished Round:{" "}
                  {resumableSession.selectedCategory?.icon || "📚"}{" "}
                  {resumableSession.selectedCategory?.name || "Quiz"}
                </h2>
                <p className="text-lg text-gray-700 mt-1">
                  You were on Question{" "}
                  <strong>{resumableSession.currentQuestion + 1}</strong> of{" "}
                  <strong>{resumableSession.quizQuestions.length}</strong>{" "}
                  (Current score: <strong>{resumableSession.score}</strong>).
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleResumeSession}
                  className="px-6 py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white text-lg font-bold shadow transition cursor-pointer"
                >
                  ▶ Resume Quiz
                </button>
                <button
                  type="button"
                  onClick={handleDiscardResumeSession}
                  className="px-5 py-3 rounded-xl bg-white hover:bg-gray-100 border border-gray-300 text-gray-800 text-lg font-semibold transition cursor-pointer"
                >
                  Discard
                </button>
              </div>
            </section>
          )}

          {!user && guestStats.quizzesPlayed > 0 && (
            <section
              aria-labelledby="guest-progress-heading"
              className="mb-8 rounded-2xl bg-indigo-50 border-2 border-indigo-200 p-5 sm:p-6 text-left space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h2
                    id="guest-progress-heading"
                    className="text-2xl font-bold text-indigo-950"
                  >
                    🌟 Your Guest Progress (This Device)
                  </h2>
                  <p className="text-base sm:text-lg text-gray-700 mt-0.5">
                    Create a free account or sign in anytime to transfer these
                    rounds to your permanent Dashboard &amp; Leaderboard!
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <Link
                    to="/register"
                    className="px-5 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-bold text-base sm:text-lg shadow transition"
                  >
                    Save Forever (Register)
                  </Link>
                  <Link
                    to="/login"
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base sm:text-lg shadow transition"
                  >
                    Sign In
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white rounded-xl p-3 border border-indigo-100">
                  <p className="text-xs font-semibold text-gray-500 uppercase">
                    Quizzes Played
                  </p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-0.5">
                    {guestStats.quizzesPlayed}
                  </p>
                </div>
                <div className="bg-white rounded-xl p-3 border border-indigo-100">
                  <p className="text-xs font-semibold text-gray-500 uppercase">
                    Total Points
                  </p>
                  <p className="text-2xl font-extrabold text-blue-700 mt-0.5">
                    {guestStats.totalScore} / {guestStats.totalQuestions}
                  </p>
                </div>
                <div className="bg-white rounded-xl p-3 border border-indigo-100">
                  <p className="text-xs font-semibold text-gray-500 uppercase">
                    Best Score
                  </p>
                  <p className="text-2xl font-extrabold text-green-700 mt-0.5">
                    {guestStats.bestScore} pts
                  </p>
                </div>
                <div className="bg-white rounded-xl p-3 border border-indigo-100">
                  <p className="text-xs font-semibold text-gray-500 uppercase">
                    Avg Accuracy
                  </p>
                  <p className="text-2xl font-extrabold text-indigo-700 mt-0.5">
                    {guestStats.avgPercentage}%
                  </p>
                </div>
              </div>

              <details className="bg-white rounded-xl border border-indigo-200 px-4 py-3">
                <summary className="font-bold text-indigo-900 text-lg cursor-pointer">
                  View Recent Guest Rounds ({guestAttempts.length})
                </summary>
                <div className="mt-3 space-y-2 border-t border-gray-100 pt-3">
                  <ul className="divide-y divide-gray-100">
                    {guestAttempts.slice(0, 10).map((item) => (
                      <li
                        key={item.localId}
                        className="py-2 flex flex-wrap items-center justify-between gap-2 text-base"
                      >
                        <span className="font-semibold text-gray-900">
                          <span aria-hidden="true" className="mr-1.5">
                            {item.topicIcon || "📚"}
                          </span>
                          {item.topicName}
                        </span>
                        <span className="text-gray-700">
                          <strong>
                            {item.score}/{item.totalQuestions}
                          </strong>{" "}
                          ({item.percentage}%) ·{" "}
                          <span className="text-sm text-gray-500">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={handleClearGuestHistory}
                      className="text-sm font-semibold text-red-700 hover:underline cursor-pointer"
                    >
                      Clear Local Guest History
                    </button>
                  </div>
                </div>
              </details>
            </section>
          )}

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
            <div className="space-y-6">
              {categories.length > 6 && (
                <div className="max-w-xl mx-auto">
                  <label htmlFor="quiz-topic-search" className="visually-hidden">
                    Search quiz topics
                  </label>
                  <div className="relative">
                    <input
                      id="quiz-topic-search"
                      type="search"
                      value={topicSearch}
                      onChange={(e) => setTopicSearch(e.target.value)}
                      placeholder={`Search ${categories.length} topics (e.g. Space, Math, Dinosaurs)...`}
                      className="form-control w-full rounded-2xl border-2 border-blue-300 bg-blue-50/40 px-5 py-3.5 text-lg xl:text-xl text-gray-900 placeholder:text-gray-500 focus:bg-white"
                    />
                  </div>
                  <p className="text-sm text-gray-600 mt-2">
                    Showing <strong>{filteredCategories.length}</strong> of{" "}
                    <strong>{categories.length}</strong> topics (
                    {totalQuestionsCount.toLocaleString()} total questions)
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 xl:gap-6">
                {!trimmedTopicSearch && (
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
                        ? `${totalQuestionsCount.toLocaleString()} Questions`
                        : "Mixed Quiz"}
                    </span>
                  </button>
                )}

                {filteredCategories.map((cat) => (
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
                      {(cat.questionCount ?? 0).toLocaleString()} Questions
                    </span>
                  </button>
                ))}
              </div>

              {filteredCategories.length === 0 && (
                <div className="py-8 text-center">
                  <p className="text-xl text-gray-700 mb-3">
                    No quiz topics found matching &ldquo;{topicSearch}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTopicSearch("")}
                    className="px-5 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-bold text-lg cursor-pointer"
                  >
                    Show All {categories.length} Topics
                  </button>
                </div>
              )}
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
          <div
            role="status"
            className="mb-6 mx-auto max-w-2xl rounded-xl bg-blue-50 border border-blue-200 px-5 py-4 text-gray-800 text-lg space-y-1.5"
          >
            {guestSavedBanner && (
              <p className="font-bold text-green-800">
                ✅ Saved to Guest Progress on this device! (
                {guestStats.quizzesPlayed} quiz
                {guestStats.quizzesPlayed === 1 ? "" : "zes"} played · Best:{" "}
                {guestStats.bestScore} pts · Avg: {guestStats.avgPercentage}%)
              </p>
            )}
            <p>
              Want to save your {guestStats.quizzesPlayed || ""} round
              {guestStats.quizzesPlayed === 1 ? "" : "s"} forever and climb the
              Leaderboard?{" "}
              <Link
                to="/register"
                className="text-blue-700 font-bold hover:underline"
              >
                Register Free
              </Link>{" "}
              or{" "}
              <Link
                to="/login"
                className="text-blue-700 font-bold hover:underline"
              >
                Sign In
              </Link>{" "}
              — your guest scores sync automatically!
            </p>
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
