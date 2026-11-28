const VISITOR_ID_REGEX = /^[a-zA-Z0-9_-]{12,64}$/;

export function normalizeVisitorId(raw) {
  const value = String(raw || "").trim();
  return VISITOR_ID_REGEX.test(value) ? value : "";
}

export function sanitizeVisitPath(rawPath) {
  const cleaned = String(rawPath || "/")
    .trim()
    .split(/[?#]/)[0]
    .trim();
  if (!cleaned) return "/";
  const withSlash = cleaned.startsWith("/") ? cleaned : `/${cleaned}`;
  return withSlash.slice(0, 120);
}

export function getUtcDateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}
