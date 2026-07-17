import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import type { UpdateStatus } from "../types";
import { useLanguage } from "../i18n/LanguageContext";

export default function Settings() {
  const { t, n } = useLanguage();
  const [updateState, setUpdateState] = useState<UpdateStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const unlistenRef = useRef<UnlistenFn | null>(null);
  const [downloadedBytes, setDownloadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState<number | null>(null);
  const [actsParsed, setActsParsed] = useState(0);
  const [totalActs, setTotalActs] = useState(0);
  const [fontPref, setFontPref] = useState(() => localStorage.getItem("fontPreference") || "Kalpurush");

  useEffect(() => {
    return () => {
      if (unlistenRef.current) unlistenRef.current();
    };
  }, []);



  async function handleUpdate() {
    setLoading(true);
    setUpdateState(null);

    if (unlistenRef.current) {
      unlistenRef.current();
      unlistenRef.current = null;
    }

    try {
      const unlistenStatus = await listen<UpdateStatus>("update-status", (event) => {
        setUpdateState(event.payload);
      });

      const unlistenDownload = await listen<{
        downloaded_bytes: number;
        total_bytes: number | null;
      }>("download-progress", (event) => {
        setDownloadedBytes(event.payload.downloaded_bytes);
        setTotalBytes(event.payload.total_bytes);
      });

      const unlistenParse = await listen<{
        acts_parsed: number;
        total_acts: number;
      }>("parse-progress", (event) => {
        setActsParsed(event.payload.acts_parsed);
        setTotalActs(event.payload.total_acts);
      });

      unlistenRef.current = () => {
        unlistenStatus();
        unlistenDownload();
        unlistenParse();
      };

      await invoke("perform_update");
    } catch (err) {
      setUpdateState({
        status: "error",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setLoading(false);
    }
  }

  function progressPercent(current: number, total: number | null): number {
    return total && total > 0 ? Math.min((current / total) * 100, 100) : 0;
  }

  function formatBytes(bytes: number): string {
    return (bytes / (1024 * 1024)).toFixed(1);
  }

  async function handleExportDb() {
    try {
      const result = await invoke<string>("export_database");
      alert(result);
    } catch (err) {
      alert(t("exportFailed") + err);
    }
  }

  return (
    <div className="min-h-full p-6 lg:p-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="mb-2">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            {t("settings")}
          </h1>
          <p className="text-[var(--text-secondary)]">
            {t("settingsDesc")}
          </p>
        </div>

        {/* Appearance Section */}
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-2">
            {t("appearance")}
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mb-4">
            {t("appearanceDesc")}
          </p>

          <div className="space-y-4">
            <div>
              <label htmlFor="font-select" className="block text-sm font-medium text-[var(--text-primary)] mb-1">
                {t("appFont")}
              </label>
              <select
                id="font-select"
                value={fontPref}
                onChange={(e) => {
                  const newFont = e.target.value;
                  setFontPref(newFont);
                  localStorage.setItem("fontPreference", newFont);
                  document.documentElement.style.setProperty("--font-main", `"${newFont}"`);
                }}
                className="w-full max-w-xs rounded-lg border border-[var(--border)] bg-[var(--bg-page)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
              >
                <option value="Kalpurush">Kalpurush (ডিফল্ট)</option>
                <option value="Bornomala">Bornomala</option>
                <option value="Bornopata">Bornopata</option>
                <option value="Ekush">Ekush</option>
                <option value="Bangla">Bangla</option>
                <option value="BCC Purno">BCC Purno Black</option>
              </select>
            </div>
          </div>
        </div>



        {/* Update section */}
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-4">
            {t("databaseUpdate")}
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mb-4">
            {t("databaseUpdateDesc")}
          </p>

          {updateState && (
            <div
              className={`mb-4 rounded-lg border p-3 text-sm ${
                updateState.status === "error"
                  ? "border-[var(--brand-red)]/20 bg-[var(--brand-red-light)] text-[var(--brand-red)]"
                  : updateState.status === "updated"
                    ? "border-green-200 bg-green-50 text-green-700"
                    : updateState.status === "up_to_date"
                      ? "border-[var(--brand-green)]/20 bg-[var(--brand-green-light)] text-[var(--text-on-green-light)]"
                      : "border-[var(--border)] bg-[var(--bg-page)] text-[var(--text-secondary)]"
              }`}
            >
              {updateState.status === "downloading" && (
                <div className="space-y-2">
                  <p>{updateState.message}</p>
                  <div className="h-2 rounded-full bg-[var(--border)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--brand-green)] transition-all duration-300"
                      style={{
                        width: `${progressPercent(downloadedBytes, totalBytes)}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-[var(--text-tertiary)]">
                    {n(formatBytes(downloadedBytes))}
                    {totalBytes != null && ` / ${n(formatBytes(totalBytes))} MB`}
                  </p>
                </div>
              )}
              {updateState.status === "parsing" && (
                <div className="space-y-2">
                  <p>{updateState.message}</p>
                  <div className="h-2 rounded-full bg-[var(--border)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--brand-green)] transition-all duration-300"
                      style={{
                        width: `${progressPercent(actsParsed, totalActs)}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-[var(--text-tertiary)]">
                    {t("parsingActs", { parsed: actsParsed, total: totalActs || "?" })}
                  </p>
                </div>
              )}
              {(updateState.status === "up_to_date" ||
                updateState.status === "updated" ||
                updateState.status === "error" ||
                updateState.status === "checking") && (
                <p>{updateState.message}</p>
              )}
            </div>
          )}

          <button
            onClick={handleUpdate}
            disabled={loading}
            className="rounded-lg bg-[var(--brand-green)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--brand-green-dark)] disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
          >
            {loading ? t("updating") : t("checkForUpdates")}
          </button>
        </div>

        {/* Database info */}
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-2">
            {t("databaseStatusTitle")}
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mb-4">
            {t("databaseStatusDesc")}
          </p>
          <button
            onClick={handleExportDb}
            className="rounded-lg border border-[var(--border)] bg-[var(--bg-page)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--brand-green-light)] hover:text-[var(--text-on-green-light)] hover:border-[var(--brand-green)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
          >
            {t("exportSQLite")}
          </button>
        </div>
      </div>
    </div>
  );
}
