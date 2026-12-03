const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const PUBLIC_SITE_FALLBACK = "https://kids-genius-majid-superior.netlify.app";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_INPUT_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB before compression
const MAX_UPLOAD_IMAGE_BYTES = 2.8 * 1024 * 1024; // Keep safely below 3 MB backend limit
const MAX_IMAGE_WIDTH = 1200;

export function isLocalhostUrl(url = "") {
  return /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(
    String(url || "").trim()
  );
}

export function isLocalApiEnvironment() {
  return isLocalhostUrl(API_BASE_URL);
}

export function getSiteOrigin() {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return PUBLIC_SITE_FALLBACK;
}

export function getEventShareImageUrl(slug, version = null) {
  if (!slug) return "";
  const base = `${API_BASE_URL}/events/${encodeURIComponent(slug)}/image`;
  if (!version) return base;
  return `${base}?v=${encodeURIComponent(String(version))}`;
}

export function buildEventShareUrl(slug, shareCode = "") {
  const base = `${getSiteOrigin()}/events/${encodeURIComponent(slug)}`;
  if (!shareCode) return base;
  return `${base}?ref=${encodeURIComponent(shareCode)}`;
}

export function buildFacebookEventShareTargetUrl(
  slug,
  shareCode = "",
  shareImageVersion = null
) {
  // Facebook rejects http://localhost URLs and opens an empty post box.
  // On deployed public servers, point to /api/events/:slug/share so Facebook
  // crawls og:image (the uploaded event picture) and redirects visitors to the event.
  if (isLocalApiEnvironment()) {
    const publicOrigin = isLocalhostUrl(getSiteOrigin())
      ? PUBLIC_SITE_FALLBACK
      : getSiteOrigin();
    const base = `${publicOrigin}/events/${encodeURIComponent(slug)}`;
    return shareCode ? `${base}?ref=${encodeURIComponent(shareCode)}` : base;
  }

  const params = new URLSearchParams();
  if (shareCode) params.set("ref", shareCode);
  if (shareImageVersion) params.set("v", String(shareImageVersion));
  const query = params.toString();
  return `${API_BASE_URL}/events/${encodeURIComponent(slug)}/share${
    query ? `?${query}` : ""
  }`;
}

export function buildEventShareCaption({
  title = "",
  description = "",
  shareUrl = "",
  shareCode = "",
  reward1st = "",
  reward2nd = "",
  reward3rd = "",
  categoryName = "",
}) {
  const lines = [];
  lines.push(`🏆 ${title || "Kids Genius Live Quiz Event"} — Join & Win!`);

  if (categoryName) {
    lines.push(`📚 Topic: ${categoryName}`);
  }

  const cleanDesc = String(description || "").trim();
  if (cleanDesc) {
    const shortDesc =
      cleanDesc.length > 160 ? `${cleanDesc.slice(0, 157)}...` : cleanDesc;
    lines.push("", shortDesc);
  }

  const rewardLines = [];
  if (reward1st) rewardLines.push(`🥇 1st Prize: ${reward1st}`);
  if (reward2nd) rewardLines.push(`🥈 2nd Prize: ${reward2nd}`);
  if (reward3rd) rewardLines.push(`🥉 3rd Prize: ${reward3rd}`);
  if (rewardLines.length > 0) {
    lines.push("", "🎁 Top 3 Winner Rewards:", ...rewardLines);
  }

  if (shareUrl) {
    lines.push("", `👉 Play & Compete Here: ${shareUrl}`);
  }

  const tags = ["#KidsGenius", "#KidsGeniusQuiz"];
  if (shareCode) {
    tags.push(`#KidsGenius_${shareCode}`);
  }
  lines.push("", tags.join(" "));

  return lines.join("\n");
}

export function buildFacebookSharerUrl({
  slug,
  title,
  description = "",
  shareCode = "",
  reward1st = "",
  reward2nd = "",
  reward3rd = "",
  categoryName = "",
  shareImageVersion = null,
  customQuote = "",
}) {
  const url = buildFacebookEventShareTargetUrl(
    slug,
    shareCode,
    shareImageVersion
  );
  const quote =
    customQuote ||
    buildEventShareCaption({
      title,
      description,
      shareUrl: url,
      shareCode,
      reward1st,
      reward2nd,
      reward3rd,
      categoryName,
    });
  const hashtag = shareCode ? `#KidsGenius_${shareCode}` : "#KidsGenius";
  const params = new URLSearchParams();
  params.set("u", url);
  params.set("hashtag", hashtag);
  params.set("quote", quote);
  return `https://www.facebook.com/sharer/sharer.php?${params.toString()}`;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read the selected image file."));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Selected file could not be decoded as an image."));
    img.src = src;
  });
}

function estimateDataUrlBytes(dataUrl) {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) return 0;
  const base64Len = dataUrl.length - commaIdx - 1;
  return Math.floor((base64Len * 3) / 4);
}

