import { useEffect, useState } from "react";
import { onBackButtonPress } from "@tauri-apps/api/app";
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
import { applyTheme, savedTheme } from "../preferences";

type Page = "home" | "settings" | "about" | "act";

/** One entry in the browser history, so Android's Back button returns to the previous screen. */
interface Screen {
  page: Page;
  actId?: number;
  volumeTitle?: string;
  sectionId?: number;
  /** Home shows a volume, a year or search results instead of its tabs. */
  inList?: boolean;
}

/** How many screens Back can still close. */
function screensOpen(): number {
  return history.state?.depth ?? 0;
}

function addToHistory(screen: Screen) {
  history.pushState({ ...screen, depth: screensOpen() + 1 }, "");
}

export default function MainApp() {
  const { t } = useLanguage();
  const [page, setPage] = useState<Page>("home");
  const [actId, setActId] = useState<number | null>(null);
  const [volumeTitle, setVolumeTitle] = useState<string | undefined>(undefined);
  const [sectionId, setSectionId] = useState<number | undefined>(undefined);
  const [act, setAct] = useState<ActDetailType | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [navAction, setNavAction] = useState<{ type: string; timestamp: number; payload?: any } | null>(null);
  const [theme, setTheme] = useState(savedTheme);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const unlisten = listen<number>("database-update", ({ payload: megabytes }) =>
      setToast(t("updateAvailableSize", { size: megabytes })),
    );
    unlisten.then(() => invoke("check_for_update")).catch(console.error);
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

  function show(screen: Screen) {
    setPage(screen.page);
    setActId(screen.actId ?? null);
    setVolumeTitle(screen.volumeTitle);
    setSectionId(screen.sectionId);
    if (screen.page === "home" && !screen.inList) {
      setNavAction({ type: "reset", timestamp: Date.now() });
    }
    window.scrollTo(0, 0);
  }

  function open(screen: Screen) {
    addToHistory(screen);
    show(screen);
  }

  useEffect(() => {
    const onBack = (event: PopStateEvent) => show(event.state ?? { page: "home" });
    window.addEventListener("popstate", onBack);
    // Android's WebView sometimes forgets screens that were opened quickly, and Back would close the app
    if (/Android/i.test(navigator.userAgent)) {
      onBackButtonPress(() => (screensOpen() > 0 ? history.back() : invoke("close_app"))).catch(console.error);
    }
    return () => window.removeEventListener("popstate", onBack);
  }, []);

  function handleSelectAct(id: number, context?: { volumeTitle?: string; sectionId?: number }) {
    open({ page: "act", actId: id, ...context });
  }

  function handleNavigateEvent(action: "goto_year" | "goto_volume", payload: any) {
    setNavAction({ type: action, timestamp: Date.now(), payload });
    open({ page: "home", inList: true });
  }

  function handleNavigate(target: "home" | "settings" | "about") {
    open({ page: target });
  }

  function toggleTheme() {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    localStorage.setItem("themePreference", newTheme);
    applyTheme(newTheme);
  }

  return (
    <>
      <Toast
        message={toast}
        onDismiss={() => setToast(null)}
        onOpenSettings={() => {
          setToast(null);
          open({ page: "settings" });
        }}
      />
      <div className="flex min-h-full">
        <Sidebar
          activePage={page === "settings" ? "settings" : page === "about" ? "about" : "home"}
          onNavigate={handleNavigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <main className="flex-1 relative min-w-0 pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] max-sm:pb-[calc(4rem+env(safe-area-inset-bottom,0px))]">

          <div className={page === "home" ? "block" : "hidden"}>
          <Home
            onSelectAct={handleSelectAct}
            onOpenList={() => addToHistory({ page: "home", inList: true })}
            navAction={navAction}
          />
        </div>
        {page === "settings" && <Settings />}
        {page === "about" && <About />}
        {page === "act" && (
          <div className="px-4 py-3 sm:px-8 sm:py-5">
            {loading && <p className="py-10 text-[var(--text-tertiary)]">{t("loading")}</p>}
            {!loading && error && <p className="notice-error">{`${t("somethingWentWrong")}: ${error}`}</p>}
            {!loading && !error && act && (
              <ActDetail
                act={act}
                volumeTitle={volumeTitle}
                sectionId={sectionId}
                onBack={(action = "reset") => open({ page: "home", inList: action === "stay" })}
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
