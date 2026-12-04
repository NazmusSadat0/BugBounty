import React, { useState } from "react";
import { KeyRound, CheckCircle2, AlertCircle, Trash2, Loader2 } from "lucide-react";
import { testConnection } from "../services/api";

export default function Settings({
  prefs,
  setPrefs,
  sessionApiKey,
  setSessionApiKey,
  serverKeyConfigured,
  onClearHistory,
  onNotify,
}) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testConnection({ model: prefs.model, sessionApiKey });
      setTestResult(res);
    } catch (err) {
      setTestResult({ ok: false, message: err.message });
    } finally {
      setTesting(false);
    }
  };

  const handleClear = () => {
    if (window.confirm("Delete all saved review history from LocalStorage?")) {
      onClearHistory();
      onNotify("Review history cleared");
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="p-5 rounded-lg bg-surface border border-border space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">OpenRouter AI Integration</h3>
            <p className="text-xs text-zinc-400">Optional semantic review alongside deterministic static analysis.</p>
          </div>
          <label className="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.enableAI}
              onChange={(e) => setPrefs({ ...prefs, enableAI: e.target.checked })}
              className="accent-lime-400 w-4 h-4"
            />
            Enable AI Review
          </label>
        </div>

        <div className="p-3 rounded bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200">
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.consent}
              onChange={(e) => setPrefs({ ...prefs, consent: e.target.checked })}
              className="accent-lime-400 mt-0.5"
            />
            <span>
              <strong>Data Consent:</strong> I understand that when AI Review is enabled, my submitted code snippet will be transmitted to OpenRouter for analysis.
            </span>
          </label>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-300">OpenRouter Model ID</label>
          <input
            type="text"
            value={prefs.model}
            onChange={(e) => setPrefs({ ...prefs, model: e.target.value })}
            placeholder="e.g. meta-llama/llama-3.3-70b-instruct:free"
            className="w-full px-3 py-2 rounded bg-bg border border-border text-xs font-mono text-white focus:outline-none focus:border-accent"
          />
          <p className="text-[11px] text-zinc-500">
            Enter any valid OpenRouter model ID. Free model availability, rate limits, and access can change over time.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-accent" />
            Session-Only OpenRouter API Key {serverKeyConfigured && <span className="text-emerald-400">(Server .env key active)</span>}
          </label>
          <input
            type="password"
            value={sessionApiKey}
            onChange={(e) => setSessionApiKey(e.target.value)}
            placeholder="sk-or-v1-... (kept in memory only, never saved to LocalStorage)"
            className="w-full px-3 py-2 rounded bg-bg border border-border text-xs font-mono text-white focus:outline-none focus:border-accent"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleTest}
            disabled={testing}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-panel border border-border text-xs text-white hover:border-accent disabled:opacity-50"
          >
            {testing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Test Connection
          </button>

          {testResult && (
            <span className={`text-xs flex items-center gap-1.5 ${testResult.ok ? "text-emerald-400" : "text-red-400"}`}>
              {testResult.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              {testResult.message}
            </span>
          )}
        </div>
      </div>

      <div className="p-5 rounded-lg bg-surface border border-border flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white">Clear Review History</h3>
          <p className="text-xs text-zinc-400">Remove all saved reviews from this browser.</p>
        </div>
        <button
          onClick={handleClear}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-red-500/15 border border-red-500/30 text-red-400 text-xs hover:bg-red-500/25"
        >
          <Trash2 className="w-3.5 h-3.5" /> Clear History
        </button>
      </div>
    </div>
  );
}