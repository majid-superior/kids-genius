export function getSiteOrigin() {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "https://kids-genius-majid-superior.netlify.app";
}

export function buildEventShareUrl(slug, shareCode = "") {
  const base = `${getSiteOrigin()}/events/${encodeURIComponent(slug)}`;
  if (!shareCode) return base;
  return `${base}?ref=${encodeURIComponent(shareCode)}`;
}

export function buildFacebookSharerUrl({ slug, title, shareCode = "", reward1st = "" }) {
  const url = buildEventShareUrl(slug, shareCode);
  const tag = shareCode ? ` #KidsGenius-${shareCode}` : " #KidsGenius";
  const prizePart = reward1st ? ` Top prize: ${reward1st}!` : "";
  const quote = `I'm competing in "${title}" on Kids Genius Quiz!${prizePart} Join the challenge here:${tag}`;
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(quote)}`;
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
