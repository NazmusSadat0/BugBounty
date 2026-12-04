import React, { useRef, useEffect, useState, useMemo } from "react";
import Editor, { DiffEditor } from "@monaco-editor/react";
import {
  Play,
  Copy,
  Trash2,
  Loader2,
  SearchCode,
  AlertTriangle,
  CheckCircle,
  Sparkles,
  RotateCw,
  GitCompare,
} from "lucide-react";
import { LANGUAGES, CODE_SAMPLES } from "../data/samples";
import FindingCard from "./FindingCard";

export default function CodeWorkspace({
  code,
  setCode,
  language,
  setLanguage,
  currentReview,
  isReviewing,
  onRunReview,
  onUpdateFindingStatus,
  onNotify,
  prefs,
  onUpdatePrefs,
  hasKey,
  onOpenSettings,
}) {
  const editorRef = useRef(null);
  const decorationsRef = useRef([]);

  const [isDiffMode, setIsDiffMode] = useState(false);
  const [originalCode, setOriginalCode] = useState("");
  const [onlyChangedLines, setOnlyChangedLines] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        onRunReview();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onRunReview]);

  const changedLines = useMemo(() => {
    if (!isDiffMode) return new Set();
    const origLines = originalCode.split("\n");
    const modLines = code.split("\n");
    const changed = new Set();
    modLines.forEach((line, idx) => {
      if (origLines[idx] !== line) changed.add(idx + 1);
    });
    return changed;
  }, [isDiffMode, originalCode, code]);

  const highlightLine = (lineNumber) => {
    const editor = editorRef.current;
    if (!editor || !lineNumber) return;
    editor.revealLineInCenter(lineNumber);
    editor.setPosition({ lineNumber, column: 1 });
    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, [
      {
        range: {
          startLineNumber: lineNumber,
          startColumn: 1,
          endLineNumber: lineNumber,
          endColumn: 1,
        },
        options: { isWholeLine: true, className: "highlighted-editor-line" },
      },
    ]);
  };

  const handleToggleDiff = () => {
    if (!isDiffMode) {
      if (!originalCode) setOriginalCode(code);
      setIsDiffMode(true);
      onNotify("Diff Mode enabled — edit Modified code on the right");
    } else {
      setIsDiffMode(false);
      setOnlyChangedLines(false);
    }
  };

  const handleSampleChange = (e) => {
    const sample = CODE_SAMPLES.find((s) => s.id === e.target.value);
    if (!sample) return;
    setLanguage(sample.language);
    setCode(sample.code);
    if (isDiffMode) setOriginalCode(sample.code);
    onNotify(`Loaded sample: ${sample.name}`);
  };

  const handleToggleAI = () => {
    if (!hasKey && !prefs.enableAI) {
      onNotify("Add an OpenRouter API key in Settings first");
      onOpenSettings();
      return;
    }
    onUpdatePrefs({ ...prefs, enableAI: !prefs.enableAI });
  };

  const copyText = (text, msg = "Copied to clipboard") => {
    navigator.clipboard.writeText(text);
    onNotify(msg);
  };

  const allFindings = currentReview?.findings || [];
  const findings =
    isDiffMode && onlyChangedLines
      ? allFindings.filter((f) => f.line && changedLines.has(f.line))
      : allFindings;

  const counts = {
    critical: findings.filter((f) => f.severity === "critical").length,
    error: findings.filter((f) => f.severity === "error").length,
    warning: findings.filter((f) => f.severity === "warning").length,
    info: findings.filter((f) => f.severity === "info").length,
    resolved: findings.filter((f) => f.status === "resolved").length,
    open: findings.filter((f) => f.status === "open").length,
  };

  const lineCount = code ? code.split("\n").length : 0;
  const needsConsent = prefs.enableAI && !prefs.consent;
  const monacoLang = LANGUAGES.find((l) => l.id === language)?.monaco || "javascript";

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 h-[calc(100vh-5.5rem)]">
      {/* LEFT PANEL: CODE EDITOR / DIFF EDITOR */}
      <div className="xl:col-span-7 flex flex-col bg-surface border border-border rounded-lg overflow-hidden min-h-[420px]">
        <div className="p-2.5 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-panel/60">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-bg border border-border text-xs text-zinc-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-accent"
            >
              {LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>

            <select
              defaultValue=""
              onChange={handleSampleChange}
              className="bg-bg border border-border text-xs text-zinc-300 rounded px-2.5 py-1.5 focus:outline-none focus:border-accent"
            >
              <option value="" disabled>
                Load Sample...
              </option>
              {CODE_SAMPLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <button
              onClick={handleToggleDiff}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-medium transition ${
                isDiffMode
                  ? "bg-sky-500/15 border-sky-500/40 text-sky-300"
                  : "bg-bg border-border text-zinc-400 hover:text-zinc-200"
              }`}
              title="Compare two versions side-by-side"
            >
              <GitCompare className="w-3.5 h-3.5" />
              {isDiffMode ? "Diff: ON" : "Diff Mode"}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleToggleAI}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-medium transition ${
                prefs.enableAI
                  ? "bg-accent/15 border-accent/40 text-accent"
                  : "bg-bg border-border text-zinc-400 hover:text-zinc-200"
              }`}
              title="Toggle OpenRouter AI Review"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {prefs.enableAI ? "AI: ON" : "AI: OFF"}
            </button>

            <button
              onClick={() => copyText(code, "Code copied")}
              disabled={!code}
              className="p-1.5 rounded border border-border text-zinc-400 hover:text-white hover:bg-bg disabled:opacity-40"
              title="Copy code"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setCode("");
                if (isDiffMode) setOriginalCode("");
              }}
              disabled={!code && !originalCode}
              className="p-1.5 rounded border border-border text-zinc-400 hover:text-red-400 hover:bg-bg disabled:opacity-40"
              title="Clear editor"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onRunReview}
              disabled={isReviewing || !code.trim()}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-accent text-zinc-950 font-semibold text-xs hover:bg-lime-300 disabled:opacity-50 transition"
            >
              {isReviewing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              {isReviewing ? "Analyzing..." : isDiffMode ? "Review Modified" : "Review Code"}
            </button>
          </div>
        </div>

        {/* Diff Mode Sub-bar */}
        {isDiffMode && (
          <div className="px-3 py-1.5 bg-sky-500/10 border-b border-sky-500/20 flex flex-wrap items-center justify-between gap-2 text-[11px] text-sky-200">
            <span>
              Left: <strong>Original</strong> · Right: <strong>Modified</strong> ({changedLines.size} changed line{changedLines.size === 1 ? "" : "s"})
            </span>
            <button
              onClick={() => {
                setOriginalCode(code);
                onNotify("Original snapshot updated to current code");
              }}
              className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-100 font-medium"
            >
              Sync Base
            </button>
          </div>
        )}

        {/* Inline 1-Click Consent Bar when AI is enabled */}
        {needsConsent && (
          <div className="px-3 py-2 bg-amber-500/10 border-b border-amber-500/25 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
            <span>
              AI Review sends your code to OpenRouter for analysis. Confirm consent to enable.
            </span>
            <button
              onClick={() => {
                onUpdatePrefs({ ...prefs, consent: true });
                onNotify("AI Review consent granted");
              }}
              className="px-2.5 py-1 rounded bg-amber-400 text-zinc-950 font-semibold hover:bg-amber-300"
            >
              I Consent
            </button>
          </div>
        )}

        <div className="flex-1 min-h-0">
          {isDiffMode ? (
            <DiffEditor
              height="100%"
              language={monacoLang}
              theme="vs-dark"
              original={originalCode}
              modified={code}
              onMount={(editor) => {
                const origEd = editor.getOriginalEditor();
                const modEd = editor.getModifiedEditor();
                editorRef.current = modEd;

                origEd.onDidChangeModelContent(() => {
                  setOriginalCode(origEd.getValue());
                });
                modEd.onDidChangeModelContent(() => {
                  setCode(modEd.getValue());
                });
              }}
              options={{
                originalEditable: true,
                renderSideBySide: true,
                fontSize: 13,
                fontFamily: "JetBrains Mono, monospace",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                padding: { top: 12 },
                automaticLayout: true,
              }}
            />
          ) : (
            <Editor
              height="100%"
              language={monacoLang}
              theme="vs-dark"
              value={code}
              onChange={(val) => setCode(val || "")}
              onMount={(editor) => {
                editorRef.current = editor;
              }}
              options={{
                fontSize: 13,
                fontFamily: "JetBrains Mono, monospace",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                padding: { top: 12 },
                automaticLayout: true,
              }}
            />
          )}
        </div>

        <div className="px-3 py-1.5 border-t border-border bg-bg/60 text-[11px] text-zinc-500 flex items-center justify-between font-mono">
          <span>
            {lineCount} lines · {code.length} chars
          </span>
          <span>Shortcut: Ctrl + Enter</span>
        </div>
      </div>

      {/* RIGHT PANEL: REVIEW FINDINGS */}
      <div className="xl:col-span-5 flex flex-col bg-surface border border-border rounded-lg overflow-hidden min-h-[420px]">
        <div className="p-3 border-b border-border bg-panel/60 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">Review Findings</h3>
            <p className="text-[11px] text-zinc-400">
              {currentReview
                ? `${currentReview.engine} · ${counts.open} open, ${counts.resolved} resolved`
                : "Click a finding to jump to its line"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isDiffMode && currentReview && (
              <button
                onClick={() => setOnlyChangedLines((v) => !v)}
                className={`text-[11px] px-2 py-0.5 rounded border transition ${
                  onlyChangedLines
                    ? "bg-sky-500/20 border-sky-500/40 text-sky-300"
                    : "bg-bg border-border text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Changed only
              </button>
            )}
            {currentReview && (
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-bg border border-border text-zinc-300">
                {findings.length} total
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {isReviewing ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-lg bg-panel border border-border" />
              ))}
            </div>
          ) : !currentReview ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6">
              <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/25 flex items-center justify-center text-accent mb-3">
                <SearchCode className="w-6 h-6" />
              </div>
              <h4 className="text-base font-semibold text-white">Ready to hunt some bugs?</h4>
              <p className="text-xs text-zinc-400 mt-1 max-w-xs">
                Paste your code or load a sample snippet, then run your first review.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2 rounded bg-red-500/10 border border-red-500/20">
                  <div className="text-sm font-bold text-red-400">{counts.critical}</div>
                  <div className="text-[10px] text-zinc-400">Critical</div>
                </div>
                <div className="p-2 rounded bg-orange-500/10 border border-orange-500/20">
                  <div className="text-sm font-bold text-orange-400">{counts.error}</div>
                  <div className="text-[10px] text-zinc-400">Error</div>
                </div>
                <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20">
                  <div className="text-sm font-bold text-amber-400">{counts.warning}</div>
                  <div className="text-[10px] text-zinc-400">Warning</div>
                </div>
                <div className="p-2 rounded bg-sky-500/10 border border-sky-500/20">
                  <div className="text-sm font-bold text-sky-400">{counts.info}</div>
                  <div className="text-[10px] text-zinc-400">Info</div>
                </div>
              </div>

              {currentReview.aiError && (
                <div className="p-2.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{currentReview.aiError}</span>
                  </div>
                  <button
                    onClick={onRunReview}
                    disabled={isReviewing}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-medium shrink-0"
                  >
                    <RotateCw className="w-3 h-3" /> Retry
                  </button>
                </div>
              )}

              <div className="p-2.5 rounded bg-bg border border-border text-xs text-zinc-300">
                {currentReview.summary}
              </div>

              {findings.length === 0 ? (
                <div className="p-6 text-center rounded-lg border border-border bg-panel/40">
                  <CheckCircle className="w-8 h-8 text-accent mx-auto mb-2" />
                  <p className="text-sm font-medium text-white">
                    {onlyChangedLines ? "No issues on changed lines" : "No issues detected"}
                  </p>
                  <p className="text-xs text-zinc-400 mt-1">
                    {onlyChangedLines
                      ? "Toggle off 'Changed only' to view all findings."
                      : prefs.enableAI
                      ? "Static and AI checks found no obvious issues."
                      : "Turn on AI: ON above for deeper semantic bug detection."}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {findings.map((finding) => (
                    <FindingCard
                      key={finding.id}
                      finding={finding}
                      onSelectLine={highlightLine}
                      onUpdateStatus={onUpdateFindingStatus}
                      onCopy={(txt) => copyText(txt, "Patch copied")}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}