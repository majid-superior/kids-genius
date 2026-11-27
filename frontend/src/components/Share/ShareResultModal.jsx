import { useState } from "react";
import ModalDialog from "../Modal/ModalDialog";

const ShareResultModal = ({ open, onClose, shareData }) => {
  const [copied, setCopied] = useState(false);

  const siteUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://kids-genius-majid-superior.netlify.app";

  const headline = shareData?.headline || "Check out my Kids Genius Quiz score!";
  const summaryText =
    shareData?.text ||
    `🎉 I just played Kids Genius Quiz! Can you beat my score?`;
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
    <ModalDialog open={open} onClose={onClose} title="Share Your Achievement 🎉">
      <div className="space-y-5">
        <div className="rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 p-5 text-white text-center shadow-md">
          <p className="text-lg font-semibold opacity-95 mb-1">{headline}</p>
          <p className="text-xl font-bold">{summaryText}</p>
        </div>

        {canNativeShare && (
          <button
            type="button"
            onClick={handleNativeShare}
            className="w-full py-3.5 px-5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-bold text-lg shadow transition cursor-pointer"
          >
            📲 Share via Device Apps
          </button>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <a
            href={`https://wa.me/?text=${encodedFull}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold text-center transition"
          >
            WhatsApp
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold text-center transition"
          >
            X / Twitter
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-center transition"
          >
            Facebook
          </a>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 py-3 px-4 rounded-xl border-2 border-gray-300 hover:bg-gray-100 text-gray-900 font-semibold transition cursor-pointer"
          >
            {copied ? "Copied to Clipboard! ✅" : "📋 Copy Share Message"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="py-3 px-6 rounded-xl bg-gray-200 hover:bg-gray-300 text-gray-900 font-semibold transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </ModalDialog>
  );
};

export default ShareResultModal;
