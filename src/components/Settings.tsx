import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useLanguage } from "../i18n/LanguageContext";
import { applyFont, applyReadingSize, savedFont, savedReadingSize, type ReadingSize } from "../preferences";
import DownloadProgress, { type Progress } from "./DownloadProgress";
import McpSetup from "./McpSetup";
import Panel from "./Panel";

// Android apps cannot write to the shared Downloads folder directly.
const canExport = !/Android/i.test(navigator.userAgent);

const FONTS = ["Kalpurush", "Bornomala", "Bornopata", "Ekush", "Bangla", "BCC Purno"];
const SIZES: ReadingSize[] = ["small", "normal", "large"];

export default function Settings() {
  const { t } = useLanguage();
  const [font, setFont] = useState(savedFont);
  const [size, setSize] = useState(savedReadingSize);

  return (
    <div className="page">
      <h1 className="mb-5 text-2xl font-semibold text-[var(--text-primary)]">{t("settings")}</h1>

      <Panel title={t("appearance")}>
        <label htmlFor="font-select" className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
          {t("appFont")}
        </label>
        <select
          id="font-select"
          value={font}
          onChange={(e) => {
            setFont(e.target.value);
            localStorage.setItem("fontPreference", e.target.value);
            applyFont(e.target.value);
          }}
          className="field max-w-xs"
        >
          {FONTS.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>

        <fieldset className="mt-5">
          <legend className="mb-1.5 text-sm font-medium text-[var(--text-primary)]">{t("readingSize")}</legend>
          <div className="flex max-w-xs">
            {SIZES.map((option) => (
              <button
                key={option}
                data-test={`size-${option}`}
                aria-pressed={size === option}
                onClick={() => {
                  setSize(option);
                  localStorage.setItem("readingSize", option);
                  applyReadingSize(option);
                }}
                className={`btn flex-1 rounded-none px-2 first:rounded-l-lg last:rounded-r-lg not-first:-ml-px ${size === option ? "btn-primary z-1" : ""}`}
              >
                {t(option)}
              </button>
            ))}
          </div>
        </fieldset>
        <p className="mt-4 leading-[1.75] text-[var(--text-secondary)]" style={{ fontSize: "var(--reading-size)" }}>
          {t("readingSample")}
        </p>
      </Panel>

      <DatabasePanel />
      <McpSetup />
    </div>
  );
}

function DatabasePanel() {
  const { t } = useLanguage();
  const [progress, setProgress] = useState<Progress | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  async function update() {
    setBusy(true);
    setMessage({ text: t("checkingForUpdates") });
    const unlisten = await listen<Progress>("download-progress", (event) => {
      setMessage(null);
      setProgress(event.payload);
    });
    try {
      const status = await invoke<"up_to_date" | "updated">("perform_update");
      setMessage({ text: t(status === "updated" ? "databaseUpdateSuccess" : "databaseUpToDate") });
    } catch (err) {
      setMessage({ text: `${t("databaseUpdateFailed")} ${err instanceof Error ? err.message : String(err)}`, error: true });
    } finally {
      unlisten();
      setProgress(null);
      setBusy(false);
    }
  }

  async function exportDatabase() {
    try {
      setMessage({ text: await invoke<string>("export_database") });
    } catch (err) {
      setMessage({ text: t("exportFailed") + err, error: true });
    }
  }

  return (
    <Panel title={t("databaseUpdate")} description={t("databaseUpdateDesc")}>
      {progress && <DownloadProgress progress={progress} />}
      {!progress && message && (
        <p role="status" data-test="update-message" className={message.error ? "notice-error" : "font-medium text-[var(--brand-green)]"}>
          {message.text}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button data-test="update" onClick={update} disabled={busy} className="btn btn-primary">
          {t("checkForUpdates")}
        </button>
        {canExport && (
          <button onClick={exportDatabase} disabled={busy} className="btn">
            {t("exportSQLite")}
          </button>
        )}
      </div>
    </Panel>
  );
}
