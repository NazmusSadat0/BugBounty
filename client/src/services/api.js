const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const HISTORY_KEY = "bugbounty_reviews_v1";
const PREFS_KEY = "bugbounty_prefs_v1";

export function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveHistory(reviews) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(reviews));
}

export function loadPrefs() {
  try {
    return {
      enableAI: false,
      consent: false,
      model: "meta-llama/llama-3.3-70b-instruct:free",
      theme: "dark",
      ...JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"),
    };
  } catch {
    return { enableAI: false, consent: false, model: "meta-llama/llama-3.3-70b-instruct:free", theme: "dark" };
  }
}

export function savePrefs(prefs) {
  // Never persist API keys to localStorage
  const { apiKey, ...safePrefs } = prefs;
  localStorage.setItem(PREFS_KEY, JSON.stringify(safePrefs));
}

export async function fetchServerHealth() {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) throw new Error("Backend unreachable");
  return res.json();
}

export async function requestCodeReview({ code, language, enableAI, consent, model, sessionApiKey }) {
  const headers = { "Content-Type": "application/json" };
  if (sessionApiKey) headers["x-openrouter-key"] = sessionApiKey;

  const res = await fetch(`${API_BASE}/api/review`, {
    method: "POST",
    headers,
    body: JSON.stringify({ code, language, enableAI, consent, model }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Review request failed");
  return data;
}

export async function testConnection({ model, sessionApiKey }) {
  const headers = { "Content-Type": "application/json" };
  if (sessionApiKey) headers["x-openrouter-key"] = sessionApiKey;

  const res = await fetch(`${API_BASE}/api/test-connection`, {
    method: "POST",
    headers,
    body: JSON.stringify({ model }),
  });
  return res.json();
}