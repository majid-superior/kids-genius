import { useState } from "react";
import {
  CheckIcon,
  ClipboardDocumentIcon,
  DevicePhoneMobileIcon,
  ShareIcon,
} from "@heroicons/react/24/outline";
import ModalDialog from "../Modal/ModalDialog";

const ShareResultModal = ({ open, onClose, shareData }) => {
  const [copied, setCopied] = useState(false);

  const siteUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://kids-genius-majid-superior.netlify.app";

  const headline =
    shareData?.headline || "Check out my Kids Genius Quiz score!";
  const summaryText =
    shareData?.text ||
    `I just played Kids Genius Quiz! Can you beat my score?`;
  const fullShareText = `${summaryText} Play here: ${siteUrl}/quiz`;

  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: "Kids Genius Quiz",
        text: summaryText,
        url: `${siteUrl}/quiz`,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullShareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const encodedFull = encodeURIComponent(fullShareText);
  const encodedText = encodeURIComponent(summaryText);
  const encodedUrl = encodeURIComponent(`${siteUrl}/quiz`);

  return (
    <ModalDialog open={open} onClose={onClose} title="Share Your Achievement">
      <div className="space-y-3 sm:space-y-4">
        <div className="rounded-xl sm:rounded-2xl bg-indigo-600 p-4 sm:p-5 text-white text-center shadow-lg">
          <p className="font-display text-sm sm:text-lg font-extrabold text-indigo-100 mb-1">
            {headline}
          </p>
          <p className="text-base sm:text-xl font-bold leading-snug">
            {summaryText}
          </p>
        </div>

        {canNativeShare && (
          <button
            type="button"
            onClick={handleNativeShare}
            className="kg-btn-cta w-full min-h-10 sm:min-h-12 px-4 sm:px-5 py-2.5 text-sm sm:text-base"
          >
            <DevicePhoneMobileIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
            <span>Share via Device Apps</span>
          </button>
        )}

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <a
            href={`https://wa.me/?text=${encodedFull}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 min-h-10 sm:min-h-11 py-2 px-2 sm:px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-xs sm:text-sm text-center shadow-xs transition whitespace-nowrap"
          >
            <ShareIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 min-h-10 sm:min-h-11 py-2 px-2 sm:px-3 rounded-xl bg-slate-900 hover:bg-black text-white font-display font-bold text-xs sm:text-sm text-center shadow-xs transition whitespace-nowrap"
          >
            <ShareIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
            <span>X / Twitter</span>
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 min-h-10 sm:min-h-11 py-2 px-2 sm:px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-bold text-xs sm:text-sm text-center shadow-xs transition whitespace-nowrap"
          >
            <ShareIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
            <span>Facebook</span>
          </a>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-1">
          <button
            type="button"
            onClick={handleCopy}
            className="kg-btn-soft flex-1 min-h-10 sm:min-h-11 px-3.5 py-2 text-sm sm:text-base"
          >
            {copied ? (
              <>
                <CheckIcon className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-600 shrink-0" aria-hidden="true" />
                <span className="text-emerald-700">Copied to Clipboard!</span>
              </>
            ) : (
              <>
                <ClipboardDocumentIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                <span>Copy Share Message</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="kg-btn-primary min-h-10 sm:min-h-11 px-5 py-2 text-sm sm:text-base"
          >
            Done
          </button>
        </div>
      </div>
    </ModalDialog>
  );
};

export default ShareResultModal;
