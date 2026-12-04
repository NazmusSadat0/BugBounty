import React, { useRef, useEffect } from "react";
import Editor from "@monaco-editor/react";
import { Play, Copy, Trash2, Loader2, SearchCode, AlertTriangle, CheckCircle } from "lucide-react";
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
}) {
  const editorRef = useRef(null);
  const decorationsRef = useRef([]);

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

  const highlightLine = (lineNumber) => {
    const editor = editorRef.current;
    if (!editor || !lineNumber) return;
    editor.revealLineInCenter(lineNumber);
    editor.setPosition({ lineNumber, column: 1 });
    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, [
      {
        range: { startLineNumber: lineNumber, startColumn: 1, endLineNumber: lineNumber, endColumn: 1 },
        options: { isWholeLine: true, className: "highlighted-editor-line" },
      },
    ]);
  };

  const handleSampleChange = (e) => {
    const sample = CODE_SAMPLES.find((s) => s.id === e.target.value);
    if (!sample) return;
    setLanguage(sample.language);
    setCode(sample.code);
    onNotify(`Loaded sample: ${sample.name}`);
  };

  const copyText = (text, msg = "Copied to clipboard") => {
    navigator.clipboard.writeText(text);
    onNotify(msg);
  };

  const findings = currentReview?.findings || [];
  const counts = {
    critical: findings.filter((f) => f.severity === "critical").length,
    error: findings.filter((f) => f.severity === "error").length,
    warning: findings.filter((f) => f.severity === "warning").length,
    info: findings.filter((f) => f.severity === "info").length,
    resolved: findings.filter((f) => f.status === "resolved").length,
    dismissed: findings.filter((f) => f.status === "dismissed").length,
    open: findings.filter((f) => f.status === "open").length,
  };

  const lineCount = code ? code.split("\n").length : 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 h-[calc(100vh-5.5rem)]">
      {/* LEFT PANEL: CODE EDITOR */}
      <div className="xl:col-span-7 flex flex-col bg-surface border border-border rounded-lg overflow-hidden min-h-[420px]">
        <div className="p-2.5 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-panel/60">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-bg border border-border text-xs text-zinc-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-accent"
            >
              {LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>{l.label}</option>
              ))}
            </select>

            <select
              defaultValue=""
              onChange={handleSampleChange}
              className="bg-bg border border-border text-xs text-zinc-300 rounded px-2.5 py-1.5 focus:outline-none focus:border-accent"
            >
              <option value="" disabled>Load Sample...</option>
              {CODE_SAMPLES.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => copyText(code, "Code copied")}
              disabled={!code}
              className="p-1.5 rounded border border-border text-zinc-400 hover:text-white hover:bg-bg disabled:opacity-40"
              title="Copy code"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setCode("")}
              disabled={!code}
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
              {isReviewing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              {isReviewing ? "Analyzing..." : "Review Code"}
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0">
          <Editor
            height="100%"
            language={LANGUAGES.find((l) => l.id === language)?.monaco || "javascript"}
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
        </div>

        <div className="px-3 py-1.5 border-t border-border bg-bg/60 text-[11px] text-zinc-500 flex items-center justify-between font-mono">
          <span>{lineCount} lines · {code.length} chars</span>
          <span>Shortcut: Ctrl + Enter</span>
        </div>
      </div>

      {/* RIGHT PANEL: REVIEW FINDINGS */}
      <div className="xl:col-span-5 flex flex-col bg-surface border border-border rounded-lg overflow-hidden min-h-[420px]">
        <div className="p-3 border-b border-border bg-panel/60 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Review Findings</h3>
            <p className="text-[11px] text-zinc-400">
              {currentReview ? `${currentReview.engine} · ${counts.open} open, ${counts.resolved} resolved` : "Click a finding to jump to its line"}
            </p>
          </div>
          {currentReview && (
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-bg border border-border text-zinc-300">
              {findings.length} total
            </span>
          )}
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
              {/* Severity Counters */}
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
                <div className="p-2.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{currentReview.aiError}</span>
                </div>
              )}

              <div className="p-2.5 rounded bg-bg border border-border text-xs text-zinc-300">
                {currentReview.summary}
              </div>

              {findings.length === 0 ? (
                <div className="p-6 text-center rounded-lg border border-border bg-panel/40">
                  <CheckCircle className="w-8 h-8 text-accent mx-auto mb-2" />
                  <p className="text-sm font-medium text-white">No issues detected</p>
                  <p className="text-xs text-zinc-400 mt-1">Enable OpenRouter AI in Settings for deeper semantic review.</p>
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