const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

async function request(endpoint, { signal } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, { signal });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error(
      "Could not connect to the quiz server. Please make sure the backend is running."
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    throw new Error(
      payload?.message || `Request failed with status ${response.status}.`
    );
  }

  return payload.data;
}

export async function fetchCategories({ signal } = {}) {
  return request("/categories", { signal });
}

export async function fetchQuestions({ category = "all", limit = 10, signal } = {}) {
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
