const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = process.env.OPENROUTER_DEFAULT_MODEL || "openrouter/free";
const FALLBACK_MODELS = [
  "openrouter/free",
  "baidu/ernie-5.5-flash-preview:free",
  "nvidia/nemotron-3.5-super-vl:free",
];

function extractJSONArray(rawText) {
  if (!rawText || typeof rawText !== "string") return [];

  const cleaned = rawText
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) return parsed;
    if (Array.isArray(parsed?.findings)) return parsed.findings;
  } catch {
    // Fall back to substring extraction
  }

  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start !== -1 && end !== -1 && end > start) {
    try {
      const sliced = JSON.parse(cleaned.slice(start, end + 1));
      if (Array.isArray(sliced)) return sliced;
    } catch {
      // Ignore malformed JSON
    }
  }

  return [];
}

function normalizeSeverity(sev) {
  const s = String(sev || "warning").toLowerCase();
  if (["critical", "error", "warning", "info"].includes(s)) return s;
  if (s === "high") return "error";
  if (s === "medium") return "warning";
  if (s === "low") return "info";
  return "warning";
}

function normalizeAIFindings(rawList) {
  if (!Array.isArray(rawList)) return [];

  return rawList
    .filter((item) => item && typeof item === "object")
    .slice(0, 8)
    .map((item, idx) => ({
      id: `ai-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      source: "ai",
      status: "open",
      confidence: item.confidence === "high" || item.confidence === "low" ? item.confidence : "medium",
      severity: normalizeSeverity(item.severity),
      line: Number.isInteger(item.line) && item.line > 0 ? item.line : null,
      title: String(item.title || "Potential code issue").slice(0, 120),
      explanation: String(item.explanation || "AI flagged a pattern worth reviewing.").slice(0, 400),
      whyItMatters: String(
        item.whyItMatters || item.why_it_matters || "Can lead to unexpected behavior or harder debugging."
      ).slice(0, 300),
      suggestion: String(item.suggestion || item.fix || "Inspect this section and test edge cases.").slice(
        0,
        300
      ),
      debuggingQuestion: String(
        item.debuggingQuestion || item.debugging_question || "What happens here with unexpected or null input?"
      ).slice(0, 220),
      codePatch:
        typeof (item.codePatch || item.code_patch) === "string"
          ? String(item.codePatch || item.code_patch).slice(0, 500)
          : null,
      category: String(item.category || "AI Review").slice(0, 40),
    }));
}

export async function testOpenRouterConnection({ apiKey, model }) {
  const key = apiKey || process.env.OPENROUTER_API_KEY;
  if (!key) {
    return {
      ok: false,
      status: 400,
      error: "No OpenRouter API key provided (neither session key nor server OPENROUTER_API_KEY).",
    };
  }

  const primaryModel = model || DEFAULT_MODEL;
  const models = Array.from(new Set([primaryModel, ...FALLBACK_MODELS])).slice(0, 3);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.APP_URL || "http://localhost:5173",
        "X-Title": "BugBounty — Code Review Detective",
      },
      body: JSON.stringify({
        model: primaryModel,
        models,
        messages: [{ role: "user", content: "Reply with OK" }],
        max_tokens: 10,
      }),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        error: data?.error?.message || `OpenRouter returned HTTP ${response.status}`,
      };
    }

    return {
      ok: true,
      modelUsed: data?.model || primaryModel,
      message: "Connected to OpenRouter successfully.",
    };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      error: err.name === "AbortError" ? "Connection test timed out." : err.message,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function runAIReview({ code, language, apiKey, model }) {
  const key = apiKey || process.env.OPENROUTER_API_KEY;
  if (!key) {
    return {
      findings: [],
      error: "No OpenRouter API key available. Add one in Settings or configure OPENROUTER_API_KEY on the server.",
    };
  }

  const primaryModel = model || DEFAULT_MODEL;
  const models = Array.from(new Set([primaryModel, ...FALLBACK_MODELS])).slice(0, 3);

  const systemPrompt = `You are BugBounty, a concise, helpful code review detective for developers and students.
Analyze the provided ${language} snippet and return ONLY a valid JSON array of up to 6 findings.
Each item must have these exact keys:
- "line": integer line number (1-based) or null
- "severity": "critical" | "error" | "warning" | "info"
- "category": short string (e.g. "Logic Bug", "Edge Case", "Security", "Performance")
- "title": short clear title
- "explanation": clear explanation of what looks suspicious
- "whyItMatters": why it matters in practice
- "suggestion": actionable fix advice
- "debuggingQuestion": one short question to help the developer investigate
- "codePatch": optional short code snippet showing a fix, or null

Do not wrap in markdown code fences. Return [] if no meaningful issues are found.`;

  const userPrompt = `Language: ${language}\n\nCode:\n${code}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35000);

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.APP_URL || "http://localhost:5173",
        "X-Title": "BugBounty — Code Review Detective",
      },
      body: JSON.stringify({
        model: primaryModel,
        models,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.2,
      }),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        findings: [],
        error: `OpenRouter error (${response.status}): ${data?.error?.message || JSON.stringify(data)}`,
      };
    }

    const content = data?.choices?.[0]?.message?.content || "";
    const parsedList = extractJSONArray(content);
    const findings = normalizeAIFindings(parsedList);

    return {
      findings,
      modelUsed: data?.model || primaryModel,
      error: null,
    };
  } catch (err) {
    return {
      findings: [],
      error: err.name === "AbortError" ? "AI review timed out after 35s." : `AI review failed: ${err.message}`,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export function mergeFindings(staticFindings, aiFindings) {
  const merged = [...staticFindings];

  for (const aiItem of aiFindings) {
    const isDuplicate = merged.some((existing) => {
      const sameLine = existing.line && aiItem.line && Math.abs(existing.line - aiItem.line) <= 1;
      const similarTitle =
        existing.title.toLowerCase().includes(aiItem.title.toLowerCase().slice(0, 12)) ||
        aiItem.title.toLowerCase().includes(existing.title.toLowerCase().slice(0, 12));
      return sameLine && similarTitle;
    });

    if (!isDuplicate) {
      merged.push(aiItem);
    }
  }

  return merged;
}