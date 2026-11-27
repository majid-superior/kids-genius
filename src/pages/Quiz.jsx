import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { data as fallbackData } from "../assets/data";
import { useAuth } from "../context/AuthContext";

function pickRandomFallback() {
  const copy = [...fallbackData];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, 10);
}

const Quiz = () => {
  const { user } = useAuth();

  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [wrongAnswers, setWrongAnswers] = useState([]);
  const [saveStatus, setSaveStatus] = useState("idle"); // idle | saving | saved | error

  const loadQuizQuestions = useCallback(async (category = "All") => {
    setLoadingQuestions(true);
    setCurrentQuestion(0);
    setScore(0);
    setShowResult(false);
    setWrongAnswers([]);
    setSaveStatus("idle");

    try {
      const res = await fetch(
        `/api/quiz/questions?category=${encodeURIComponent(category)}&limit=10`,
        { credentials: "same-origin" }
      );
      if (!res.ok) throw new Error("API unavailable");
      const payload = await res.json();
      if (Array.isArray(payload.categories) && payload.categories.length > 0) {
        setCategories(payload.categories);
      }
      if (Array.isArray(payload.questions) && payload.questions.length > 0) {
        setQuizQuestions(payload.questions);
      } else {
        setQuizQuestions(pickRandomFallback());
      }
    } catch {
      setQuizQuestions(pickRandomFallback());
    } finally {
      setLoadingQuestions(false);
    }
  }, []);

  useEffect(() => {
    loadQuizQuestions(selectedCategory);
  }, [loadQuizQuestions, selectedCategory]);

  const saveAttempt = async (finalScore, total, missed) => {
    if (!user) return;
    setSaveStatus("saving");
    try {
      const res = await fetch("/api/quiz/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          category: selectedCategory,
          score: finalScore,
          totalQuestions: total,
          wrongAnswers: missed,
        }),
      });
      setSaveStatus(res.ok ? "saved" : "error");
    } catch {
      setSaveStatus("error");
    }
  };

  const handleAnswer = (selected) => {
    const activeQ = quizQuestions[currentQuestion];
    if (!activeQ) return;

    let nextScore = score;
    let nextWrong = wrongAnswers;

    if (selected === Number(activeQ.ans)) {
      nextScore = score + 1;
      setScore(nextScore);
    } else {
      const wrongEntry = {
        question: activeQ.question,
        yourAnswer: activeQ[`option${selected}`],
        correctAnswer: activeQ[`option${activeQ.ans}`],
        explanation: activeQ.definition,
      };
      nextWrong = [...wrongAnswers, wrongEntry];
      setWrongAnswers(nextWrong);
    }

    const nextIndex = currentQuestion + 1;
    if (nextIndex < quizQuestions.length) {
      setCurrentQuestion(nextIndex);
    } else {
      setShowResult(true);
      saveAttempt(nextScore, quizQuestions.length, nextWrong);
    }
  };

  const handleCategoryChange = (cat) => {
    if (cat === selectedCategory) {
      loadQuizQuestions(cat);
    } else {
      setSelectedCategory(cat);
    }
  };

  const progressPercent =
    quizQuestions.length > 0
      ? Math.round(((currentQuestion + 1) / quizQuestions.length) * 100)
      : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Category Selector */}
      {categories.length > 0 && !showResult && (
        <div className="flex flex-wrap justify-center gap-2 mb-6">
          {["All", ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat)}
              className={`px-4 py-1.5 rounded-full text-sm md:text-base font-semibold transition cursor-pointer ${
                selectedCategory === cat
                  ? "bg-indigo-600 text-white shadow"
                  : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      <div className="bg-white shadow-lg rounded-2xl border border-slate-200 p-6 md:p-8 text-center">
        {loadingQuestions ? (
          <div className="py-12">
            <h2 className="text-2xl xl:text-4xl font-bold text-gray-800">
              Loading questions...
            </h2>
          </div>
        ) : !showResult ? (
          <div className="w-full max-w-2xl mx-auto">
            {/* Progress Header */}
            <div className="flex items-center justify-between text-sm md:text-base font-semibold text-gray-600 mb-2">
              <span>
                Question {currentQuestion + 1} of {quizQuestions.length}
              </span>
              {quizQuestions[currentQuestion]?.category && (
                <span className="px-3 py-0.5 rounded-full bg-blue-100 text-blue-800">
                  {quizQuestions[currentQuestion].category}
                </span>
              )}
            </div>
            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden mb-6">
              <div
                className="h-full bg-blue-500 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <p className="text-2xl xl:text-4xl font-semibold text-gray-900 mb-6 xl:mb-10">
              {quizQuestions[currentQuestion]?.question}
            </p>

            <div className="grid gap-4">
              {[
                quizQuestions[currentQuestion]?.option1,
                quizQuestions[currentQuestion]?.option2,
                quizQuestions[currentQuestion]?.option3,
                quizQuestions[currentQuestion]?.option4,
              ].map(
                (option, index) =>
                  option && (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleAnswer(index + 1)}
                      className="w-full px-5 py-3.5 bg-blue-500 text-white text-xl xl:text-3xl font-medium rounded-xl hover:bg-blue-600 transition cursor-pointer"
                    >
                      {option}
                    </button>
                  )
              )}
            </div>
          </div>
        ) : (
          <div className="w-full">
            <h2 className="text-3xl xl:text-5xl font-bold text-gray-900 mb-3">
              Quiz Completed!
            </h2>
            <p className="text-2xl xl:text-4xl mb-4">
              Your Score: <span className="font-bold text-blue-600">{score}</span> /{" "}
              {quizQuestions.length}
            </p>

            {/* Score Save Banner */}
            {user ? (
              <div className="mb-6 text-sm md:text-base">
                {saveStatus === "saving" && (
                  <span className="text-gray-600">Saving your score...</span>
                )}
                {saveStatus === "saved" && (
                  <span className="inline-block px-4 py-1.5 rounded-full bg-green-100 text-green-800 font-semibold">
                    Score saved!{" "}
                    <Link to="/dashboard" className="underline ml-1">
                      View My Scores
                    </Link>
                  </span>
                )}
                {saveStatus === "error" && (
                  <span className="text-red-600">Could not save score right now.</span>
                )}
              </div>
            ) : (
              <div className="mb-6 p-3 rounded-xl bg-yellow-50 border border-yellow-200 text-gray-800 text-sm md:text-base">
                Want to save your scores and track your best records?{" "}
                <Link to="/login" className="font-bold text-blue-600 underline">
                  Sign In
                </Link>{" "}
                or{" "}
                <Link to="/register" className="font-bold text-blue-600 underline">
                  Create an Account
                </Link>
                !
              </div>
            )}

            {wrongAnswers.length === 0 ? (
              <p className="text-2xl xl:text-3xl mb-8 text-green-600 font-bold">
                Perfect! You got every single answer right!
              </p>
            ) : (
              <div className="mb-8 text-left">
                <h3
                  id="missed-questions-heading"
                  className="text-xl xl:text-2xl font-bold mb-3 text-red-600 text-center"
                >
                  Questions to Review ({wrongAnswers.length})
                </h3>
                <div
                  tabIndex={0}
                  role="region"
                  aria-labelledby="missed-questions-heading"
                  className="kg-table-wrapper border border-slate-200 rounded-xl"
                >
                  <table>
                    <caption className="sr-only">Questions answered incorrectly</caption>
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 text-left">
                        <th className="py-3 px-4 border-b font-semibold">Question</th>
                        <th className="py-3 px-4 border-b font-semibold">Your Answer</th>
                        <th className="py-3 px-4 border-b font-semibold">Correct Answer</th>
                        <th className="py-3 px-4 border-b font-semibold">Explanation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {wrongAnswers.map((item, idx) => (
                        <tr key={idx} className="border-b border-slate-200">
                          <th
                            scope="row"
                            className="py-3 px-4 text-left font-semibold text-gray-900 align-top"
                          >
                            {item.question}
                          </th>
                          <td
                            data-label="Your Answer"
                            className="py-3 px-4 text-red-600 font-medium align-top"
                          >
                            {item.yourAnswer}
                          </td>
                          <td
                            data-label="Correct Answer"
                            className="py-3 px-4 text-green-700 font-semibold align-top"
                          >
                            {item.correctAnswer}
                          </td>
                          <td
                            data-label="Explanation"
                            className="py-3 px-4 text-gray-700 align-top"
                          >
                            {item.explanation}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => loadQuizQuestions(selectedCategory)}
              className="px-8 py-3.5 bg-green-500 text-white text-xl xl:text-2xl font-bold rounded-xl hover:bg-green-600 shadow-md transition cursor-pointer"
            >
              Play Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Quiz;
