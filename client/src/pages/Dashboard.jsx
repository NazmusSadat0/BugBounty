import React from "react";
import { FileCode2, Bug, CheckCircle2, ArrowRight } from "lucide-react";

export default function Dashboard({ history, onOpenReview, onStartNew }) {
  const totalReviews = history.length;
  const allFindings = history.flatMap((r) => r.findings || []);
  const totalFindings = allFindings.length;
  const resolvedFindings = allFindings.filter((f) => f.status === "resolved").length;

  const categoryCounts = allFindings.reduce((acc, f) => {
    const cat = f.category || "General";
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});
  const topCategories = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);

  if (totalReviews === 0) {
    return (
      <div className="bg-surface border border-border rounded-lg p-10 text-center max-w-lg mx-auto mt-10">
        <Bug className="w-10 h-10 text-accent mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-white">No reviews yet</h2>
        <p className="text-sm text-zinc-400 mt-1 mb-5">
          Run your first code review to start tracking bugs, categories, and resolution progress.
        </p>
        <button
          onClick={onStartNew}
          className="px-4 py-2 rounded-md bg-accent text-zinc-950 font-semibold text-sm hover:bg-lime-300"
        >
          Start First Review
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-lg bg-surface border border-border">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Total Reviews</span>
            <FileCode2 className="w-4 h-4 text-accent" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">{totalReviews}</div>
        </div>
        <div className="p-4 rounded-lg bg-surface border border-border">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Total Findings</span>
            <Bug className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">{totalFindings}</div>
        </div>
        <div className="p-4 rounded-lg bg-surface border border-border">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Resolved Findings</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">{resolvedFindings}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg bg-surface border border-border">
          <h3 className="text-sm font-semibold text-white mb-3">Recent Reviews</h3>
          <div className="space-y-2">
            {history.slice(0, 5).map((rev) => (
              <div
                key={rev.id}
                onClick={() => onOpenReview(rev)}
                className="p-3 rounded bg-panel border border-border hover:border-zinc-600 cursor-pointer flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-medium text-white uppercase">{rev.language} · {rev.findings.length} findings</div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">{new Date(rev.timestamp).toLocaleString()}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-400" />
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-lg bg-surface border border-border">
          <h3 className="text-sm font-semibold text-white mb-3">Top Issue Categories</h3>
          <div className="space-y-3">
            {topCategories.map(([cat, count]) => (
              <div key={cat}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-300">{cat}</span>
                  <span className="font-mono text-zinc-400">{count}</span>
                </div>
                <div className="h-1.5 rounded bg-bg overflow-hidden">
                  <div
                    className="h-full bg-accent"
                    style={{ width: `${Math.min(100, (count / totalFindings) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}