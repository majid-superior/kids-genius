import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowPathIcon,
  ArrowRightIcon,
  ArrowUturnLeftIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  LightBulbIcon,
  MagnifyingGlassIcon,
  PauseCircleIcon,
  PlayIcon,
  ShareIcon,
  Squares2X2Icon,
  StarIcon,
  TrashIcon,
  TrophyIcon,
  XCircleIcon,
  XMarkIcon,
} from "@heroicons/react/24/solid";
import { StarIcon as StarOutlineIcon } from "@heroicons/react/24/outline";
import {
  fetchCategories,
  fetchQuestions,
  fetchQuizSettings,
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

const DEFAULT_QUIZ_SETTINGS = {
  autoNextEnabled: true,
  autoNextDelaySec: 3,
  questionTimerEnabled: true,
  questionTimeLimitSec: 30,
};

const TOPIC_CARD_THEMES = [
  {
    card: "bg-sky-50/90 hover:bg-sky-100/90 border-sky-200 hover:border-sky-400",
    pill: "bg-white/90 text-sky-900 border-sky-200",
    arrow: "text-sky-600",
  },
  {
    card: "bg-violet-50/90 hover:bg-violet-100/90 border-violet-200 hover:border-violet-400",
    pill: "bg-white/90 text-violet-900 border-violet-200",
    arrow: "text-violet-600",
  },
  {
    card: "bg-emerald-50/90 hover:bg-emerald-100/90 border-emerald-200 hover:border-emerald-400",
    pill: "bg-white/90 text-emerald-900 border-emerald-200",
    arrow: "text-emerald-600",
  },
  {
    card: "bg-pink-50/90 hover:bg-pink-100/90 border-pink-200 hover:border-pink-400",
    pill: "bg-white/90 text-pink-900 border-pink-200",
    arrow: "text-pink-600",
  },
  {
    card: "bg-orange-50/90 hover:bg-orange-100/90 border-orange-200 hover:border-orange-400",
    pill: "bg-white/90 text-orange-900 border-orange-200",
    arrow: "text-orange-600",
  },
  {
    card: "bg-teal-50/90 hover:bg-teal-100/90 border-teal-200 hover:border-teal-400",
    pill: "bg-white/90 text-teal-900 border-teal-200",
    arrow: "text-teal-600",
  },
];

const OPTION_BADGE_STYLES = [
  "bg-sky-100 text-sky-900 border-sky-300",
  "bg-violet-100 text-violet-900 border-violet-300",
  "bg-amber-100 text-amber-950 border-amber-300",
  "bg-pink-100 text-pink-900 border-pink-300",
];

function getResultTier(pct) {
  if (pct === 100) {
    return {
      title: "Genius Champion!",
      subtitle: "Perfect score! You answered every single question right!",
      stars: 3,
      ringColor: "#10B981",
      badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-300",
    };
  }
  if (pct >= 80) {
    return {
      title: "Quiz Superstar!",
      subtitle: "Brilliant work—you really know your stuff!",
      stars: 3,
      ringColor: "#4F46E5",
      badgeClass: "bg-indigo-100 text-indigo-900 border-indigo-300",
    };
  }
  if (pct >= 50) {
    return {
      title: "Awesome Effort!",
      subtitle: "You're learning fast—check the fun facts below to boost your score!",
      stars: 2,
      ringColor: "#F59E0B",
      badgeClass: "bg-amber-100 text-amber-950 border-amber-300",
    };
  }
  return {
    title: "Great Practice!",
    subtitle: "Every quiz makes your brain stronger—read the tips and try again!",
    stars: 1,
    ringColor: "#EC4899",
    badgeClass: "bg-pink-100 text-pink-900 border-pink-300",
  };
}

const Quiz = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const activeEventSlug = (searchParams.get("event") || "").trim();
  const requestedCategorySlug = (searchParams.get("category") || "").trim().toLowerCase();
  const autoStartedEventRef = useRef(false);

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
  const [selectedOption, setSelectedOption] = useState(null); // 1..4 once user picks
  const [score, setScore] = useState(0);
  const [wrongAnswers, setWrongAnswers] = useState([]);
  const [quizSettings, setQuizSettings] = useState(DEFAULT_QUIZ_SETTINGS);
  const [autoNextRemaining, setAutoNextRemaining] = useState(null);
  const [questionTimeRemaining, setQuestionTimeRemaining] = useState(null);
  const [timeoutNotice, setTimeoutNotice] = useState("");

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
  const nextBtnRef = useRef(null);
  const advanceQuestionRef = useRef(null);
  const questionTimeoutRef = useRef(null);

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

  const loadQuizSettings = useCallback(async (signal) => {
    try {
      const data = await fetchQuizSettings({ signal });
      if (data && typeof data === "object") {
        setQuizSettings({
          autoNextEnabled:
            typeof data.autoNextEnabled === "boolean"
              ? data.autoNextEnabled
              : DEFAULT_QUIZ_SETTINGS.autoNextEnabled,
          autoNextDelaySec:
            Number.isInteger(data.autoNextDelaySec) &&
            data.autoNextDelaySec >= 1 &&
            data.autoNextDelaySec <= 30
              ? data.autoNextDelaySec
              : DEFAULT_QUIZ_SETTINGS.autoNextDelaySec,
          questionTimerEnabled:
            typeof data.questionTimerEnabled === "boolean"
              ? data.questionTimerEnabled
              : DEFAULT_QUIZ_SETTINGS.questionTimerEnabled,
          questionTimeLimitSec:
            Number.isInteger(data.questionTimeLimitSec) &&
            data.questionTimeLimitSec >= 5 &&
            data.questionTimeLimitSec <= 180
              ? data.questionTimeLimitSec
              : DEFAULT_QUIZ_SETTINGS.questionTimeLimitSec,
        });
      }
    } catch {
      // Keep default/last known quiz settings if unavailable
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadCategories(controller.signal);
    loadQuizSettings(controller.signal);
    return () => {
      controller.abort();
      quizAbortRef.current?.abort();
    };
  }, [loadCategories, loadQuizSettings]);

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
    setSelectedOption(null);
    setAutoNextRemaining(null);
    setQuestionTimeRemaining(null);
    setTimeoutNotice("");
    setScore(0);
    setWrongAnswers([]);
    setSavedRankInfo(null);

    try {
      const [questions] = await Promise.all([
        fetchQuestions({
          category: categoryObj.slug,
          limit: 10,
          signal: controller.signal,
        }),
        loadQuizSettings(controller.signal),
      ]);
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
  }, [loadQuizSettings]);

  // Auto-launch quiz topic when arriving from an Event's "Play Event Quiz" button
  useEffect(() => {
    if (!activeEventSlug || categoriesLoading || autoStartedEventRef.current) {
      return;
    }
    autoStartedEventRef.current = true;
    const matchedCategory =
      requestedCategorySlug && requestedCategorySlug !== "all"
        ? categories.find((c) => c.slug === requestedCategorySlug)
        : null;
    startQuiz(matchedCategory || ALL_TOPICS);
  }, [activeEventSlug, requestedCategorySlug, categoriesLoading, categories, startQuiz]);

  const handleResumeSession = () => {
    if (!resumableSession) return;
    loadQuizSettings();
    setSelectedCategory(resumableSession.selectedCategory || ALL_TOPICS);
    setQuizQuestions(resumableSession.quizQuestions || []);
    setCurrentQuestion(resumableSession.currentQuestion || 0);
    setSelectedOption(null);
    setAutoNextRemaining(null);
    setQuestionTimeRemaining(null);
    setTimeoutNotice("");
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
    setSelectedOption(null);
    setAutoNextRemaining(null);
    setQuestionTimeRemaining(null);
    setTimeoutNotice("");
    setStage("select");
    setQuestionsError("");
  };

  const finishQuiz = useCallback(
    (finalScore) => {
      clearActiveQuizSession();
      setResumableSession(null);
      setTimeoutNotice("");
      setStage("result");
      const elapsedSec = startedAtRef.current
        ? Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
        : null;

      if (user) {
        setSavingScore(true);
        recordQuizAttempt({
          categorySlug: selectedCategory.slug,
          score: finalScore,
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
          score: finalScore,
          totalQuestions: quizQuestions.length,
          durationSec: elapsedSec,
          serverSaved: false,
        });
        setGuestAttempts(getGuestAttempts());
        setGuestSavedBanner(true);

        recordGuestQuizAttemptApi({
          categorySlug: selectedCategory.slug,
          score: finalScore,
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
    },
    [quizQuestions.length, selectedCategory, user]
  );

  const handleSelectOption = useCallback(
    (optionNum) => {
      if (selectedOption !== null) return;
      setTimeoutNotice("");
      setSelectedOption(optionNum);
      if (quizSettings.autoNextEnabled) {
        setAutoNextRemaining(
          Math.max(1, Number(quizSettings.autoNextDelaySec) || 3)
        );
      } else {
        setAutoNextRemaining(null);
      }
    },
    [selectedOption, quizSettings.autoNextEnabled, quizSettings.autoNextDelaySec]
  );

  const handleAdvanceQuestion = useCallback(() => {
    const active = quizQuestions[currentQuestion];
    if (!active || selectedOption === null) return;

    const isCorrect = selectedOption === active.ans;
    const nextScore = isCorrect ? score + 1 : score;

    if (isCorrect) {
      setScore(nextScore);
    } else {
      setWrongAnswers((prev) => [
        ...prev,
        {
          question: active.question,
          yourAnswer: active[`option${selectedOption}`],
          correctAnswer: active[`option${active.ans}`],
          explanation: active.definition,
        },
      ]);
    }

    const next = currentQuestion + 1;
    setSelectedOption(null);
    setAutoNextRemaining(null);
    setQuestionTimeRemaining(null);

    if (next < quizQuestions.length) {
      setCurrentQuestion(next);
    } else {
      finishQuiz(nextScore);
    }
  }, [
    currentQuestion,
    finishQuiz,
    quizQuestions,
    score,
    selectedOption,
  ]);

  const handleQuestionTimeout = useCallback(() => {
    const active = quizQuestions[currentQuestion];
    if (!active || selectedOption !== null) return;

    setWrongAnswers((prev) => [
      ...prev,
      {
        question: active.question,
        yourAnswer: "Time's up (No answer)",
        correctAnswer: active[`option${active.ans}`],
        explanation: active.definition,
        timedOut: true,
      },
    ]);

    const next = currentQuestion + 1;
    setSelectedOption(null);
    setAutoNextRemaining(null);
    setQuestionTimeRemaining(null);

    if (next < quizQuestions.length) {
      setTimeoutNotice(
        `Time's up on Question ${currentQuestion + 1}! Marked wrong — moved to Question ${next + 1}.`
      );
      setCurrentQuestion(next);
    } else {
      finishQuiz(score);
    }
  }, [currentQuestion, finishQuiz, quizQuestions, score, selectedOption]);

  // Keep latest handlers in refs for timers
  useEffect(() => {
    advanceQuestionRef.current = handleAdvanceQuestion;
  }, [handleAdvanceQuestion]);

  useEffect(() => {
    questionTimeoutRef.current = handleQuestionTimeout;
  }, [handleQuestionTimeout]);

  // Auto-dismiss timeout notice after a brief moment
  useEffect(() => {
    if (!timeoutNotice) return;
    const id = window.setTimeout(() => setTimeoutNotice(""), 3000);
    return () => window.clearTimeout(id);
  }, [timeoutNotice]);

  // Per-question countdown timer (marks unanswered question wrong and advances on expiry)
  useEffect(() => {
    if (
      stage !== "playing" ||
      questionsLoading ||
      questionsError ||
      quizQuestions.length === 0 ||
      selectedOption !== null ||
      !quizSettings.questionTimerEnabled
    ) {
      return;
    }

    const limitSec = Math.max(
      5,
      Number(quizSettings.questionTimeLimitSec) || 30
    );
    const deadline = Date.now() + limitSec * 1000;
    setQuestionTimeRemaining(limitSec);

    const intervalId = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setQuestionTimeRemaining(remaining);
    }, 150);

    const timeoutId = window.setTimeout(() => {
      window.clearInterval(intervalId);
      setQuestionTimeRemaining(0);
      questionTimeoutRef.current?.();
    }, limitSec * 1000);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, [
    stage,
    questionsLoading,
    questionsError,
    quizQuestions.length,
    currentQuestion,
    selectedOption,
    quizSettings.questionTimerEnabled,
    quizSettings.questionTimeLimitSec,
  ]);

  // Auto-advance to the next question after the configured delay
  useEffect(() => {
    if (
      stage !== "playing" ||
      questionsLoading ||
      questionsError ||
      quizQuestions.length === 0 ||
      selectedOption === null ||
      !quizSettings.autoNextEnabled
    ) {
      return;
    }

    const delaySec = Math.max(1, Number(quizSettings.autoNextDelaySec) || 3);
    const deadline = Date.now() + delaySec * 1000;

    const intervalId = window.setInterval(() => {
      const remaining = Math.max(1, Math.ceil((deadline - Date.now()) / 1000));
      setAutoNextRemaining(remaining);
    }, 150);

    const timeoutId = window.setTimeout(() => {
      window.clearInterval(intervalId);
      advanceQuestionRef.current?.();
    }, delaySec * 1000);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, [
    stage,
    questionsLoading,
    questionsError,
    quizQuestions.length,
    currentQuestion,
    selectedOption,
    quizSettings.autoNextEnabled,
    quizSettings.autoNextDelaySec,
  ]);

  // Focus "Next Question" smoothly after feedback appears & support keyboard 1-4 / Enter
  useEffect(() => {
    if (stage !== "playing" || questionsLoading || questionsError || quizQuestions.length === 0) {
      return;
    }

    if (selectedOption !== null) {
      nextBtnRef.current?.focus({ preventScroll: true });
    }

    const active = quizQuestions[currentQuestion];
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (selectedOption === null) {
        const num = Number(e.key);
        if (num >= 1 && num <= 4 && active?.[`option${num}`]) {
          e.preventDefault();
          handleSelectOption(num);
        }
      } else if (e.key === "Enter" || e.key === "ArrowRight") {
        e.preventDefault();
        handleAdvanceQuestion();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    stage,
    questionsLoading,
    questionsError,
    quizQuestions,
    currentQuestion,
    selectedOption,
    handleSelectOption,
    handleAdvanceQuestion,
  ]);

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
      <div className="px-2.5 sm:px-5 lg:px-8 py-3 sm:py-6 lg:py-8">
        <div className="max-w-6xl mx-auto space-y-3 sm:space-y-5">
          {/* Page Header */}
          <section className="rounded-2xl sm:rounded-[2rem] bg-indigo-600 text-white p-4 sm:p-7 lg:p-9 shadow-xl border-2 border-indigo-500 text-center">
            <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight mb-1 sm:mb-2">
              Choose Your Quiz Adventure
            </h1>
            <p className="text-xs sm:text-base lg:text-lg text-indigo-100 max-w-2xl mx-auto">
              Pick a favorite subject below—or mix everything together in{" "}
              <strong className="text-yellow-300">All Topics</strong>!
            </p>
          </section>

          {/* Resumable Session Banner */}
          {resumableSession && (
            <section
              aria-label="Unfinished quiz round"
              className="rounded-2xl sm:rounded-3xl bg-amber-50 border-2 border-amber-300 p-3.5 sm:p-5 shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 sm:gap-3.5">
                <div className="inline-flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-amber-200/80 text-amber-900">
                  <PauseCircleIcon className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base sm:text-xl font-extrabold text-slate-900">
                    Unfinished Round:{" "}
                    <span aria-hidden="true">
                      {resumableSession.selectedCategory?.icon || "📚"}
                    </span>{" "}
                    {resumableSession.selectedCategory?.name || "Quiz"}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-700 mt-0.5">
                    Question{" "}
                    <strong>{resumableSession.currentQuestion + 1}</strong> of{" "}
                    <strong>{resumableSession.quizQuestions.length}</strong> ·
                    Score: <strong>{resumableSession.score}</strong>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResumeSession}
                  className="kg-btn-success min-h-10 sm:min-h-11 px-3.5 sm:px-5 py-2 text-xs sm:text-sm whitespace-nowrap"
                >
                  <PlayIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Resume Quiz</span>
                </button>
                <button
                  type="button"
                  onClick={handleDiscardResumeSession}
                  className="kg-btn-soft min-h-10 sm:min-h-11 px-3 sm:px-4 py-2 text-xs sm:text-sm whitespace-nowrap"
                >
                  <TrashIcon className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                  <span>Discard</span>
                </button>
              </div>
            </section>
          )}

          {/* Guest Progress Summary */}
          {!user && guestStats.quizzesPlayed > 0 && (
            <section
              aria-labelledby="guest-progress-heading"
              className="kg-clay-card p-3.5 sm:p-5 bg-indigo-50 space-y-3"
            >
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 sm:gap-4">
                <div>
                  <h2
                    id="guest-progress-heading"
                    className="font-display text-lg sm:text-2xl font-extrabold text-slate-900"
                  >
                    Your Guest Progress
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Register or sign in anytime to transfer these rounds to your
                    permanent Dashboard &amp; Leaderboard!
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Link
                    to="/register"
                    className="kg-btn-cta min-h-10 sm:min-h-11 px-3.5 sm:px-5 py-2 text-xs sm:text-sm whitespace-nowrap"
                  >
                    Save Forever (Register)
                  </Link>
                  <Link
                    to="/login"
                    className="kg-btn-primary min-h-10 sm:min-h-11 px-3.5 sm:px-5 py-2 text-xs sm:text-sm whitespace-nowrap"
                  >
                    Sign In
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                <div className="bg-white rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 border-2 border-indigo-100">
                  <p className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wide">
                    Quizzes Played
                  </p>
                  <p className="font-display text-lg sm:text-2xl font-black text-slate-900 mt-0.5">
                    {guestStats.quizzesPlayed}
                  </p>
                </div>
                <div className="bg-white rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 border-2 border-indigo-100">
                  <p className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wide">
                    Total Points
                  </p>
                  <p className="font-display text-lg sm:text-2xl font-black text-indigo-700 mt-0.5">
                    {guestStats.totalScore} / {guestStats.totalQuestions}
                  </p>
                </div>
                <div className="bg-white rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 border-2 border-indigo-100">
                  <p className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wide">
                    Best Score
                  </p>
                  <p className="font-display text-lg sm:text-2xl font-black text-emerald-700 mt-0.5">
                    {guestStats.bestScore} pts
                  </p>
                </div>
                <div className="bg-white rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 border-2 border-indigo-100">
                  <p className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wide">
                    Avg Accuracy
                  </p>
                  <p className="font-display text-lg sm:text-2xl font-black text-violet-700 mt-0.5">
                    {guestStats.avgPercentage}%
                  </p>
                </div>
              </div>

              <details className="bg-white rounded-xl sm:rounded-2xl border-2 border-indigo-100 px-3 py-2 sm:px-4 sm:py-3">
                <summary className="font-display font-extrabold text-indigo-900 text-sm sm:text-base cursor-pointer">
                  View Recent Guest Rounds ({guestAttempts.length})
                </summary>
                <div className="mt-2.5 space-y-2 border-t border-slate-100 pt-2.5">
                  <ul className="divide-y divide-slate-100">
                    {guestAttempts.slice(0, 10).map((item) => (
                      <li
                        key={item.localId}
                        className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
                      >
                        <span className="font-bold text-slate-900">
                          <span aria-hidden="true" className="mr-1.5">
                            {item.topicIcon || "📚"}
                          </span>
                          {item.topicName}
                        </span>
                        <span className="text-slate-700">
                          <strong>
                            {item.score}/{item.totalQuestions}
                          </strong>{" "}
                          ({item.percentage}%) ·{" "}
                          <span className="text-xs text-slate-500">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-1.5 flex justify-end">
                    <button
                      type="button"
                      onClick={handleClearGuestHistory}
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-rose-700 hover:underline cursor-pointer"
                    >
                      <TrashIcon className="h-4 w-4" aria-hidden="true" />
                      <span>Clear Local Guest History</span>
                    </button>
                  </div>
                </div>
              </details>
            </section>
          )}

          {/* Main Topic Picker Surface */}
          <section className="kg-clay-card p-3 sm:p-6 lg:p-7">
            {categoriesLoading && (
              <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
                <progress
                  aria-label="Loading quiz topics"
                  className="loading-spinner"
                />
                <p className="font-display text-xl font-extrabold text-slate-800">
                  Loading quiz topics...
                </p>
                <p className="text-xs sm:text-sm text-slate-500">
                  Shuffling fresh questions for you!
                </p>
              </div>
            )}

            {!categoriesLoading && categoriesError && (
              <div className="py-8 px-4 sm:px-6 bg-rose-50 border-2 border-rose-200 rounded-2xl sm:rounded-3xl max-w-xl mx-auto text-center">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600 mb-3">
                  <ExclamationTriangleIcon className="h-7 w-7" aria-hidden="true" />
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-rose-800 mb-1.5">
                  Oops! Couldn&apos;t load topics right now.
                </h2>
                <p className="text-sm sm:text-base text-slate-700 mb-5">
                  {categoriesError}
                </p>
                <button
                  type="button"
                  onClick={() => loadCategories()}
                  className="kg-btn-cta min-h-11 px-6 py-2.5 text-base"
                >
                  <ArrowPathIcon className="h-5 w-5" aria-hidden="true" />
                  <span>Try Again</span>
                </button>
              </div>
            )}

            {!categoriesLoading && !categoriesError && (
              <div className="space-y-3 sm:space-y-5">
                {/* Search Bar */}
                {categories.length > 6 && (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
                    <div className="relative flex-1 max-w-xl">
                      <label htmlFor="quiz-topic-search" className="visually-hidden">
                        Search quiz topics
                      </label>
                      <MagnifyingGlassIcon
                        className="h-4 w-4 sm:h-5 sm:w-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="quiz-topic-search"
                        type="search"
                        value={topicSearch}
                        onChange={(e) => setTopicSearch(e.target.value)}
                        placeholder={`Search ${categories.length} topics (Science, Math, Animals)...`}
                        className="form-control w-full rounded-xl sm:rounded-2xl border-2 border-indigo-200 bg-[#F8FAFF] focus:bg-white pl-10 sm:pl-11 pr-10 py-2 text-sm sm:text-base text-slate-900 placeholder:text-slate-400"
                      />
                      {topicSearch && (
                        <button
                          type="button"
                          aria-label="Clear topic search"
                          onClick={() => setTopicSearch("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"
                        >
                          <XMarkIcon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm font-bold text-slate-600">
                      Showing{" "}
                      <span className="text-indigo-700">
                        {filteredCategories.length}
                      </span>{" "}
                      of {categories.length} topics ·{" "}
                      {totalQuestionsCount.toLocaleString()} Qs
                    </p>
                  </div>
                )}

                {/* Featured All Topics Card */}
                {!trimmedTopicSearch && (
                  <button
                    type="button"
                    onClick={() => startQuiz(ALL_TOPICS)}
                    className="group w-full rounded-2xl sm:rounded-3xl bg-amber-100 hover:bg-amber-200 border-2 border-amber-400 p-3 sm:p-5 text-left shadow-sm hover:shadow-md transition flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-11 w-11 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-white border-2 border-amber-300 text-2xl sm:text-3xl shadow-xs"
                      >
                        {ALL_TOPICS.icon}
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-display text-base sm:text-2xl font-black text-slate-900 truncate">
                          {ALL_TOPICS.name} Adventure
                        </h2>
                        <p className="text-xs sm:text-sm font-medium text-slate-700 line-clamp-1 sm:line-clamp-none">
                          {totalQuestionsCount > 0
                            ? `Random surprise mix from all ${totalQuestionsCount.toLocaleString()} questions!`
                            : "A surprise mix from every quiz topic!"}
                        </p>
                      </div>
                    </div>
                    <span className="kg-btn-cta px-3 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-base shrink-0 whitespace-nowrap">
                      <PlayIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                      <span>Play Mix</span>
                    </span>
                  </button>
                )}

                {/* Topic Cards Grid (2 columns on mobile for dense browsing) */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3.5 lg:gap-4">
                  {filteredCategories.map((cat, idx) => {
                    const theme =
                      TOPIC_CARD_THEMES[idx % TOPIC_CARD_THEMES.length];
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => startQuiz(cat)}
                        className={`group rounded-2xl sm:rounded-3xl border-2 p-2.5 sm:p-4 lg:p-5 text-left shadow-xs hover:shadow-md hover:-translate-y-0.5 transition flex flex-col justify-between gap-2 sm:gap-3.5 cursor-pointer ${theme.card}`}
                      >
                        <div className="flex items-start justify-between gap-1.5 sm:gap-2">
                          <span
                            aria-hidden="true"
                            className="inline-flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-white border border-white/80 text-2xl sm:text-3xl shadow-xs"
                          >
                            {cat.icon || "📚"}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-xs font-extrabold whitespace-nowrap ${theme.pill}`}
                          >
                            {(cat.questionCount ?? 0).toLocaleString()} Qs
                          </span>
                        </div>

                        <div className="flex items-end justify-between gap-1.5">
                          <div className="min-w-0">
                            <h3 className="font-display text-sm sm:text-lg lg:text-xl font-extrabold text-slate-900 leading-tight line-clamp-2">
                              {cat.name}
                            </h3>
                            <p className="hidden sm:block text-xs font-bold text-slate-600 mt-1">
                              Tap to start 10-question round
                            </p>
                          </div>
                          <ChevronRightIcon
                            className={`h-4 w-4 sm:h-5 sm:w-5 shrink-0 transition-transform group-hover:translate-x-1 ${theme.arrow}`}
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {filteredCategories.length === 0 && (
                  <div className="py-8 text-center space-y-2.5">
                    <p className="font-display text-lg font-bold text-slate-700">
                      No quiz topics found matching &ldquo;{topicSearch}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => setTopicSearch("")}
                      className="kg-btn-cta px-5 py-2.5 text-sm sm:text-base"
                    >
                      Show All {categories.length} Topics
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  // 2. PLAYING VIEW
  if (stage === "playing") {
    if (questionsLoading) {
      return (
        <div className="flex-1 flex items-center justify-center px-3 py-8 sm:py-12">
          <div className="kg-clay-card flex flex-col items-center text-center w-full max-w-xl p-6 sm:p-10">
            <progress
              aria-label="Loading your quiz"
              className="loading-spinner mb-4"
            />
            <h2 className="font-display text-xl sm:text-3xl font-black text-slate-900">
              Loading your quiz...
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Picking 10 awesome{" "}
              <strong className="text-indigo-700">
                {selectedCategory.name}
              </strong>{" "}
              questions!
            </p>
          </div>
        </div>
      );
    }

    if (questionsError) {
      return (
        <div className="flex-1 flex items-center justify-center px-3 py-8 sm:py-12">
          <div className="kg-clay-card w-full max-w-xl border-rose-200 p-5 sm:p-8 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600 mb-3">
              <ExclamationTriangleIcon className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl sm:text-3xl font-black text-rose-700 mb-1.5">
              Oops! Couldn&apos;t load questions right now.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mb-5">{questionsError}</p>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => startQuiz(selectedCategory)}
                className="kg-btn-cta min-h-11 px-5 py-2.5 text-sm sm:text-base"
              >
                <ArrowPathIcon className="h-5 w-5" aria-hidden="true" />
                <span>Try Again</span>
              </button>
              <button
                type="button"
                onClick={handleBackToTopics}
                className="kg-btn-soft min-h-11 px-5 py-2.5 text-sm sm:text-base"
              >
                <Squares2X2Icon className="h-5 w-5" aria-hidden="true" />
                <span>Choose Topic</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (quizQuestions.length === 0) {
      return (
        <div className="flex-1 flex items-center justify-center px-3 py-8 sm:py-12">
          <div className="kg-clay-card w-full max-w-xl p-5 sm:p-8 text-center">
            <h2 className="font-display text-xl sm:text-3xl font-black text-slate-900 mb-2">
              No active questions found for {selectedCategory.name} right now!
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mb-5">
              Try another fun topic from our quiz library.
            </p>
            <button
              type="button"
              onClick={handleBackToTopics}
              className="kg-btn-cta min-h-11 px-6 py-2.5 text-base"
            >
              <Squares2X2Icon className="h-5 w-5" aria-hidden="true" />
              <span>Choose Another Topic</span>
            </button>
          </div>
        </div>
      );
    }

    const activeQuestion = quizQuestions[currentQuestion];
    const hasAnswered = selectedOption !== null;
    const isCorrectSelection =
      hasAnswered && selectedOption === activeQuestion?.ans;
    const liveScore = isCorrectSelection ? score + 1 : score;
    const isLastQuestion = currentQuestion + 1 >= quizQuestions.length;
    const questionLimitSec = Math.max(
      5,
      Number(quizSettings.questionTimeLimitSec) || 30
    );
    const displayTimeLeft = questionTimeRemaining ?? questionLimitSec;
    const timerPct = Math.max(
      0,
      Math.min(100, (displayTimeLeft / questionLimitSec) * 100)
    );
    const isTimerUrgent = !hasAnswered && displayTimeLeft <= 5;
    const isTimerWarning =
      !hasAnswered && displayTimeLeft > 5 && displayTimeLeft <= 10;

    return (
      <div className="px-2.5 sm:px-5 py-3 sm:py-6 lg:py-8">
        <div className="max-w-3xl mx-auto space-y-2.5 sm:space-y-4">
          {/* Top Quiz HUD */}
          <div className="flex items-center justify-between gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={handleBackToTopics}
              className="kg-btn-soft min-h-9 sm:min-h-10 px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0"
            >
              <ArrowUturnLeftIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
              <span>Topics</span>
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-white border-2 border-indigo-200 px-2.5 sm:px-4 py-1 font-display text-xs sm:text-sm font-extrabold text-indigo-950 shadow-xs min-w-0">
              <span aria-hidden="true" className="shrink-0">{selectedCategory.icon || "📚"}</span>
              <span className="truncate">{selectedCategory.name}</span>
            </span>

            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border-2 border-amber-300 px-2.5 sm:px-4 py-1 font-display text-xs sm:text-sm font-black text-amber-950 shadow-xs whitespace-nowrap shrink-0">
              <StarIcon className="h-4 w-4 sm:h-5 sm:w-5 text-amber-500 shrink-0" aria-hidden="true" />
              <span>Score: {liveScore}</span>
            </span>
          </div>

          {/* Segmented Progress Bar */}
          <div className="bg-white rounded-xl sm:rounded-2xl border-2 border-indigo-100 p-2.5 sm:p-3.5 shadow-xs">
            <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-slate-600 mb-1.5">
              <span>
                Question{" "}
                <strong className="text-indigo-700">
                  {currentQuestion + 1}
                </strong>{" "}
                of {quizQuestions.length}
              </span>

              {quizSettings.questionTimerEnabled && (
                <span
                  aria-label={`${displayTimeLeft} seconds remaining`}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-display text-xs sm:text-sm font-black transition-colors ${
                    isTimerUrgent
                      ? "bg-rose-50 border-rose-400 text-rose-700 animate-pulse"
                      : isTimerWarning
                        ? "bg-amber-50 border-amber-300 text-amber-800"
                        : "bg-indigo-50 border-indigo-200 text-indigo-800"
                  }`}
                >
                  <ClockIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">{displayTimeLeft}s</span>
                </span>
              )}

              <span>
                {Math.round(
                  ((currentQuestion + (hasAnswered ? 1 : 0)) /
                    quizQuestions.length) *
                    100
                )}
                % complete
              </span>
            </div>
            <div
              className="grid gap-1 sm:gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${quizQuestions.length}, minmax(0, 1fr))`,
              }}
              aria-hidden="true"
            >
              {quizQuestions.map((q, idx) => {
                let segClass = "bg-slate-200";
                if (idx < currentQuestion) {
                  segClass = "bg-indigo-500";
                } else if (idx === currentQuestion) {
                  segClass = hasAnswered
                    ? isCorrectSelection
                      ? "bg-emerald-500"
                      : "bg-rose-400"
                    : "bg-amber-400";
                }
                return (
                  <span
                    key={q.id ?? idx}
                    className={`h-2 sm:h-2.5 rounded-full transition-colors duration-200 ${segClass}`}
                  />
                );
              })}
            </div>
          </div>

          {/* Timeout Notice Banner */}
          {timeoutNotice && (
            <div
              role="alert"
              className="rounded-xl sm:rounded-2xl bg-rose-50 border-2 border-rose-300 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-rose-800 flex items-center justify-center gap-2 shadow-xs"
            >
              <ClockIcon className="h-4 w-4 sm:h-5 sm:w-5 text-rose-600 shrink-0" aria-hidden="true" />
              <span>{timeoutNotice}</span>
            </div>
          )}

          {/* Question & Options Clay Card */}
          <section className="kg-clay-card p-3.5 sm:p-6 lg:p-7 space-y-3.5 sm:space-y-5">
            {quizSettings.questionTimerEnabled && (
              <div
                className="h-1.5 sm:h-2 w-full rounded-full bg-slate-100 overflow-hidden"
                aria-hidden="true"
              >
                <div
                  className={`h-full rounded-full transition-[width,background-color] duration-300 ease-linear ${
                    isTimerUrgent
                      ? "bg-rose-500"
                      : isTimerWarning
                        ? "bg-amber-500"
                        : "bg-indigo-500"
                  }`}
                  style={{ width: `${timerPct}%` }}
                />
              </div>
            )}

            <h1 className="font-display text-lg sm:text-2xl lg:text-3xl font-black text-slate-900 leading-snug text-center">
              {activeQuestion?.question}
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3.5">
              {[
                activeQuestion?.option1,
                activeQuestion?.option2,
                activeQuestion?.option3,
                activeQuestion?.option4,
              ].map((option, index) => {
                if (!option) return null;
                const optionNum = index + 1;
                const letter = String.fromCharCode(65 + index);
                const isSelected = selectedOption === optionNum;
                const isRightOption = activeQuestion?.ans === optionNum;

                let btnClass =
                  "bg-white hover:bg-indigo-50/70 border-indigo-200 hover:border-indigo-400 text-slate-900 shadow-[0_3px_0_#C7D2FE] hover:-translate-y-0.5 active:translate-y-0.5";

                if (hasAnswered) {
                  if (isRightOption) {
                    btnClass =
                      "bg-emerald-50 border-emerald-500 text-emerald-950 shadow-[0_3px_0_#10B981]";
                  } else if (isSelected) {
                    btnClass =
                      "bg-rose-50 border-rose-400 text-rose-950 shadow-[0_3px_0_#FB7185]";
                  } else {
                    btnClass =
                      "bg-slate-50 border-slate-200 text-slate-400 opacity-75";
                  }
                }

                return (
                  <button
                    key={optionNum}
                    type="button"
                    disabled={hasAnswered}
                    onClick={() => handleSelectOption(optionNum)}
                    className={`w-full min-h-12 sm:min-h-15 px-3 py-2.5 sm:px-4 sm:py-3.5 rounded-xl sm:rounded-2xl border-2 text-left flex items-center justify-between gap-2.5 transition duration-150 ${
                      hasAnswered ? "cursor-default" : "cursor-pointer"
                    } ${btnClass}`}
                  >
                    <span className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border-2 font-display text-xs sm:text-base font-black ${
                          hasAnswered && isRightOption
                            ? "bg-emerald-500 text-white border-emerald-600"
                            : hasAnswered && isSelected
                              ? "bg-rose-500 text-white border-rose-600"
                              : OPTION_BADGE_STYLES[index]
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="font-display text-sm sm:text-lg lg:text-xl font-extrabold leading-snug break-words">
                        {option}
                      </span>
                    </span>

                    {hasAnswered && isRightOption && (
                      <CheckCircleIcon
                        className="h-5 w-5 sm:h-7 sm:w-7 text-emerald-600 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    {hasAnswered && isSelected && !isRightOption && (
                      <XCircleIcon
                        className="h-5 w-5 sm:h-7 sm:w-7 text-rose-600 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Feedback & Explanation Callout */}
            {hasAnswered ? (
              <div
                role="status"
                aria-live="polite"
                className={`rounded-xl sm:rounded-2xl border-2 p-3 sm:p-4 space-y-2.5 sm:space-y-3.5 ${
                  isCorrectSelection
                    ? "bg-emerald-50 border-emerald-300"
                    : "bg-amber-50 border-amber-300"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {isCorrectSelection ? (
                    <CheckCircleIcon
                      className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <LightBulbIcon
                      className="h-5 w-5 sm:h-6 sm:w-6 text-amber-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <div className="space-y-0.5">
                    <p
                      className={`font-display text-base sm:text-xl font-black ${
                        isCorrectSelection
                          ? "text-emerald-900"
                          : "text-amber-950"
                      }`}
                    >
                      {isCorrectSelection
                        ? "Awesome! That's correct!"
                        : `Good try! The correct answer is "${activeQuestion[`option${activeQuestion.ans}`]}".`}
                    </p>
                    {activeQuestion?.definition && (
                      <p className="text-xs sm:text-base text-slate-700 leading-relaxed">
                        {activeQuestion.definition}
                      </p>
                    )}
                  </div>
                </div>

                {quizSettings.autoNextEnabled && (
                  <div
                    className={`h-1.5 w-full rounded-full overflow-hidden ${
                      isCorrectSelection
                        ? "bg-emerald-200/80"
                        : "bg-amber-200/80"
                    }`}
                    aria-hidden="true"
                  >
                    <div
                      key={`${currentQuestion}-${selectedOption}`}
                      className={`h-full rounded-full kg-auto-next-bar ${
                        isCorrectSelection ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                      style={{
                        animationDuration: `${Math.max(1, Number(quizSettings.autoNextDelaySec) || 3)}s`,
                      }}
                    />
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                  {quizSettings.autoNextEnabled ? (
                    <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-700">
                      <ClockIcon
                        className={`h-4 w-4 shrink-0 ${
                          isCorrectSelection
                            ? "text-emerald-600"
                            : "text-amber-600"
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {isLastQuestion
                          ? `Showing results in ${autoNextRemaining ?? quizSettings.autoNextDelaySec}s...`
                          : `Next question in ${autoNextRemaining ?? quizSettings.autoNextDelaySec}s...`}
                      </span>
                    </p>
                  ) : (
                    <span className="hidden sm:inline" />
                  )}

                  <button
                    ref={nextBtnRef}
                    type="button"
                    onClick={handleAdvanceQuestion}
                    className="kg-btn-cta w-full sm:w-auto min-h-11 sm:min-h-12 px-5 sm:px-7 py-2.5 text-sm sm:text-lg"
                  >
                    <span>
                      {isLastQuestion ? "See My Results" : "Next Question"}
                    </span>
                    <ArrowRightIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-center text-xs font-semibold text-slate-500">
                Tip: Tap an answer card or press keys 1–4 on your keyboard.
              </p>
            )}
          </section>
        </div>
      </div>
    );
  }

  // 3. RESULTS VIEW
  const totalQ = quizQuestions.length;
  const pct = totalQ > 0 ? Math.round((score / totalQ) * 100) : 0;
  const missedCount = Math.max(0, totalQ - score);
  const tier = getResultTier(pct);

  return (
    <div className="px-2.5 sm:px-5 lg:px-8 py-3 sm:py-6 lg:py-8">
      <div className="max-w-5xl mx-auto space-y-3.5 sm:space-y-5">
        {/* Celebration Hero Card */}
        <section className="kg-clay-card p-4 sm:p-8 text-center space-y-3.5 sm:space-y-5">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 font-display text-xs sm:text-sm font-extrabold text-indigo-900">
              <span aria-hidden="true">{selectedCategory.icon || "📚"}</span>
              <span>{selectedCategory.name}</span>
            </span>
          </div>

          {/* 3-Star Display */}
          <div
            className="flex items-center justify-center gap-1.5 sm:gap-2"
            aria-label={`${tier.stars} out of 3 stars`}
          >
            {[1, 2, 3].map((starIdx) =>
              starIdx <= tier.stars ? (
                <StarIcon
                  key={starIdx}
                  className={`text-amber-400 drop-shadow-xs ${
                    starIdx === 2 ? "h-9 w-9 sm:h-11 sm:w-11 -mt-1.5" : "h-7 w-7 sm:h-9 sm:w-9"
                  }`}
                  aria-hidden="true"
                />
              ) : (
                <StarOutlineIcon
                  key={starIdx}
                  className={`text-slate-300 ${
                    starIdx === 2 ? "h-9 w-9 sm:h-11 sm:w-11 -mt-1.5" : "h-7 w-7 sm:h-9 sm:w-9"
                  }`}
                  aria-hidden="true"
                />
              )
            )}
          </div>

          {/* Solid SVG Score Ring + Title */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8">
            <div className="relative h-24 w-24 sm:h-32 sm:w-32 flex items-center justify-center shrink-0">
              <svg
                className="h-24 w-24 sm:h-32 sm:w-32 -rotate-90"
                viewBox="0 0 120 120"
                aria-hidden="true"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="#FFFFFF"
                  stroke="#E2E8F0"
                  strokeWidth="12"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke={tier.ringColor}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 50}
                  strokeDashoffset={2 * Math.PI * 50 * (1 - pct / 100)}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-2xl sm:text-3xl font-black text-slate-900">
                  {pct}%
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-slate-500">
                  {score} / {totalQ}
                </span>
              </div>
            </div>

            <div className="text-center sm:text-left max-w-md space-y-1.5">
              <h1 className="font-display text-2xl sm:text-4xl font-black text-slate-900">
                {tier.title}
              </h1>
              <p className="text-sm sm:text-base lg:text-lg text-slate-600">
                {tier.subtitle}
              </p>

              <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
                <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs sm:text-sm font-bold text-emerald-800">
                  <CheckCircleIcon className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>{score} Correct</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-xl bg-rose-50 border border-rose-200 px-2.5 py-1 text-xs sm:text-sm font-bold text-rose-800">
                  <XCircleIcon className="h-4 w-4 text-rose-600" aria-hidden="true" />
                  <span>{missedCount} Missed</span>
                </span>
              </div>
            </div>
          </div>

          {/* Save Status Banner */}
          {user ? (
            <div
              role="status"
              className="mx-auto max-w-2xl rounded-xl sm:rounded-2xl bg-emerald-50 border-2 border-emerald-200 px-3.5 py-2.5 sm:px-5 sm:py-3 text-emerald-950 font-bold text-xs sm:text-base flex items-center justify-center gap-2"
            >
              <TrophyIcon className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>
                {savingScore
                  ? "Saving your score to your dashboard..."
                  : savedRankInfo?.rank
                    ? `Saved! Your Leaderboard Rank is #${savedRankInfo.rank} of ${savedRankInfo.totalRankedPlayers}.`
                    : savedRankInfo?.quizzesNeeded > 0
                      ? `Saved! Complete ${savedRankInfo.quizzesNeeded} more quiz${savedRankInfo.quizzesNeeded === 1 ? "" : "zes"} to qualify for the Accuracy Leaderboard!`
                      : "Saved to your Quiz Participation History!"}
              </span>
            </div>
          ) : (
            <div
              role="status"
              className="mx-auto max-w-2xl rounded-xl sm:rounded-2xl bg-indigo-50 border-2 border-indigo-200 px-3.5 py-3 sm:px-5 sm:py-3.5 text-slate-800 text-xs sm:text-base space-y-1"
            >
              {guestSavedBanner && (
                <p className="font-bold text-emerald-800 flex items-center justify-center gap-1.5">
                  <CheckCircleIcon className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>
                    Saved to Guest Progress on this device! (
                    {guestStats.quizzesPlayed} quiz
                    {guestStats.quizzesPlayed === 1 ? "" : "zes"} · Best:{" "}
                    {guestStats.bestScore} pts · Avg: {guestStats.avgPercentage}
                    %)
                  </span>
                </p>
              )}
              <p>
                Want to save your rounds forever and climb the Leaderboard?{" "}
                <Link
                  to="/register"
                  className="text-indigo-700 font-extrabold hover:underline"
                >
                  Register Free
                </Link>{" "}
                or{" "}
                <Link
                  to="/login"
                  className="text-indigo-700 font-extrabold hover:underline"
                >
                  Sign In
                </Link>{" "}
                — your guest scores sync automatically!
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap justify-center gap-2 sm:gap-3 pt-1">
            <button
              type="button"
              onClick={() => startQuiz(selectedCategory)}
              className="kg-btn-success min-h-10 sm:min-h-12 px-3 sm:px-5 py-2 text-xs sm:text-base whitespace-nowrap"
            >
              <ArrowPathIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
              <span>Play Again</span>
            </button>
            <button
              type="button"
              onClick={handleBackToTopics}
              className="kg-btn-cta min-h-10 sm:min-h-12 px-3 sm:px-5 py-2 text-xs sm:text-base whitespace-nowrap"
            >
              <Squares2X2Icon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
              <span>Choose Topic</span>
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="kg-btn-primary min-h-10 sm:min-h-12 px-3 sm:px-5 py-2 text-xs sm:text-base whitespace-nowrap"
            >
              <ShareIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
              <span>Share Result</span>
            </button>
            {user && (
              <Link
                to={user.role === "ADMIN" ? "/admin" : "/dashboard"}
                className="kg-btn-soft min-h-10 sm:min-h-12 px-3 sm:px-5 py-2 text-xs sm:text-base whitespace-nowrap"
              >
                <TrophyIcon className="h-4 w-4 sm:h-5 sm:w-5 text-indigo-600 shrink-0" aria-hidden="true" />
                <span>My Dashboard</span>
              </Link>
            )}
            {activeEventSlug && (
              <Link
                to={`/events/${encodeURIComponent(activeEventSlug)}`}
                className="kg-btn-cta min-h-10 sm:min-h-12 px-3 sm:px-5 py-2 text-xs sm:text-base whitespace-nowrap"
              >
                <TrophyIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                <span>View Event Rank</span>
              </Link>
            )}
          </div>
        </section>

        {/* Wrong Answers Review */}
        {wrongAnswers.length > 0 && (
          <section className="kg-clay-card p-3.5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <LightBulbIcon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="wrong-answers-heading"
                  className="font-display text-lg sm:text-2xl font-black text-slate-900"
                >
                  Review &amp; Learn ({wrongAnswers.length})
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Check the explanations below to master these questions next
                  time!
                </p>
              </div>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-labelledby="wrong-answers-heading"
              className="wrong-answers-table-wrapper rounded-xl sm:rounded-2xl border-2 border-indigo-100"
            >
              <table className="wrong-answers-table bg-white">
                <thead>
                  <tr className="bg-[#F8FAFF] text-slate-700 text-xs sm:text-sm uppercase tracking-wider">
                    <th
                      scope="col"
                      className="py-2.5 px-3 sm:py-3 sm:px-4 border-b-2 border-indigo-100 text-left font-extrabold"
                    >
                      Question
                    </th>
                    <th
                      scope="col"
                      className="py-2.5 px-3 sm:py-3 sm:px-4 border-b-2 border-indigo-100 text-left font-extrabold"
                    >
                      Your Answer
                    </th>
                    <th
                      scope="col"
                      className="py-2.5 px-3 sm:py-3 sm:px-4 border-b-2 border-indigo-100 text-left font-extrabold"
                    >
                      Correct Answer
                    </th>
                    <th
                      scope="col"
                      className="py-2.5 px-3 sm:py-3 sm:px-4 border-b-2 border-indigo-100 text-left font-extrabold"
                    >
                      Explanation
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {wrongAnswers.map((item, index) => (
                    <tr
                      key={index}
                      className="border-b border-slate-100 hover:bg-indigo-50/30"
                    >
                      <th
                        scope="row"
                        className="py-2.5 px-3 sm:py-3 sm:px-4 text-sm sm:text-base text-slate-900 font-bold text-left align-top"
                      >
                        {item.question}
                      </th>
                      <td className="py-2 px-3 sm:py-3 sm:px-4 text-xs sm:text-sm align-top">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 border border-rose-200 px-2 py-0.5 text-rose-700 font-bold">
                          {item.timedOut && (
                            <ClockIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>{item.yourAnswer}</span>
                        </span>
                      </td>
                      <td className="py-2 px-3 sm:py-3 sm:px-4 text-xs sm:text-sm align-top">
                        <span className="inline-block rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-emerald-800 font-bold">
                          {item.correctAnswer}
                        </span>
                      </td>
                      <td className="py-2 px-3 sm:py-3 sm:px-4 text-xs sm:text-sm text-slate-700 leading-relaxed align-top">
                        {item.explanation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      <ShareResultModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        shareData={{
          headline: `${selectedCategory.icon || "📚"} ${selectedCategory.name} Quiz`,
          text: `🎉 I scored ${score}/${totalQ} (${pct}%) in ${selectedCategory.name} on Kids Genius!${
            savedRankInfo?.rank
              ? ` I'm ranked #${savedRankInfo.rank} on the Leaderboard!`
              : ""
          } Think you can beat my score?`,
        }}
      />
    </div>
  );
};

export default Quiz;
