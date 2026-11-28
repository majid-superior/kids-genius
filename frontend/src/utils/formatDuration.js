const durationFormatter =
  typeof Intl !== "undefined" && typeof Intl.DurationFormat === "function"
    ? new Intl.DurationFormat("en-US", { style: "narrow" })
    : null;

export function formatDurationSec(rawSeconds) {
  if (rawSeconds === null || rawSeconds === undefined) return "—";
  const total = Math.round(Number(rawSeconds));
  if (!Number.isFinite(total) || total <= 0) return "—";

  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;

  if (durationFormatter) {
    const durationObj = {};
    if (hours > 0) durationObj.hours = hours;
    if (minutes > 0) durationObj.minutes = minutes;
    if (seconds > 0 || (hours === 0 && minutes === 0)) {
      durationObj.seconds = seconds;
    }
    return durationFormatter.format(durationObj);
  }

  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) {
    return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
  }
  return `${seconds}s`;
}
