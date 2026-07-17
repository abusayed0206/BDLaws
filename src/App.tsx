import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import FirstLaunch from "./components/FirstLaunch";
import MainApp from "./components/MainApp";
import { LanguageProvider } from "./i18n/LanguageContext";

function App() {
  const [dbReady, setDbReady] = useState<boolean | null>(null);

  useEffect(() => {
    invoke<boolean>("check_db_ready")
      .then(setDbReady)
      .catch(() => setDbReady(false));
      
    const savedFont = localStorage.getItem("fontPreference") || "Kalpurush";
    document.documentElement.style.setProperty("--font-main", `"${savedFont}"`);
    
    const savedTheme = localStorage.getItem("themePreference") || "light";
    if (savedTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  // Loading state while checking DB
  if (dbReady === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-page)]">
        <div className="flex items-center gap-3 text-[var(--text-secondary)]">
          <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--brand-green)]" />
          Loading…
        </div>
      </div>
    );
  }

  // DB not ready → show first launch
  if (!dbReady) {
    return (
      <LanguageProvider>
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
          <FirstLaunch onComplete={() => setDbReady(true)} />
        </div>
      </LanguageProvider>
    );
  }

  // DB ready → show main app
  return (
    <LanguageProvider>
      <MainApp />
    </LanguageProvider>
  );
}

export default App;
