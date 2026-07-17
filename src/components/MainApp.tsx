import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { ActDetail as ActDetailType } from "../types";
import ActDetail from "./ActDetail";
import Home from "./Home";
import Settings from "./Settings";
import Sidebar from "./Sidebar";
import Toast from "./Toast";

type Page = "home" | "settings" | "act";

export default function MainApp() {
  const [page, setPage] = useState<Page>("home");
  const [actId, setActId] = useState<number | null>(null);
  const [volumeTitle, setVolumeTitle] = useState<string | undefined>(undefined);
  const [act, setAct] = useState<ActDetailType | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    title: string;
    message: string;
    action: string;
  } | null>(null);

  useEffect(() => {
    // Check for updates on mount
    invoke("check_for_update").catch(console.error);

    // Listen for toast events
    const unlisten = listen<{
      title: string;
      message: string;
      action: string;
    }>("update-toast", (e) => {
      setToast(e.payload);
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

  function handleNavigate(target: "home" | "settings") {
    setPage(target);
    setActId(null);
    setAct(null);
  }

  return (
    <>
      <Toast toast={toast} onDismiss={() => setToast(null)} />
      <div className="flex min-h-full">
        <Sidebar
        activePage={page === "settings" ? "settings" : "home"}
        onNavigate={handleNavigate}
      />

      <main className="ml-[var(--sidebar-width)] flex-1">
        {page === "home" && <Home onSelectAct={handleSelectAct} />}
        {page === "settings" && <Settings />}
        {page === "act" && (
          <div className="min-h-full p-6 lg:p-10">
            {loading && <ActDetailSkeleton />}
            {!loading && error && (
              <div className="rounded-xl border border-[var(--brand-red)]/20 bg-[var(--brand-red-light)] p-6 text-[var(--brand-red)]">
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
                onBack={() => handleNavigate("home")}
                onNavigateAct={(id) => handleSelectAct(id)}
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
