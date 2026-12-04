import React from "react";
import { Trash2, ExternalLink, Clock } from "lucide-react";

export default function History({ history, onOpenReview, onDeleteReview }) {
  if (history.length === 0) {
    return (
      <div className="bg-surface border border-border rounded-lg p-10 text-center text-zinc-400 text-sm">
        No saved reviews yet. Run a code review and it will appear here automatically.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {history.map((rev) => (
        <div
          key={rev.id}
          className="p-4 rounded-lg bg-surface border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-[11px] font-mono uppercase rounded bg-panel border border-border text-accent">
                {rev.language}
              </span>
              <span className="text-xs text-zinc-400 flex items-center gap-1">
                <Clock className="w-3 h-3" /> {new Date(rev.timestamp).toLocaleString()}
              </span>
            </div>
            <p className="text-xs text-zinc-300 mt-1.5 truncate">{rev.summary}</p>
            <p className="text-[11px] text-zinc-500 mt-1">
              {rev.findings.length} total · {rev.findings.filter((f) => f.status === "resolved").length} resolved
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onOpenReview(rev)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-panel border border-border text-xs text-zinc-200 hover:border-accent"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Reopen
            </button>
            <button
              onClick={() => onDeleteReview(rev.id)}
              className="p-1.5 rounded bg-panel border border-border text-zinc-400 hover:text-red-400"
              title="Delete review"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}