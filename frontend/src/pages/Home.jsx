import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRightIcon,
  BoltIcon,
  CheckCircleIcon,
  LightBulbIcon,
  PlayIcon,
  ShieldCheckIcon,
  TrophyIcon,
  XCircleIcon,
} from "@heroicons/react/24/solid";
import { useAuth } from "../context/authContextStore";
import HomeEventBanner from "../components/Events/HomeEventBanner";

const DEMO_QUESTION = {
  topic: "Space & Planets",
  question: "Which planet in our solar system is famous for its giant icy rings?",
  options: ["Mars", "Saturn", "Mercury", "Venus"],
  correctIndex: 1,
  fact: "Saturn's sparkling rings are made of billions of chunks of ice and rock!",
};

const TOPIC_SHOWCASE = [
  { name: "Science", icon: "🚀", tint: "bg-sky-50 border-sky-200 text-sky-900" },
  { name: "Animals", icon: "🐾", tint: "bg-emerald-50 border-emerald-200 text-emerald-900" },
  { name: "Geography", icon: "🌍", tint: "bg-indigo-50 border-indigo-200 text-indigo-900" },
  { name: "Math", icon: "🔢", tint: "bg-amber-50 border-amber-200 text-amber-900" },
  { name: "Pakistan GK", icon: "🇵🇰", tint: "bg-teal-50 border-teal-200 text-teal-900" },
  { name: "All Topics Mix", icon: "🎲", tint: "bg-pink-50 border-pink-200 text-pink-900" },
];