export async function prepareEventImageFile(file) {
  if (!file) {
    throw new Error("Please select an image file.");
  }
  const mime = String(file.type || "").toLowerCase();
  if (!ALLOWED_IMAGE_TYPES.has(mime)) {
    throw new Error("Please upload a JPG, PNG, WebP, or GIF image.");
  }
  if (file.size > MAX_INPUT_IMAGE_BYTES) {
    throw new Error("Image file is too large. Please choose an image under 10 MB.");
  }

  const originalDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(originalDataUrl);
  const origWidth = img.naturalWidth || img.width || 0;
  const origHeight = img.naturalHeight || img.height || 0;

  // Keep GIFs untouched so animations stay intact
  if (mime === "image/gif") {
    if (file.size > MAX_UPLOAD_IMAGE_BYTES) {
      throw new Error("GIF images must be under 2.8 MB.");
    }
    return {
      dataUrl: originalDataUrl,
      fileName: file.name || "event-picture.gif",
      width: origWidth,
      height: origHeight,
    };
  }

  // Keep original if already crisp size and small enough
  if (origWidth <= MAX_IMAGE_WIDTH && file.size <= 1.2 * 1024 * 1024) {
    return {
      dataUrl: originalDataUrl,
      fileName: file.name || "event-picture.png",
      width: origWidth,
      height: origHeight,
    };
  }

  const scale = origWidth > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH / origWidth : 1;
  const targetWidth = Math.max(1, Math.round(origWidth * scale));
  const targetHeight = Math.max(1, Math.round(origHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    if (file.size > MAX_UPLOAD_IMAGE_BYTES) {
      throw new Error("Image must be 2.8 MB or smaller.");
    }
    return {
      dataUrl: originalDataUrl,
      fileName: file.name || "event-picture.png",
      width: origWidth,
      height: origHeight,
    };
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const outputMime = mime === "image/webp" ? "image/webp" : "image/jpeg";
  let dataUrl = canvas.toDataURL(outputMime, 0.86);
  if (estimateDataUrlBytes(dataUrl) > MAX_UPLOAD_IMAGE_BYTES) {
    dataUrl = canvas.toDataURL("image/jpeg", 0.72);
  }
  if (estimateDataUrlBytes(dataUrl) > MAX_UPLOAD_IMAGE_BYTES) {
    throw new Error("Image is still too large after compression. Please pick a smaller picture.");
  }

  const baseName = (file.name || "event-picture").replace(/\.[^.]+$/, "");
  const ext = outputMime === "image/webp" ? "webp" : "jpg";
  return {
    dataUrl,
    fileName: `${baseName}.${ext}`,
    width: targetWidth,
    height: targetHeight,
  };
}

export function formatEventDateTime(dateInput) {
  if (!dateInput) return "—";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatEventDateShort(dateInput) {
  if (!dateInput) return "—";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function toDateTimeLocalValue(dateInput) {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function getCountdownParts(targetDateInput, nowMs = Date.now()) {
  const targetMs = new Date(targetDateInput).getTime();
  if (!Number.isFinite(targetMs)) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0, label: "Ended" };
  }
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0, label: "0m" };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  let label = "";
  if (days > 0) label = `${days}d ${hours}h ${minutes}m`;
  else if (hours > 0) label = `${hours}h ${minutes}m ${seconds}s`;
  else label = `${minutes}m ${seconds}s`;

  return { expired: false, days, hours, minutes, seconds, label };
}

export function getPhaseBadgeMeta(phase) {
  if (phase === "ACTIVE") {
    return {
      label: "Live Now",
      className: "bg-emerald-100 text-emerald-900 border-emerald-300",
      dotClass: "bg-emerald-500 animate-pulse",
    };
  }
  if (phase === "UPCOMING") {
    return {
      label: "Upcoming",
      className: "bg-amber-100 text-amber-950 border-amber-300",
      dotClass: "bg-amber-500",
    };
  }
  return {
    label: "Ended",
    className: "bg-slate-200 text-slate-800 border-slate-300",
    dotClass: "bg-slate-500",
  };
}

export function getShareStatusMeta(status) {
  switch (status) {
    case "VERIFIED":
      return {
        label: "Verified",
        className: "bg-emerald-100 text-emerald-900 border-emerald-300",
      };
    case "PENDING_REVIEW":
      return {
        label: "Pending Review",
        className: "bg-amber-100 text-amber-950 border-amber-300",
      };
    case "REJECTED":
      return {
        label: "Rejected",
        className: "bg-rose-100 text-rose-900 border-rose-300",
      };
    default:
      return {
        label: "Not Shared Yet",
        className: "bg-slate-100 text-slate-700 border-slate-300",
      };
  }
}

export function getRankingModeLabel(mode) {
  if (mode === "accuracy") return "Best Accuracy";
  if (mode === "rating") return "Smart Genius Rating";
  return "Most Points";
}

export function slugifyText(value = "") {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}
