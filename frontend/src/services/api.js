import { getOrCreateVisitorId } from "./guestStorage";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const TOKEN_KEY = "kids_genius_token";
const USER_KEY = "kids_genius_user";

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(token, user) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAuthSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function request(
  endpoint,
  {
    method = "GET",
    body,
    signal,
    auth = false,
    optionalAuth = false,
    priority,
  } = {}
) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (auth || optionalAuth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const fetchOptions = {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  };
  if (priority) {
    fetchOptions.priority = priority;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, fetchOptions);
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error(
      "Could not connect to the quiz server. Please check your connection and try again."
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    if (auth && response.status === 401) {
      window.dispatchEvent(new CustomEvent("kids-genius-auth-expired"));
    }
    throw new Error(
      payload?.message || `Request failed with status ${response.status}.`
    );
  }

  return payload.data;
}

// Public Quiz APIs
export async function fetchCategories({ signal } = {}) {
  return request("/categories", { signal });
}

export async function fetchQuizSettings({ signal } = {}) {
  return request("/settings", { signal });
}

export async function fetchQuestions({
  category = "all",
  limit = 10,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (category && category !== "all") {
    params.set("category", category);
  }
  if (limit) {
    params.set("limit", String(limit));
  }
  const query = params.toString();
  return request(`/questions${query ? `?${query}` : ""}`, { signal });
}

// Auth APIs
export async function loginApi({ email, password }) {
  return request("/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export async function registerApi({ name, email, password }) {
  return request("/auth/register", {
    method: "POST",
    body: { name, email, password },
  });
}

export async function fetchMeApi({ signal } = {}) {
  return request("/auth/me", { auth: true, signal });
}

// User Portal APIs
export async function fetchUserDashboard({ signal } = {}) {
  return request("/user/dashboard", { auth: true, signal });
}

// Public Leaderboard API (no auth required; optionalAuth highlights "You" if signed in)
export async function fetchPublicLeaderboard({ mode, signal } = {}) {
  const params = new URLSearchParams();
  if (mode) params.set("mode", mode);
  const query = params.toString();
  return request(`/leaderboard${query ? `?${query}` : ""}`, {
    optionalAuth: true,
    signal,
  });
}

export async function recordQuizAttempt({
  categorySlug,
  score,
  totalQuestions,
  durationSec,
}) {
  return request("/user/attempts", {
    method: "POST",
    auth: true,
    body: {
      visitorId: getOrCreateVisitorId(),
      categorySlug,
      score,
      totalQuestions,
      durationSec,
    },
  });
}

export async function syncGuestProgressApi({
  visitorId = getOrCreateVisitorId(),
  localAttempts = [],
} = {}) {
  return request("/user/sync-guest", {
    method: "POST",
    auth: true,
    priority: "low",
    body: { visitorId, localAttempts },
  });
}

// Public Visitor & Guest Progress Analytics APIs
export async function trackVisitApi({
  visitorId = getOrCreateVisitorId(),
  path = "/",
} = {}) {
  return request("/analytics/visit", {
    method: "POST",
    optionalAuth: true,
    priority: "low",
    body: { visitorId, path },
  });
}

export async function recordGuestQuizAttemptApi({
  visitorId = getOrCreateVisitorId(),
  categorySlug,
  score,
  totalQuestions,
  durationSec,
}) {
  return request("/analytics/guest-attempt", {
    method: "POST",
    priority: "low",
    body: {
      visitorId,
      categorySlug,
      score,
      totalQuestions,
      durationSec,
    },
  });
}

export async function updateUserProfile({ name }) {
  return request("/user/profile", {
    method: "PUT",
    auth: true,
    body: { name },
  });
}

export async function changeUserPassword({ currentPassword, newPassword }) {
  return request("/user/password", {
    method: "PUT",
    auth: true,
    body: { currentPassword, newPassword },
  });
}

// Admin APIs
export async function fetchAdminAnalytics({ signal } = {}) {
  return request("/admin/analytics", { auth: true, signal });
}

export async function fetchAdminUsers({
  search = "",
  status = "all",
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (status && status !== "all") params.set("status", status);
  const query = params.toString();
  return request(`/admin/users${query ? `?${query}` : ""}`, {
    auth: true,
    signal,
  });
}

export async function updateAdminUser(email, { name }) {
  return request(`/admin/users/${encodeURIComponent(email)}`, {
    method: "PUT",
    auth: true,
    body: { name },
  });
}

export async function setAdminUserStatus(email, isActive) {
  return request(`/admin/users/${encodeURIComponent(email)}/status`, {
    method: "PATCH",
    auth: true,
    body: { isActive },
  });
}

export async function resetAdminUserPassword(email, newPassword) {
  return request(`/admin/users/${encodeURIComponent(email)}/reset-password`, {
    method: "POST",
    auth: true,
    body: { newPassword },
  });
}

export async function fetchAdminCategories({ signal } = {}) {
  return request("/admin/categories", { auth: true, signal });
}

export async function createAdminCategory({ name, slug, icon }) {
  return request("/admin/categories", {
    method: "POST",
    auth: true,
    body: { name, slug, icon },
  });
}

export async function updateAdminCategory(id, { name, slug, icon }) {
  return request(`/admin/categories/${id}`, {
    method: "PUT",
    auth: true,
    body: { name, slug, icon },
  });
}

export async function setAdminCategoryStatus(id, isActive) {
  return request(`/admin/categories/${id}/status`, {
    method: "PATCH",
    auth: true,
    body: { isActive },
  });
}

export async function fetchAdminQuestions({
  search = "",
  categoryId = "all",
  status = "all",
  page = 1,
  pageSize = 15,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (categoryId && categoryId !== "all")
    params.set("categoryId", String(categoryId));
  if (status && status !== "all") params.set("status", status);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));
  return request(`/admin/questions?${params.toString()}`, {
    auth: true,
    signal,
  });
}

export async function createAdminQuestion(payload) {
  return request("/admin/questions", {
    method: "POST",
    auth: true,
    body: payload,
  });
}

export async function updateAdminQuestion(id, payload) {
  return request(`/admin/questions/${id}`, {
    method: "PUT",
    auth: true,
    body: payload,
  });
}

export async function setAdminQuestionStatus(id, isActive) {
  return request(`/admin/questions/${id}/status`, {
    method: "PATCH",
    auth: true,
    body: { isActive },
  });
}

export async function fetchAdminSettings({ signal } = {}) {
  return request("/admin/settings", { auth: true, signal });
}

export async function updateAdminSettings({
  autoNextEnabled,
  autoNextDelaySec,
  questionTimerEnabled,
  questionTimeLimitSec,
  leaderboardRankingMode,
  leaderboardMinQuizzes,
}) {
  return request("/admin/settings", {
    method: "PUT",
    auth: true,
    body: {
      autoNextEnabled,
      autoNextDelaySec,
      questionTimerEnabled,
      questionTimeLimitSec,
      leaderboardRankingMode,
      leaderboardMinQuizzes,
    },
  });
}

// Public & User Event APIs
export async function fetchEventBanner({ signal } = {}) {
  return request("/events/banner", { signal });
}

export async function fetchPublicEvents({ signal } = {}) {
  return request("/events", { optionalAuth: true, signal });
}

export async function fetchPublicEventDetail(slug, { signal } = {}) {
  return request(`/events/${encodeURIComponent(slug)}`, {
    optionalAuth: true,
    signal,
  });
}

export async function trackEventShareVisitApi(slug, shareCode) {
  return request(`/events/${encodeURIComponent(slug)}/track-share-visit`, {
    method: "POST",
    optionalAuth: true,
    priority: "low",
    body: {
      shareCode,
      visitorId: getOrCreateVisitorId(),
      referer: typeof document !== "undefined" ? document.referrer || "" : "",
    },
  });
}

export async function joinEventApi(slug) {
  return request(`/events/${encodeURIComponent(slug)}/join`, {
    method: "POST",
    auth: true,
  });
}

export async function recordEventFbShareClickApi(slug) {
  return request(`/events/${encodeURIComponent(slug)}/fb-share-click`, {
    method: "POST",
    auth: true,
  });
}

export async function submitEventShareProofApi(slug, { fbPostUrl }) {
  return request(`/events/${encodeURIComponent(slug)}/verify-share`, {
    method: "POST",
    auth: true,
    body: { fbPostUrl },
  });
}

// Admin Event APIs
export async function fetchAdminEvents({ signal } = {}) {
  return request("/admin/events", { auth: true, signal });
}

export async function createAdminEvent(payload) {
  return request("/admin/events", {
    method: "POST",
    auth: true,
    body: payload,
  });
}

export async function updateAdminEvent(id, payload) {
  return request(`/admin/events/${id}`, {
    method: "PUT",
    auth: true,
    body: payload,
  });
}

export async function setAdminEventStatus(id, isActive) {
  return request(`/admin/events/${id}/status`, {
    method: "PATCH",
    auth: true,
    body: { isActive },
  });
}

export async function fetchAdminEventDetail(id, { signal } = {}) {
  return request(`/admin/events/${id}`, { auth: true, signal });
}

export async function reviewAdminEventParticipantShare(
  eventId,
  participantId,
  { status, note }
) {
  return request(
    `/admin/events/${eventId}/participants/${participantId}/share`,
    {
      method: "PATCH",
      auth: true,
      body: { status, note },
    }
  );
}

export async function finalizeAdminEventWinners(eventId) {
  return request(`/admin/events/${eventId}/finalize`, {
    method: "POST",
    auth: true,
  });
}

export async function setAdminEventWinnerAwarded(
  eventId,
  winnerId,
  rewardAwarded
) {
  return request(`/admin/events/${eventId}/winners/${winnerId}/award`, {
    method: "PATCH",
    auth: true,
    body: { rewardAwarded },
  });
}

export async function resetAdminDatabase(confirmation) {
  return request("/admin/database/reset", {
    method: "POST",
    auth: true,
    body: { confirmation },
  });
}
