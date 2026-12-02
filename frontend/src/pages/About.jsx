import { Link } from "react-router-dom";
import {
  HeartIcon,
  LightBulbIcon,
  PlayIcon,
  ShieldCheckIcon,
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
    <div className="px-2.5 sm:px-5 lg:px-8 py-4 sm:py-8 lg:py-10">
      <div className="max-w-6xl mx-auto space-y-4 sm:space-y-8">
        {/* Hero Banner */}
        <section className="rounded-2xl sm:rounded-[2rem] bg-indigo-600 text-white p-4 sm:p-9 lg:p-12 shadow-xl border-2 border-indigo-500 text-center">
          <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight mb-2 sm:mb-4">
            Making Learning Feel Like Play
          </h1>
          <p className="text-sm sm:text-lg lg:text-xl text-indigo-100 max-w-3xl mx-auto leading-relaxed">
            Kids Genius was created for curious minds aged 6–12. We believe every
            child learns fastest when questions feel encouraging, colorful, and
            full of discovery.
          </p>
        </section>

        {/* Three Pillars */}
        <section aria-label="Our core values">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-5">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <article
                  key={pillar.title}
                  className="kg-clay-card p-4 sm:p-6 flex flex-row md:flex-col items-start gap-3 md:gap-0"
                >
                  <div
                    className={`inline-flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl border-2 md:mb-4 ${pillar.tint}`}
                  >
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-lg sm:text-xl lg:text-2xl font-extrabold text-slate-900 mb-1 sm:mb-2">
                      {pillar.title}
                    </h2>
                    <p className="text-xs sm:text-sm lg:text-base text-slate-600 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* How We Craft Questions */}
        <section className="kg-clay-card p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-7 items-center">
          <div className="lg:col-span-7 space-y-2 sm:space-y-3.5">
            <h2 className="font-display text-xl sm:text-3xl lg:text-4xl font-black text-slate-900">
              Encouraging, Clear, and Age-Appropriate
            </h2>
            <p className="text-sm sm:text-base lg:text-lg text-slate-600 leading-relaxed">
              Each 10-question round mixes fresh, randomized questions across our
              growing topic library—including Science, Animals, Geography, Math,
              and Pakistan General Knowledge. Whether a child scores 10/10 or
              learns 5 new facts along the way, every round ends with positive
              reinforcement.
            </p>
          </div>

          <div className="lg:col-span-5 rounded-xl sm:rounded-2xl bg-[#F4F7FF] border-2 border-indigo-100 p-4 sm:p-5 space-y-3 sm:space-y-4">
            <div className="flex items-start gap-2.5 sm:gap-3">
              <HeartIcon className="h-5 w-5 sm:h-6 sm:w-6 text-pink-500 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="font-display font-extrabold text-base sm:text-lg text-slate-900">
                  Play Anytime, Anywhere
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  Start immediately as a guest—no signup barrier—or create a
                  free learner profile to track your personal bests and
                  leaderboard rank.
                </p>
              </div>
            </div>
            <div className="pt-1 grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-3">
              <Link
                to="/quiz"
                className="kg-btn-cta sm:flex-1 min-h-10 sm:min-h-11 px-3 sm:px-5 py-2 text-xs sm:text-base whitespace-nowrap"
              >
                <PlayIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                <span>Play a Quiz</span>
              </Link>
              <Link
                to="/contact"
                className="kg-btn-soft sm:flex-1 min-h-10 sm:min-h-11 px-3 sm:px-5 py-2 text-xs sm:text-base whitespace-nowrap"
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
