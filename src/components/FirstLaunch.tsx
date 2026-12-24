import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import flagLogo from "../assets/flag.png";
import { useLanguage } from "../i18n/LanguageContext";
import DownloadProgress, { type Progress } from "./DownloadProgress";

export default function FirstLaunch({ onComplete }: { onComplete: () => void }) {
  const { language, setLanguage, t } = useLanguage();
  const [progress, setProgress] = useState<Progress | null>(null);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startDownload() {
    setError(null);
    setProgress({ downloaded_bytes: 0, total_bytes: null });
    const unlisten = await listen<Progress>("download-progress", (event) => setProgress(event.payload));
    try {
      await invoke("download_laws");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      unlisten();
      setProgress(null);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
      <img src={flagLogo} alt="" className="h-10 self-start rounded" />
      <h1 className="mt-6 text-3xl font-semibold leading-tight text-[var(--text-primary)]">{t("lawsOfBD")}</h1>
      {/* A fixed height, so the button does not move when the text changes */}
      <p className="mt-3 min-h-20 leading-relaxed text-[var(--text-secondary)]">{t(done ? "databaseReady" : "downloadingDesc")}</p>

      <div className="mt-4 min-h-28">
        {progress ? (
          <DownloadProgress progress={progress} />
        ) : done ? (
          <button data-test="continue" onClick={onComplete} className="btn btn-primary w-full">
            {t("continueBtn")}
          </button>
        ) : (
          <>
            {error && <p className="notice-error mb-4">{`${t("downloadFailed")}: ${error}`}</p>}
            <button data-test="download" onClick={startDownload} className="btn btn-primary w-full">
              {t(error ? "retry" : "startDownload")}
            </button>
            <p className="mt-3 text-sm text-[var(--text-tertiary)]">{t("downloadSize")}</p>
          </>
        )}
      </div>

      <button onClick={() => setLanguage(language === "en" ? "bn" : "en")} className="link mt-6 min-h-11 self-start text-sm">
        {language === "en" ? "বাংলা" : "English"}
      </button>
    </main>
  );
}