const FEATURES = [
  {
    title: "Bite-Sized 10-Question Rounds",
    description:
      "Fast, lively quiz sessions designed to hold attention without feeling like homework.",
    icon: BoltIcon,
    iconBg: "bg-amber-100 text-amber-700 border-amber-200",
  },
  {
    title: "Instant Kid-Friendly Explanations",
    description:
      "Every question teaches something memorable—so missed answers turn into aha! moments.",
    icon: LightBulbIcon,
    iconBg: "bg-indigo-100 text-indigo-700 border-indigo-200",
  },
  {
    title: "Safe, Ad-Free & Built for Ages 6–12",
    description:
      "Big tap targets, clear typography, and zero distracting ads—great for home or classroom.",
    icon: ShieldCheckIcon,
    iconBg: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
  {
    title: "Track Progress & Climb Ranks",
    description:
      "Play instantly as a guest on your device, or sign in free to save history and join the leaderboard.",
    icon: TrophyIcon,
    iconBg: "bg-pink-100 text-pink-700 border-pink-200",
  },
];

const STEPS = [
  {
    step: "1",
    title: "Pick a Topic",
    description: "Choose Science, Animals, Math, Geography, or a surprise All-Topics mix.",
    badge: "bg-indigo-600 text-white",
  },
  {
    step: "2",
    title: "Play 10 Fun Questions",
    description: "Tap big colorful answers and get instant feedback with fun facts.",
    badge: "bg-amber-500 text-slate-950",
  },
  {
    step: "3",
    title: "Review & Level Up",
    description: "See your star rating, learn from tricky questions, and beat your best score!",
    badge: "bg-emerald-600 text-white",
  },
];

const Home = () => {
  const { user } = useAuth();
  const [demoChoice, setDemoChoice] = useState(null);

  const isDemoCorrect = demoChoice === DEMO_QUESTION.correctIndex;

  return (
    <div className="flex flex-col">
      {/* Live / Upcoming Event Announcement Banner */}
      <HomeEventBanner />

      {/* Hero Section */}
      <section className="px-2.5 sm:px-5 lg:px-8 pt-3 sm:pt-6 lg:pt-8 pb-4 sm:pb-6">
        <div className="max-w-7xl mx-auto rounded-2xl sm:rounded-[2rem] bg-indigo-600 text-white shadow-[0_24px_50px_-18px_rgba(79,70,229,0.45)] overflow-hidden relative border-2 border-indigo-500">
          <div className="relative z-10 px-4 py-5 sm:px-8 sm:py-10 lg:px-12 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-7 text-center lg:text-left">
              <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl xl:text-6xl font-black leading-[1.1] tracking-tight mb-2.5 sm:mb-4">
                Turn Everyday Curiosity Into{" "}
                <span className="text-yellow-300">Genius Superpowers!</span>
              </h1>

              <p className="text-sm sm:text-lg lg:text-xl text-indigo-100 leading-relaxed max-w-2xl mx-auto lg:mx-0 mb-4 sm:mb-7">
                Play bright, joyful 10-question quizzes across Science, Animals,
                Math, Geography, and more—with instant explanations that make
                learning feel like a game.
              </p>

              <div className="grid grid-cols-2 sm:flex sm:flex-row items-center justify-center lg:justify-start gap-2.5 sm:gap-4">
                <Link
                  to="/quiz"
                  className="kg-btn-cta w-full sm:w-auto min-h-11 sm:min-h-13 px-3.5 sm:px-7 py-2.5 sm:py-3.5 text-sm sm:text-lg lg:text-xl whitespace-nowrap"
                >
                  <PlayIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                  <span>Start Quiz</span>
                </Link>

                {user ? (
                  <Link
                    to={user.role === "ADMIN" ? "/admin" : "/dashboard"}
                    className="inline-flex items-center justify-center gap-1.5 sm:gap-2 w-full sm:w-auto min-h-11 sm:min-h-13 px-3 sm:px-6 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl bg-white/15 hover:bg-white/25 border-2 border-white/30 text-white font-display font-extrabold text-sm sm:text-lg transition whitespace-nowrap"
                  >
                    <TrophyIcon className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-300 shrink-0" aria-hidden="true" />
                    <span>
                      {user.role === "ADMIN" ? "Admin Portal" : "Dashboard"}
                    </span>
                  </Link>
                ) : (
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-1.5 sm:gap-2 w-full sm:w-auto min-h-11 sm:min-h-13 px-3 sm:px-6 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl bg-white/15 hover:bg-white/25 border-2 border-white/30 text-white font-display font-extrabold text-sm sm:text-lg transition whitespace-nowrap"
                  >
                    <span>Save Scores</span>
                    <ArrowRightIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>

            {/* Interactive Mini Quiz Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl sm:rounded-3xl bg-white text-slate-900 p-3.5 sm:p-6 shadow-2xl border-2 border-indigo-100">
                <p className="text-xs sm:text-sm font-bold text-indigo-700 mb-1 sm:mb-1.5">
                  {DEMO_QUESTION.topic}
                </p>

                <p className="font-display text-base sm:text-xl font-extrabold text-slate-900 leading-snug mb-3 sm:mb-4">
                  {DEMO_QUESTION.question}
                </p>

                <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                  {DEMO_QUESTION.options.map((option, idx) => {
                    const isSelected = demoChoice === idx;
                    const isAnswer = idx === DEMO_QUESTION.correctIndex;
                    let optionStyle =
                      "bg-slate-50 hover:bg-indigo-50 border-slate-200 hover:border-indigo-300 text-slate-800";

                    if (demoChoice !== null) {
                      if (isAnswer) {
                        optionStyle =
                          "bg-emerald-50 border-emerald-500 text-emerald-900";
                      } else if (isSelected) {
                        optionStyle = "bg-rose-50 border-rose-400 text-rose-900";
                      } else {
                        optionStyle =
                          "bg-slate-50 border-slate-200 text-slate-400";
                      }
                    }

                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setDemoChoice(idx)}
                        className={`min-h-10 sm:min-h-12 px-2.5 sm:px-3.5 py-2 rounded-xl border-2 font-display font-extrabold text-sm sm:text-base text-left flex items-center justify-between gap-1.5 transition cursor-pointer ${optionStyle}`}
                      >
                        <span className="truncate">
                          <span className="inline-block w-4 sm:w-5 text-xs font-black opacity-65">
                            {String.fromCharCode(65 + idx)}.
                          </span>
                          {option}
                        </span>
                        {demoChoice !== null && isAnswer && (
                          <CheckCircleIcon
                            className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-600 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {demoChoice !== null && isSelected && !isAnswer && (
                          <XCircleIcon
                            className="h-4 w-4 sm:h-5 sm:w-5 text-rose-600 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {demoChoice !== null ? (
                  <div
                    role="status"
                    className={`mt-3 sm:mt-4 rounded-xl sm:rounded-2xl p-3 border text-xs sm:text-sm font-medium ${
                      isDemoCorrect
                        ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                        : "bg-amber-50 border-amber-200 text-amber-950"
                    }`}
                  >
                    <p className="font-display font-extrabold mb-0.5">
                      {isDemoCorrect
                        ? "Spot on! You're a space star!"
                        : "Nice try! The answer is Saturn."}
                    </p>
                    <p className="text-slate-700">{DEMO_QUESTION.fact}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setDemoChoice(null)}
                        className="text-xs font-bold text-indigo-700 hover:underline cursor-pointer"
                      >
                        Reset preview
                      </button>
                      <Link
                        to="/quiz"
                        className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-700 hover:text-indigo-900"
                      >
                        <span>Play full 10-question round</span>
                        <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2.5 sm:mt-3.5 text-xs font-semibold text-slate-500 text-center">
                    Tap an answer above to preview instant feedback!
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Topic Discovery Strip */}
      <section className="px-2.5 sm:px-5 lg:px-8 py-3 sm:py-5">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 sm:mb-4">
            <h2 className="font-display text-lg sm:text-2xl font-extrabold text-slate-900">
              Explore Fun Quiz Topics
            </h2>
            <Link
              to="/quiz"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-indigo-700 hover:text-indigo-900 transition"
            >
              <span>Browse all topics</span>
              <ArrowRightIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2 sm:gap-3">
            {TOPIC_SHOWCASE.map((topic) => (
              <Link
                key={topic.name}
                to="/quiz"
                className={`flex items-center gap-2 sm:gap-2.5 rounded-xl sm:rounded-2xl border-2 px-2.5 py-2 sm:px-3.5 sm:py-3 font-display font-extrabold text-xs sm:text-sm lg:text-base shadow-xs hover:-translate-y-0.5 hover:shadow-md transition ${topic.tint}`}
              >
                <span className="text-lg sm:text-2xl shrink-0" aria-hidden="true">
                  {topic.icon}
                </span>
                <span className="truncate">{topic.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why Kids & Parents Love Kids Genius */}
      <section className="px-2.5 sm:px-5 lg:px-8 py-5 sm:py-10 lg:py-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-8">
            <h2 className="font-display text-xl sm:text-3xl lg:text-4xl font-black text-slate-900 mb-1.5 sm:mb-2.5">
              Why Kids &amp; Parents Love Kids Genius
            </h2>
            <p className="text-sm sm:text-base lg:text-lg text-slate-600">
              Every detail—from chunky buttons to cheerful explanations—is crafted
              to build real confidence.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-5">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="kg-clay-card p-3.5 sm:p-5 lg:p-6 flex flex-row sm:flex-col items-start gap-3 sm:gap-0 hover:-translate-y-1 transition-transform duration-200"
                >
                  <div
                    className={`inline-flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl border-2 sm:mb-4 ${feature.iconBg}`}
                  >
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base sm:text-lg lg:text-xl font-extrabold text-slate-900 mb-1 sm:mb-2 leading-snug">
                      {feature.title}
                    </h3>
                    <p className="text-xs sm:text-sm lg:text-base text-slate-600 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="px-2.5 sm:px-5 lg:px-8 py-4 sm:py-8 lg:py-10">
        <div className="max-w-7xl mx-auto kg-clay-card p-4 sm:p-8 lg:p-10 bg-white">
          <div className="text-center max-w-xl mx-auto mb-4 sm:mb-7">
            <h2 className="font-display text-xl sm:text-3xl font-black text-slate-900">
              How a Quiz Round Works
            </h2>
            <p className="text-slate-600 mt-1 text-sm sm:text-base lg:text-lg">
              Ready to play in under 5 seconds—no signup required!
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-5">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl sm:rounded-2xl bg-[#F8FAFF] border-2 border-indigo-100 p-3.5 sm:p-5 flex flex-row md:flex-col items-start md:items-center text-left md:text-center gap-3 md:gap-0"
              >
                <span
                  className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl font-display text-base sm:text-xl font-black shadow-sm md:mb-3.5 ${item.badge}`}
                >
                  {item.step}
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-base sm:text-lg lg:text-xl font-extrabold text-slate-900 mb-0.5 sm:mb-1.5">
                    {item.title}
                  </h3>
                  <p className="text-slate-600 text-xs sm:text-sm lg:text-base leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Callout Banner */}
      <section className="px-2.5 sm:px-5 lg:px-8 pt-3 sm:pt-5 pb-6 sm:pb-12">
        <div className="max-w-7xl mx-auto rounded-2xl sm:rounded-3xl bg-amber-100 border-2 border-amber-300 p-4 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-3.5 sm:gap-6 shadow-md">
          <div className="max-w-2xl">
            <h2 className="font-display text-xl sm:text-3xl font-black text-slate-900 mb-1 sm:mb-2">
              Ready to test your knowledge?
            </h2>
            <p className="text-sm sm:text-base lg:text-lg text-slate-700">
              Jump straight into a 10-question adventure now. Your guest progress
              is saved automatically on this device!
            </p>
          </div>
          <Link
            to="/quiz"
            className="kg-btn-cta w-full sm:w-auto min-h-11 sm:min-h-13 px-5 sm:px-7 py-2.5 sm:py-3.5 text-base sm:text-lg lg:text-xl shrink-0 whitespace-nowrap"
          >
            <PlayIcon className="h-5 w-5 sm:h-6 sm:w-6 shrink-0" aria-hidden="true" />
            <span>Start a Quiz Round</span>
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
