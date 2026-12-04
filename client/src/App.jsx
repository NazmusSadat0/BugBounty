import React, { useState, useEffect, useCallback } from "react";
import { Menu, Sparkles, ShieldCheck } from "lucide-react";
import Sidebar from "./components/Sidebar";
import CodeWorkspace from "./components/CodeWorkspace";
import Dashboard from "./pages/Dashboard";
import History from "./pages/History";
import Settings from "./pages/Settings";
import { CODE_SAMPLES } from "./data/samples";
import {
  loadHistory,
  saveHistory,
  loadPrefs,
  savePrefs,
  fetchServerHealth,
  requestCodeReview,
} from "./services/api";

export default function App() {
  const [activePage, setActivePage] = useState("review");
  const [mobileOpen, setMobileOpen] = useState(false);

  const [code, setCode] = useState(CODE_SAMPLES[0].code);
  const [language, setLanguage] = useState("javascript");
  const [currentReview, setCurrentReview] = useState(null);
  const [isReviewing, setIsReviewing] = useState(false);

  const [history, setHistory] = useState(loadHistory);
  const [prefs, setPrefs] = useState(loadPrefs);
  const [sessionApiKey, setSessionApiKey] = useState("");
  const [serverKeyConfigured, setServerKeyConfigured] = useState(false);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message) => {
    setToast(message);
    setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => {
    savePrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    fetchServerHealth()
      .then((data) => setServerKeyConfigured(Boolean(data.serverKeyConfigured)))
      .catch(() => {});
  }, []);

  const handleRunReview = useCallback(async () => {
    if (!code.trim() || isReviewing) return;
    setIsReviewing(true);
    try {
      const result = await requestCodeReview({
        code,
        language,
        enableAI: prefs.enableAI,
        consent: prefs.consent,
        model: prefs.model,
        sessionApiKey,
      });

      const savedEntry = { ...result, code };
      setCurrentReview(savedEntry);

      setHistory((prev) => {
        const updated = [savedEntry, ...prev].slice(0, 50);
        saveHistory(updated);
        return updated;
      });
      notify(`Review complete: ${result.findings.length} finding(s)`);
    } catch (err) {
      notify(`Error: ${err.message}`);
    } finally {
      setIsReviewing(false);
    }
  }, [code, language, prefs, sessionApiKey, isReviewing, notify]);

  const handleUpdateFindingStatus = (findingId, newStatus) => {
    if (!currentReview) return;
    const updatedFindings = currentReview.findings.map((f) =>
      f.id === findingId ? { ...f, status: newStatus } : f
    );
    const updatedReview = { ...currentReview, findings: updatedFindings };
    setCurrentReview(updatedReview);

    setHistory((prev) => {
      const updated = prev.map((r) => (r.id === updatedReview.id ? updatedReview : r));
      saveHistory(updated);
      return updated;
    });
    notify(`Finding marked as ${newStatus}`);
  };

  const handleOpenReview = (rev) => {
    setCode(rev.code || "");
    setLanguage(rev.language || "javascript");
    setCurrentReview(rev);
    setActivePage("review");
  };

  const handleDeleteReview = (id) => {
    setHistory((prev) => {
      const updated = prev.filter((r) => r.id !== id);
      saveHistory(updated);
      return updated;
    });
    if (currentReview?.id === id) setCurrentReview(null);
    notify("Review deleted");
  };

  const handleNewReview = () => {
    setCode("");
    setCurrentReview(null);
    setActivePage("review");
  };

  const pageTitles = {
    dashboard: "Dashboard",
    review: "Code Review",
    history: "Review History",
    settings: "Settings",
  };

  const hasKey = Boolean(sessionApiKey) || serverKeyConfigured;
  const aiReady = prefs.enableAI && prefs.consent && hasKey;

  return (
    <div className="min-h-screen bg-bg text-zinc-100 flex">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        onNewReview={handleNewReview}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 px-4 border-b border-border bg-surface/80 backdrop-blur flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden text-zinc-400 hover:text-white"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-zinc-500 hidden sm:block">Workspace /</div>
            <h1 className="text-sm font-semibold text-white">{pageTitles[activePage]}</h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-panel border border-border text-[11px] font-mono uppercase text-zinc-300">
              {language}
            </span>
            <button
              onClick={() => setActivePage("settings")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] border ${
                aiReady
                  ? "bg-accent/10 border-accent/30 text-accent"
                  : "bg-panel border-border text-zinc-400"
              }`}
            >
              {aiReady ? <Sparkles className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
              {aiReady ? "Static + AI Active" : "Static Only"}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 overflow-y-auto">
          {activePage === "review" && (
            <CodeWorkspace
              code={code}
              setCode={setCode}
              language={language}
              setLanguage={setLanguage}
              currentReview={currentReview}
              isReviewing={isReviewing}
              onRunReview={handleRunReview}
              onUpdateFindingStatus={handleUpdateFindingStatus}
              onNotify={notify}
              prefs={prefs}
              onUpdatePrefs={setPrefs}
              hasKey={hasKey}
              onOpenSettings={() => setActivePage("settings")}
            />
          )}
          {activePage === "dashboard" && (
            <Dashboard
              history={history}
              onOpenReview={handleOpenReview}
              onStartNew={handleNewReview}
            />
          )}
          {activePage === "history" && (
            <History
              history={history}
              onOpenReview={handleOpenReview}
              onDeleteReview={handleDeleteReview}
            />
          )}
          {activePage === "settings" && (
            <Settings
              prefs={prefs}
              setPrefs={setPrefs}
              sessionApiKey={sessionApiKey}
              setSessionApiKey={setSessionApiKey}
              serverKeyConfigured={serverKeyConfigured}
              onClearHistory={() => {
                setHistory([]);
                saveHistory([]);
              }}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-lg bg-panel border border-accent/40 text-xs text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}