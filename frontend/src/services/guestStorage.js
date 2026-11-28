const VISITOR_ID_KEY = "kids_genius_visitor_id";
const GUEST_ATTEMPTS_KEY = "kids_genius_guest_attempts";
const ACTIVE_QUIZ_KEY = "kids_genius_active_quiz";
const JUST_SYNCED_KEY = "kids_genius_just_synced";

const VISITOR_ID_REGEX = /^[a-zA-Z0-9_-]{12,64}$/;
const MAX_GUEST_ATTEMPTS = 50;

let memoryVisitorId = "";

function generateVisitorId() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
      ""
    );
    return `vis_${hex}`;
  }
  const fallback = `${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 12)}`;
  return `vis_${fallback}`;
}

export function getOrCreateVisitorId() {
  try {
    const existing = localStorage.getItem(VISITOR_ID_KEY) || "";
    if (VISITOR_ID_REGEX.test(existing)) {
      memoryVisitorId = existing;
      return existing;
    }
  } catch {
    // Ignore storage access errors in restricted/private contexts
  }

  if (VISITOR_ID_REGEX.test(memoryVisitorId)) {
    return memoryVisitorId;
  }

  const created = generateVisitorId();
  memoryVisitorId = created;
  try {
    localStorage.setItem(VISITOR_ID_KEY, created);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  return created;
}

export function getGuestAttempts() {
  try {
    const raw = localStorage.getItem(GUEST_ATTEMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item === "object" &&
        Number.isInteger(item.score) &&
        Number.isInteger(item.totalQuestions) &&
        item.totalQuestions > 0
    );
  } catch {
    return [];
  }
}

function saveGuestAttemptsList(items) {
  try {
    localStorage.setItem(
      GUEST_ATTEMPTS_KEY,
      JSON.stringify(items.slice(0, MAX_GUEST_ATTEMPTS))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function addGuestAttempt({
  categorySlug = "all",
  topicName = "All Topics",
  topicIcon = "🎲",
  score,
  totalQuestions,
  durationSec = null,
  serverSaved = false,
}) {
  const safeTotal = Math.max(1, Number(totalQuestions) || 10);
  const safeScore = Math.min(safeTotal, Math.max(0, Number(score) || 0));
  const percentage = Math.round((safeScore / safeTotal) * 1000) / 10;

  const entry = {
    localId: generateVisitorId(),
    categorySlug: String(categorySlug || "all"),
    topicName: String(topicName || "All Topics"),
    topicIcon: String(topicIcon || "📚"),
    score: safeScore,
    totalQuestions: safeTotal,
    percentage,
    durationSec:
      durationSec !== null &&
      durationSec !== undefined &&
      Number.isFinite(Number(durationSec))
        ? Math.round(Number(durationSec))
        : null,
    createdAt: new Date().toISOString(),
    serverSaved: Boolean(serverSaved),
  };

  const current = getGuestAttempts();
  saveGuestAttemptsList([entry, ...current]);
  return entry;
}

export function markGuestAttemptServerSaved(localId) {
  if (!localId) return;
  const current = getGuestAttempts();
  const updated = current.map((item) =>
    item.localId === localId ? { ...item, serverSaved: true } : item
  );
  saveGuestAttemptsList(updated);
}

export function clearGuestAttempts() {
  try {
    localStorage.removeItem(GUEST_ATTEMPTS_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getGuestStats(attempts = getGuestAttempts()) {
  const list = Array.isArray(attempts) ? attempts : [];
  if (list.length === 0) {
    return {
      quizzesPlayed: 0,
      unsyncedCount: 0,
      totalScore: 0,
      totalQuestions: 0,
      bestScore: 0,
      avgPercentage: 0,
    };
  }

  let totalScore = 0;
  let totalQuestions = 0;
  let bestScore = 0;
  let sumPct = 0;
  let unsyncedCount = 0;

  for (const item of list) {
    totalScore += item.score || 0;
    totalQuestions += item.totalQuestions || 0;
    if ((item.score || 0) > bestScore) bestScore = item.score || 0;
    sumPct += item.percentage || 0;
    if (!item.serverSaved) unsyncedCount += 1;
  }

  return {
    quizzesPlayed: list.length,
    unsyncedCount,
    totalScore,
    totalQuestions,
    bestScore,
    avgPercentage: Math.round((sumPct / list.length) * 10) / 10,
  };
}

export function saveActiveQuizSession(session) {
  try {
    if (
      !session ||
      !Array.isArray(session.quizQuestions) ||
      session.quizQuestions.length === 0
    ) {
      return;
    }
    sessionStorage.setItem(ACTIVE_QUIZ_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
}

export function loadActiveQuizSession() {
  try {
    const raw = sessionStorage.getItem(ACTIVE_QUIZ_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      !Array.isArray(parsed.quizQuestions) ||
      parsed.quizQuestions.length === 0 ||
      !Number.isInteger(parsed.currentQuestion) ||
      parsed.currentQuestion < 0 ||
      parsed.currentQuestion >= parsed.quizQuestions.length
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearActiveQuizSession() {
  try {
    sessionStorage.removeItem(ACTIVE_QUIZ_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function setJustSyncedCount(count) {
  try {
    const n = Number(count) || 0;
    if (n > 0) {
      sessionStorage.setItem(JUST_SYNCED_KEY, String(n));
    }
  } catch {
    // Ignore storage errors
  }
}

export function consumeJustSyncedCount() {
  try {
    const raw = sessionStorage.getItem(JUST_SYNCED_KEY);
    if (!raw) return 0;
    sessionStorage.removeItem(JUST_SYNCED_KEY);
    const n = Number(raw);
    return Number.isInteger(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}
