import { useState } from "react";
import {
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
    <div className="px-2.5 sm:px-5 lg:px-8 py-4 sm:py-8 lg:py-10">
      <div className="max-w-6xl mx-auto space-y-4 sm:space-y-7">
        {/* Header Banner */}
        <section className="rounded-2xl sm:rounded-[2rem] bg-indigo-600 text-white p-4 sm:p-9 shadow-xl border-2 border-indigo-500 text-center">
          <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight mb-1.5 sm:mb-2.5">
            Get in Touch
          </h1>
          <p className="text-sm sm:text-lg lg:text-xl text-indigo-100 max-w-2xl mx-auto">
            Have an idea for a new quiz topic, a question suggestion, or
            feedback for our team? Send us a direct message on WhatsApp!
          </p>
        </section>

        {/* Two-column Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-6 items-start">
          {/* Direct Message Card (First on mobile for quick action) */}
          <section className="lg:order-2 lg:col-span-7 kg-clay-card p-4 sm:p-7">
            <div className="flex items-center gap-2 mb-1.5">
              <SparklesIcon className="h-5 w-5 sm:h-6 sm:w-6 text-indigo-600 shrink-0" aria-hidden="true" />
              <h2 className="font-display text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900">
                Send Us a Message
              </h2>
            </div>
            <p className="text-slate-600 text-xs sm:text-base mb-4 sm:mb-5">
              Press <strong>Enter</strong> to open WhatsApp directly, or{" "}
              <strong>Shift + Enter</strong> for a new line.
            </p>

            <div className="space-y-3 sm:space-y-4">
              <div>
                <label
                  htmlFor="contact-whatsapp-message"
                  className="block font-display text-sm sm:text-base font-extrabold text-slate-800 mb-1.5"
                >
                  Your Message
                </label>
                <textarea
                  id="contact-whatsapp-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  rows={4}
                  placeholder="Type your question, topic idea, or feedback here..."
                  className="form-control w-full rounded-xl sm:rounded-2xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white p-3 sm:p-4 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 resize-y"
                />
                <div className="mt-1 flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Opens in WhatsApp in a new tab</span>
                  <span>{message.trim().length} characters</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSendWhatsApp}
                disabled={!message.trim()}
                className="kg-btn-success w-full min-h-11 sm:min-h-13 px-5 py-2.5 sm:py-3.5 text-base sm:text-lg"
              >
                <PaperAirplaneIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                <span>Send via WhatsApp</span>
              </button>
            </div>
          </section>

          {/* Helpful Info Column */}
          <aside className="lg:order-1 lg:col-span-5 space-y-3 sm:space-y-5">
            <div className="kg-clay-card p-4 sm:p-6 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-indigo-100 text-indigo-700 border-2 border-indigo-200">
                  <LightBulbIcon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                </div>
                <h2 className="font-display text-lg sm:text-2xl font-extrabold text-slate-900">
                  Quick Ways We Can Help
                </h2>
              </div>
              <p className="text-slate-600 text-xs sm:text-sm lg:text-base leading-relaxed">
                Tap any starter prompt below to pre-fill your message, or write
                your own note:
              </p>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {QUICK_TOPICS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() =>
                      setMessage((prev) =>
                        prev.trim() ? prev : `Hi Kids Genius! I'd like to ${prompt.toLowerCase()}: `
                      )
                    }
                    className="rounded-xl border-2 border-indigo-100 bg-indigo-50/70 hover:bg-indigo-100 px-3 py-1.5 text-xs sm:text-sm font-bold text-indigo-900 transition cursor-pointer text-left"
                  >
                    + {prompt}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl sm:rounded-3xl bg-emerald-50 border-2 border-emerald-200 p-4 sm:p-5 flex items-start gap-3">
              <ShieldCheckIcon
                className="h-6 w-6 sm:h-7 sm:w-7 text-emerald-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h3 className="font-display text-base sm:text-lg font-extrabold text-emerald-950">
                  Parent &amp; Teacher Friendly
                </h3>
                <p className="text-xs sm:text-sm text-emerald-900/90 mt-0.5 leading-relaxed">
                  Messages open directly in your WhatsApp app so we never store
                  contact forms or personal info on third-party ad trackers.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default Contact;
