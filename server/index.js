import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { runStaticAnalysis } from "./staticAnalyzer.js";
import { runAIReview, mergeFindings, testOpenRouterConnection } from "./openrouter.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "250kb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    serverKeyConfigured: Boolean(process.env.OPENROUTER_API_KEY),
    defaultModel: process.env.OPENROUTER_DEFAULT_MODEL || "meta-llama/llama-3.3-70b-instruct:free",
  });
});

app.post("/api/test-connection", async (req, res) => {
  const apiKey = req.headers["x-openrouter-key"] || process.env.OPENROUTER_API_KEY;
  const { model } = req.body || {};

  if (!apiKey) {
    return res.status(400).json({ ok: false, message: "No OpenRouter API key provided." });
  }
  if (!model) {
    return res.status(400).json({ ok: false, message: "Please specify a valid OpenRouter Model ID." });
  }

  try {
    const result = await testOpenRouterConnection({ apiKey, model });
    res.json(result);
  } catch (err) {
    res.status(502).json({ ok: false, message: err.message });
  }
});

app.post("/api/review", async (req, res) => {
  const { code, language = "javascript", enableAI = false, consent = false, model } = req.body || {};

  if (!code || typeof code !== "string" || !code.trim()) {
    return res.status(400).json({ error: "Code snippet cannot be empty." });
  }

  // Step 1: Deterministic Static Analysis (always runs)
  const staticResult = runStaticAnalysis(code, language);
  let findings = staticResult.findings;
  let aiStatus = "disabled";
  let aiError = null;
  let summary =
    findings.length > 0
      ? `Static analysis found ${findings.length} potential issue(s) using ${staticResult.engine}.`
      : `No deterministic issues detected by ${staticResult.engine}.`;

  // Step 2: Optional AI Review (requires explicit user consent + key)
  if (enableAI) {
    if (!consent) {
      aiStatus = "consent_required";
      aiError = "AI review skipped: explicit consent is required before sending code to OpenRouter.";
    } else {
      const apiKey = req.headers["x-openrouter-key"] || process.env.OPENROUTER_API_KEY;
      if (!apiKey) {
        aiStatus = "no_key";
        aiError = "No OpenRouter API key configured. Showing deterministic findings only.";
      } else {
        try {
          const aiResult = await runAIReview({ code, language, apiKey, model });
          findings = mergeFindings(staticResult.findings, aiResult.findings);
          summary = aiResult.summary || summary;
          aiStatus = "success";
        } catch (err) {
          aiStatus = "error";
          aiError = err.message;
        }
      }
    }
  }

  res.json({
    id: `rev-${Date.now()}`,
    timestamp: new Date().toISOString(),
    language,
    engine: staticResult.engine,
    aiStatus,
    aiError,
    summary,
    findings,
  });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`BugBounty server running on http://localhost:${PORT}`);
  });
}

export default app;