import React from "react";
import { Bug, Plus, LayoutDashboard, Code2, History, Settings, X } from "lucide-react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "review", label: "Code Review", icon: Code2 },
  { id: "history", label: "Review History", icon: History },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ activePage, onNavigate, onNewReview, mobileOpen, onCloseMobile }) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 w-60 bg-surface border-r border-border flex flex-col transition-transform lg:static lg:translate-x-0 ${
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <div className="h-14 px-4 flex items-center justify-between border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-accent/15 border border-accent/40 flex items-center justify-center text-accent">
            <Bug className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-white">BugBounty</div>
            <div className="text-[10px] text-zinc-400">Code Review Detective</div>
          </div>
        </div>
        <button onClick={onCloseMobile} className="lg:hidden text-zinc-400 hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3">
        <button
          onClick={() => {
            onNewReview();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-md bg-accent text-zinc-950 font-medium text-sm hover:bg-lime-300 transition"
        >
          <Plus className="w-4 h-4" />
          New Review
        </button>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activePage === id;
          return (
            <button
              key={id}
              onClick={() => {
                onNavigate(id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition ${
                active
                  ? "bg-panel text-white border border-border"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-panel/50"
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? "text-accent" : ""}`} />
              {label}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border text-xs text-zinc-500 flex items-center justify-between">
        <span>BugBounty MVP</span>
        <span className="font-mono text-[11px] text-zinc-400">v1.0.0</span>
      </div>
    </aside>
  );
}