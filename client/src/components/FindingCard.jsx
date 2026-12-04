import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, CheckCircle2, XCircle, RotateCcw, Copy, Sparkles, ShieldAlert } from "lucide-react";

const SEVERITY_STYLES = {
  critical: "bg-red-500/15 text-red-400 border-red-500/30",
  error: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  warning: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  info: "bg-sky-500/15 text-sky-400 border-sky-500/30",
};

export default function FindingCard({ finding, onSelectLine, onUpdateStatus, onCopy }) {
  const [expanded, setExpanded] = useState(false);
  const isClosed = finding.status !== "open";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-lg border transition ${
        isClosed ? "bg-surface/40 border-border/60 opacity-65" : "bg-panel border-border hover:border-zinc-600"
      }`}
    >
      <div
        onClick={() => {
          setExpanded((v) => !v);
          if (finding.line) onSelectLine(finding.line);
        }}
        className="p-3.5 cursor-pointer flex items-start justify-between gap-3"
      >
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2 py-0.5 text-[11px] font-medium uppercase rounded border ${SEVERITY_STYLES[finding.severity] || SEVERITY_STYLES.info}`}>
              {finding.severity}
            </span>
            {finding.line && (
              <span className="text-xs font-mono text-zinc-400 bg-bg px-1.5 py-0.5 rounded border border-border">
                Line {finding.line}
              </span>
            )}
            <span className="text-[11px] text-zinc-500 flex items-center gap-1">
              {finding.source === "ai" ? <Sparkles className="w-3 h-3 text-accent" /> : <ShieldAlert className="w-3 h-3" />}
              {finding.source === "ai" ? "AI" : "Static"}
            </span>
            {finding.status !== "open" && (
              <span className="text-[11px] uppercase font-medium text-accent">{finding.status}</span>
            )}
          </div>
          <h4 className={`text-sm font-medium text-zinc-100 ${isClosed ? "line-through text-zinc-400" : ""}`}>
            {finding.title}
          </h4>
          <p className="text-xs text-zinc-400 line-clamp-2">{finding.explanation}</p>
        </div>
        <ChevronDown className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} />
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-border"
          >
            <div className="p-3.5 space-y-3 text-xs">
              <div>
                <div className="text-zinc-400 font-medium mb-1">Why this matters</div>
                <p className="text-zinc-300 leading-relaxed">{finding.whyItMatters}</p>
              </div>
              <div>
                <div className="text-zinc-400 font-medium mb-1">Recommended fix</div>
                <p className="text-zinc-300 leading-relaxed">{finding.suggestion}</p>
              </div>
              {finding.codePatch && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-zinc-400 font-medium">Suggested patch</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onCopy(finding.codePatch);
                      }}
                      className="flex items-center gap-1 text-accent hover:underline"
                    >
                      <Copy className="w-3 h-3" /> Copy patch
                    </button>
                  </div>
                  <pre className="p-2.5 rounded bg-bg border border-border font-mono text-[11px] text-zinc-200 overflow-x-auto">
                    {finding.codePatch}
                  </pre>
                </div>
              )}
              {finding.debuggingQuestion && (
                <div className="p-2.5 rounded bg-accent/5 border border-accent/20 text-zinc-300">
                  <span className="text-accent font-medium">Detective Question: </span>
                  {finding.debuggingQuestion}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                {finding.status !== "resolved" ? (
                  <button
                    onClick={() => onUpdateStatus(finding.id, "resolved")}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                  </button>
                ) : null}
                {finding.status !== "dismissed" ? (
                  <button
                    onClick={() => onUpdateStatus(finding.id, "dismissed")}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-zinc-800 text-zinc-300 border border-border hover:bg-zinc-700"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Dismiss
                  </button>
                ) : null}
                {finding.status !== "open" && (
                  <button
                    onClick={() => onUpdateStatus(finding.id, "open")}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-zinc-800 text-zinc-300 border border-border hover:bg-zinc-700"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reopen
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}