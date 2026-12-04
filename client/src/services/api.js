const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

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