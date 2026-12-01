import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AcademicCapIcon,
  ArrowRightIcon,
  BoltIcon,
  CheckCircleIcon,
  LightBulbIcon,
  PlayIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TrophyIcon,
  XCircleIcon,
} from "@heroicons/react/24/solid";
import { useAuth } from "../context/authContextStore";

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
      {/* Hero Section */}
      <section className="px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-8">
        <div className="max-w-7xl mx-auto rounded-[2rem] bg-linear-to-br from-indigo-600 via-blue-600 to-violet-700 text-white shadow-[0_24px_50px_-18px_rgba(79,70,229,0.45)] overflow-hidden relative kg-hero-pattern border-2 border-indigo-400/40">
          <div className="relative z-10 px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-7 text-center lg:text-left">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/25 px-4 py-1.5 text-sm font-bold text-yellow-200 backdrop-blur-xs mb-5">
                <SparklesIcon className="h-4 w-4 text-yellow-300" aria-hidden="true" />
                <span>Ages 6–12 · 100% Free &amp; Ad-Free</span>
              </span>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black leading-[1.08] tracking-tight mb-5">
                Turn Everyday Curiosity Into{" "}
                <span className="text-yellow-300">Genius Superpowers!</span>
              </h1>

              <p className="text-lg sm:text-xl text-indigo-100 leading-relaxed max-w-2xl mx-auto lg:mx-0 mb-8">
                Play bright, joyful 10-question quizzes across Science, Animals,
                Math, Geography, and more—with instant explanations that make
                learning feel like a game.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <Link
                  to="/quiz"
                  className="kg-btn-cta w-full sm:w-auto min-h-14 px-8 py-4 text-xl"
                >
                  <PlayIcon className="h-6 w-6" aria-hidden="true" />
                  <span>Start Quiz Now</span>
                </Link>

                {user ? (
                  <Link
                    to={user.role === "ADMIN" ? "/admin" : "/dashboard"}
                    className="inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-14 px-7 py-4 rounded-2xl bg-white/15 hover:bg-white/25 border-2 border-white/30 text-white font-display font-extrabold text-lg transition"
                  >
                    <TrophyIcon className="h-5 w-5 text-yellow-300" aria-hidden="true" />
                    <span>
                      {user.role === "ADMIN" ? "Open Admin Portal" : "My Dashboard"}
                    </span>
                  </Link>
                ) : (
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-14 px-7 py-4 rounded-2xl bg-white/15 hover:bg-white/25 border-2 border-white/30 text-white font-display font-extrabold text-lg transition"
                  >
                    <span>Save Scores Free</span>
                    <ArrowRightIcon className="h-5 w-5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>

            {/* Interactive Mini Quiz Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-white text-slate-900 p-6 sm:p-7 shadow-2xl border-2 border-indigo-100">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-extrabold text-indigo-800">
                    <AcademicCapIcon className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                    <span>Try a Quick Question</span>
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {DEMO_QUESTION.topic}
                  </span>
                </div>

                <p className="font-display text-lg sm:text-xl font-extrabold text-slate-900 leading-snug mb-4">
                  {DEMO_QUESTION.question}
                </p>

                <div className="grid grid-cols-2 gap-2.5">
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
                        className={`min-h-12 px-3.5 py-2.5 rounded-xl border-2 font-display font-extrabold text-base text-left flex items-center justify-between gap-2 transition cursor-pointer ${optionStyle}`}
                      >
                        <span>
                          <span className="inline-block w-5 text-xs font-black opacity-65">
                            {String.fromCharCode(65 + idx)}.
                          </span>
                          {option}
                        </span>
                        {demoChoice !== null && isAnswer && (
                          <CheckCircleIcon
                            className="h-5 w-5 text-emerald-600 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {demoChoice !== null && isSelected && !isAnswer && (
                          <XCircleIcon
                            className="h-5 w-5 text-rose-600 shrink-0"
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
                    className={`mt-4 rounded-2xl p-3.5 border text-sm font-medium ${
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
                    <div className="mt-2.5 flex items-center justify-between gap-2">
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
                  <p className="mt-4 text-xs font-semibold text-slate-500 text-center">
                    Tap an answer above to preview instant feedback!
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Topic Discovery Strip */}
      <section className="px-4 sm:px-6 lg:px-8 py-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
              Explore Fun Quiz Topics
            </h2>
            <Link
              to="/quiz"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-700 hover:text-indigo-900 transition"
            >
              <span>Browse all topics</span>
              <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {TOPIC_SHOWCASE.map((topic) => (
              <Link
                key={topic.name}
                to="/quiz"
                className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 font-display font-extrabold text-base shadow-xs hover:-translate-y-0.5 hover:shadow-md transition ${topic.tint}`}
              >
                <span className="text-2xl shrink-0" aria-hidden="true">
                  {topic.icon}
                </span>
                <span className="truncate">{topic.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why Kids & Parents Love Kids Genius */}
      <section className="px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="inline-block rounded-full bg-indigo-100 text-indigo-800 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider mb-3">
              Designed for Young Learners
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-black text-slate-900 mb-3">
              Why Kids &amp; Parents Love Kids Genius
            </h2>
            <p className="text-base sm:text-lg text-slate-600">
              Every detail—from chunky buttons to cheerful explanations—is crafted
              to build real confidence.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="kg-clay-card p-6 flex flex-col items-start hover:-translate-y-1 transition-transform duration-200"
                >
                  <div
                    className={`inline-flex h-13 w-13 items-center justify-center rounded-2xl border-2 mb-5 ${feature.iconBg}`}
                  >
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-extrabold text-slate-900 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-base text-slate-600 leading-relaxed">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="max-w-7xl mx-auto kg-clay-card p-6 sm:p-10 bg-white">
          <div className="text-center max-w-xl mx-auto mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-900">
              How a Quiz Round Works
            </h2>
            <p className="text-slate-600 mt-1.5 text-base sm:text-lg">
              Ready to play in under 5 seconds—no signup required!
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl bg-[#F8FAFF] border-2 border-indigo-100 p-6 flex flex-col items-center text-center"
              >
                <span
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl font-display text-xl font-black shadow-sm mb-4 ${item.badge}`}
                >
                  {item.step}
                </span>
                <h3 className="font-display text-xl font-extrabold text-slate-900 mb-2">
                  {item.title}
                </h3>
                <p className="text-slate-600 text-base leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Callout Banner */}
      <section className="px-4 sm:px-6 lg:px-8 pt-6 pb-14">
        <div className="max-w-7xl mx-auto rounded-3xl bg-linear-to-r from-amber-100 via-yellow-50 to-sky-100 border-2 border-amber-300 p-7 sm:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6 shadow-md">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-900 mb-2">
              Ready to test your knowledge?
            </h2>
            <p className="text-base sm:text-lg text-slate-700">
              Jump straight into a 10-question adventure now. Your guest progress
              is saved automatically on this device!
            </p>
          </div>
          <Link
            to="/quiz"
            className="kg-btn-cta min-h-14 px-8 py-4 text-lg sm:text-xl shrink-0"
          >
            <PlayIcon className="h-6 w-6" aria-hidden="true" />
            <span>Start a Quiz Round</span>
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
