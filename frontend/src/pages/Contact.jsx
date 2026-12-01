import { useState } from "react";
import {
  ChatBubbleLeftRightIcon,
  LightBulbIcon,
  PaperAirplaneIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "@heroicons/react/24/solid";

const QUICK_TOPICS = [
  "Suggest a new quiz topic",
  "Report a question or typo",
  "Share parent or teacher feedback",
];

const Contact = () => {
  const [message, setMessage] = useState("");

  const handleSendWhatsApp = () => {
    if (!message.trim()) return;

    const phoneNumber = "923224726890";
    const encodedMessage = encodeURIComponent(message.trim());
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    setMessage("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendWhatsApp();
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Banner */}
        <section className="rounded-[2rem] bg-linear-to-br from-indigo-600 via-blue-600 to-violet-700 text-white p-8 sm:p-12 shadow-xl kg-hero-pattern border-2 border-indigo-400/40 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-4 py-1.5 text-sm font-bold text-yellow-200 mb-4">
            <ChatBubbleLeftRightIcon className="h-4 w-4 text-yellow-300" aria-hidden="true" />
            <span>We&apos;d Love to Hear From You</span>
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-black tracking-tight mb-3">
            Get in Touch
          </h1>
          <p className="text-lg sm:text-xl text-indigo-100 max-w-2xl mx-auto">
            Have an idea for a new quiz topic, a question suggestion, or
            feedback for our team? Send us a direct message on WhatsApp!
          </p>
        </section>

        {/* Two-column Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Helpful Info Column */}
          <aside className="lg:col-span-5 space-y-5">
            <div className="kg-clay-card p-6 sm:p-7 space-y-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 border-2 border-indigo-200">
                <LightBulbIcon className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                Quick Ways We Can Help
              </h2>
              <p className="text-slate-600 text-base leading-relaxed">
                Tap any starter prompt below to pre-fill your message, or write
                your own note:
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_TOPICS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() =>
                      setMessage((prev) =>
                        prev.trim() ? prev : `Hi Kids Genius! I'd like to ${prompt.toLowerCase()}: `
                      )
                    }
                    className="rounded-xl border-2 border-indigo-100 bg-indigo-50/70 hover:bg-indigo-100 px-3.5 py-2 text-sm font-bold text-indigo-900 transition cursor-pointer text-left"
                  >
                    + {prompt}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-emerald-50 border-2 border-emerald-200 p-6 flex items-start gap-3.5">
              <ShieldCheckIcon
                className="h-7 w-7 text-emerald-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h3 className="font-display text-lg font-extrabold text-emerald-950">
                  Parent &amp; Teacher Friendly
                </h3>
                <p className="text-sm text-emerald-900/90 mt-1 leading-relaxed">
                  Messages open directly in your WhatsApp app so we never store
                  contact forms or personal info on third-party ad trackers.
                </p>
              </div>
            </div>
          </aside>

          {/* Direct Message Card */}
          <section className="lg:col-span-7 kg-clay-card p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-2">
              <SparklesIcon className="h-6 w-6 text-indigo-600" aria-hidden="true" />
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                Send Us a Message
              </h2>
            </div>
            <p className="text-slate-600 text-base mb-6">
              Press <strong>Enter</strong> to open WhatsApp directly, or{" "}
              <strong>Shift + Enter</strong> for a new line.
            </p>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="contact-whatsapp-message"
                  className="block font-display text-base font-extrabold text-slate-800 mb-2"
                >
                  Your Message
                </label>
                <textarea
                  id="contact-whatsapp-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  rows={5}
                  placeholder="Type your question, topic idea, or feedback here..."
                  className="form-control w-full rounded-2xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white p-4 text-base sm:text-lg text-slate-900 placeholder:text-slate-400 resize-y"
                />
                <div className="mt-1.5 flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Opens in WhatsApp in a new tab</span>
                  <span>{message.trim().length} characters</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSendWhatsApp}
                disabled={!message.trim()}
                className="kg-btn-success w-full min-h-14 px-6 py-4 text-lg sm:text-xl"
              >
                <PaperAirplaneIcon className="h-5 w-5" aria-hidden="true" />
                <span>Send via WhatsApp</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Contact;
