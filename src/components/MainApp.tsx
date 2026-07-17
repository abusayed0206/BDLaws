import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { ActDetail as ActDetailType } from "../types";
import ActDetail from "./ActDetail";
import About from "./About";
import Home from "./Home";
import Settings from "./Settings";
import Sidebar from "./Sidebar";
import Toast from "./Toast";
import { useLanguage } from "../i18n/LanguageContext";

type Page = "home" | "settings" | "about" | "act";

export default function MainApp() {
  const { t } = useLanguage();
  const [page, setPage] = useState<Page>("home");
  const [actId, setActId] = useState<number | null>(null);
  const [volumeTitle, setVolumeTitle] = useState<string | undefined>(undefined);
  const [act, setAct] = useState<ActDetailType | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [navAction, setNavAction] = useState<{ type: string; timestamp: number; payload?: any } | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">(
    () => (localStorage.getItem("themePreference") as "light" | "dark") || "light"
  );
  const [toast, setToast] = useState<{
    title: string;
    message: string;
    action: string;
  } | null>(null);

  useEffect(() => {
    // Check for updates on mount
    invoke("check_for_update", { manual: false }).catch(console.error);

    // Listen for toast events
    const unlisten = listen<{
      title: string;
      message: string;
      action: string;
    }>("update-toast", (e) => {
      let title = e.payload.title;
      let message = e.payload.message;
      
      if (title === "Database Update") {
        title = t("databaseUpdateTitle");
        const sizeMatch = message.match(/An updated database may be available \((\d+) MB\)/);
        if (sizeMatch) {
          message = t("updateAvailableSize", { size: sizeMatch[1] });
        } else {
          message = t("updateAvailable");
        }
      } else if (title === "Database Update Available") {
        title = t("databaseUpdateAvailableTitle");
        message = t("updateAvailableManual");
      }
      
      setToast({ ...e.payload, title, message });
    });
    return () => {
      unlisten.then((fn) => fn());
    };
  }, []);

  useEffect(() => {
    if (page !== "act" || actId == null) {
      setAct(null);
      return;
    }

    setLoading(true);
    setError(null);

    invoke<ActDetailType>("get_act", { actId })
      .then(setAct)
      .catch((err) =>
        setError(err instanceof Error ? err.message : String(err)),
      )
      .finally(() => setLoading(false));
  }, [page, actId]);

  function handleSelectAct(id: number, context?: { volumeTitle?: string }) {
    setActId(id);
    setVolumeTitle(context?.volumeTitle);
    setPage("act");
  }

  function handleNavigateEvent(action: "goto_year" | "goto_volume", payload: any) {
    setNavAction({ type: action, timestamp: Date.now(), payload });
    setPage("home");
    setActId(null);
    setAct(null);
  }

  function handleNavigate(target: "home" | "settings" | "about") {
    if (target === "home") {
      setNavAction({ type: "reset", timestamp: Date.now() });
    }
    setPage(target);
    setActId(null);
    setAct(null);
  }

  function toggleTheme() {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    localStorage.setItem("themePreference", newTheme);
    if (newTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }

  return (
    <>
      <Toast toast={toast} onDismiss={() => setToast(null)} />
      <div className="flex min-h-full">
        <Sidebar
          activePage={page === "settings" ? "settings" : page === "about" ? "about" : "home"}
          onNavigate={handleNavigate}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <main className="flex-1 relative min-w-0">

          <div className={page === "home" ? "block" : "hidden"}>
          <Home onSelectAct={handleSelectAct} navAction={navAction} />
        </div>
        {page === "settings" && <Settings />}
        {page === "about" && <About />}
        {page === "act" && (
          <div className="min-h-full p-6 lg:p-10">
            {loading && <ActDetailSkeleton />}
            {!loading && error && (
              <div className="rounded-lg border border-[var(--brand-red)]/20 bg-[var(--brand-red-light)] p-6 text-[var(--brand-red)]">
                <p className="font-medium">Failed to load act</p>
                <p className="mt-1 text-sm opacity-90">{error}</p>
                <button
                  onClick={() => handleNavigate("home")}
                  className="mt-4 rounded-lg bg-[var(--brand-green)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--brand-green-dark)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:ring-offset-1"
                >
                  Go back home
                </button>
              </div>
            )}
            {!loading && !error && act && (
              <ActDetail
                act={act}
                volumeTitle={volumeTitle}
                onBack={(action = "reset") => {
                  if (action === "reset") {
                    setNavAction({ type: "reset", timestamp: Date.now() });
                  }
                  setPage("home");
                  setActId(null);
                  setAct(null);
                }}
                onNavigateAct={(id) => handleSelectAct(id)}
                onNavigateEvent={handleNavigateEvent}
              />
            )}
          </div>
        )}
      </main>
    </div>
    </>
  );
}

function ActDetailSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-4 w-32 rounded bg-[var(--border)]" />
      <div className="h-8 w-3/4 rounded-lg bg-[var(--border)]" />
      <div className="flex gap-3">
        <div className="h-5 w-16 rounded bg-[var(--border)]" />
        <div className="h-5 w-20 rounded bg-[var(--border)]" />
      </div>
      <div className="space-y-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="h-5 w-1/3 rounded bg-[var(--border)]" />
            <div className="h-3 w-full rounded bg-[var(--border)]" />
            <div className="h-3 w-5/6 rounded bg-[var(--border)]" />
          </div>
        ))}
      </div>
    </div>
  );
}
