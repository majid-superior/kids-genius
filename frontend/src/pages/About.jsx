import { Link } from "react-router-dom";
import {
  AcademicCapIcon,
  HeartIcon,
  LightBulbIcon,
  PlayIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UserGroupIcon,
} from "@heroicons/react/24/solid";

const PILLARS = [
  {
    title: "Playful Curiosity First",
    description:
      "We turn general knowledge—from outer space and wildlife to everyday math and geography—into quick, memorable challenges kids actually ask to replay.",
    icon: LightBulbIcon,
    tint: "bg-amber-100 text-amber-700 border-amber-200",
  },
  {
    title: "Safe & Distraction-Free",
    description:
      "No pop-up ads, no noisy clutter, and no confusing menus. Kids Genius stays clean, bright, and welcoming on phones, tablets, and classroom screens.",
    icon: ShieldCheckIcon,
    tint: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
  {
    title: "Built for Home & Classroom",
    description:
      "Every missed question includes a warm, kid-friendly explanation so parents, teachers, and students can celebrate progress together.",
    icon: UserGroupIcon,
    tint: "bg-indigo-100 text-indigo-700 border-indigo-200",
  },
];

const About = () => {
  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Hero Banner */}
        <section className="rounded-[2rem] bg-linear-to-br from-indigo-600 via-blue-600 to-violet-700 text-white p-8 sm:p-12 lg:p-14 shadow-xl kg-hero-pattern border-2 border-indigo-400/40 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-4 py-1.5 text-sm font-bold text-yellow-200 mb-5">
            <SparklesIcon className="h-4 w-4 text-yellow-300" aria-hidden="true" />
            <span>Our Story &amp; Mission</span>
          </span>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight mb-5">
            Making Learning Feel Like Play
          </h1>
          <p className="text-lg sm:text-xl text-indigo-100 max-w-3xl mx-auto leading-relaxed">
            Kids Genius was created for curious minds aged 6–12. We believe every
            child learns fastest when questions feel encouraging, colorful, and
            full of discovery.
          </p>
        </section>

        {/* Three Pillars */}
        <section aria-label="Our core values">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <article key={pillar.title} className="kg-clay-card p-7">
                  <div
                    className={`inline-flex h-13 w-13 items-center justify-center rounded-2xl border-2 mb-5 ${pillar.tint}`}
                  >
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900 mb-3">
                    {pillar.title}
                  </h2>
                  <p className="text-base text-slate-600 leading-relaxed">
                    {pillar.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* How We Craft Questions */}
        <section className="kg-clay-card p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-indigo-700">
              <AcademicCapIcon className="h-5 w-5" aria-hidden="true" />
              <span>How We Design Every Quiz</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-black text-slate-900">
              Encouraging, Clear, and Age-Appropriate
            </h2>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              Each 10-question round mixes fresh, randomized questions across our
              growing topic library—including Science, Animals, Geography, Math,
              and Pakistan General Knowledge. Whether a child scores 10/10 or
              learns 5 new facts along the way, every round ends with positive
              reinforcement.
            </p>
          </div>

          <div className="lg:col-span-5 rounded-3xl bg-[#F4F7FF] border-2 border-indigo-100 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <HeartIcon className="h-6 w-6 text-pink-500 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="font-display font-extrabold text-lg text-slate-900">
                  Play Anytime, Anywhere
                </h3>
                <p className="text-sm text-slate-600">
                  Start immediately as a guest—no signup barrier—or create a
                  free learner profile to track your personal bests and
                  leaderboard rank.
                </p>
              </div>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/quiz"
                className="kg-btn-cta flex-1 min-h-12 px-6 py-3 text-base"
              >
                <PlayIcon className="h-5 w-5" aria-hidden="true" />
                <span>Play a Quiz</span>
              </Link>
              <Link
                to="/contact"
                className="kg-btn-soft flex-1 min-h-12 px-6 py-3 text-base"
              >
                <span>Share Feedback</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default About;
