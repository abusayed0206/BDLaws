import { useState, useRef, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { useLanguage } from "../i18n/LanguageContext";

// ── Types ──────────────────────────────────────────────────────────

interface DownloadProgress {
  downloaded_bytes: number;
  total_bytes: number | null;
}

type DownloadState = "idle" | "downloading" | "done" | "error";

// ── Helpers ────────────────────────────────────────────────────────

function formatBytes(bytes: number, total?: number | null): string {
  const mb = (bytes / (1024 * 1024)).toFixed(1);
  if (total != null) {
    return `${mb} MB / ${(total / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${mb} MB downloaded`;
}

// ── Component ──────────────────────────────────────────────────────

interface Props {
  onComplete?: () => void;
}

export default function FirstLaunch({ onComplete }: Props) {
  const { t, n } = useLanguage();
  const [state, setState] = useState<DownloadState>("idle");
  const [downloaded, setDownloaded] = useState(0);
  const [total, setTotal] = useState<number | null>(null);
  const [error, setError] = useState("");
  const unlistenRef = useRef<UnlistenFn | null>(null);

  // Cleanup listener on unmount
  useEffect(() => {
    return () => {
      if (unlistenRef.current) {
        unlistenRef.current();
        unlistenRef.current = null;
      }
    };
  }, []);

  // ── Download logic ─────────────────────────────────────────────

  async function startDownload() {
    setState("downloading");
    setDownloaded(0);
    setTotal(null);
    setError("");

    // Cleanup any previous listener before setting up a new one
    if (unlistenRef.current) {
      unlistenRef.current();
      unlistenRef.current = null;
    }

    try {
      const unlisten = await listen<DownloadProgress>(
        "download-progress",
        (event) => {
          setDownloaded(event.payload.downloaded_bytes);
          setTotal(event.payload.total_bytes);
        },
      );
      unlistenRef.current = unlisten;

      await invoke("download_laws");

      // Cleanup listener
      if (unlistenRef.current) {
        unlistenRef.current();
        unlistenRef.current = null;
      }

      setState("done");
    } catch (err) {
      if (unlistenRef.current) {
        unlistenRef.current();
        unlistenRef.current = null;
      }
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
      setState("error");
    }
  }

  // ── Derived values ─────────────────────────────────────────────

  const percentage =
    total != null && total > 0
      ? Math.min((downloaded / total) * 100, 100)
      : 0;

  const subheading: Record<DownloadState, string> = {
    idle: t("downloadingDesc"),
    downloading: t("downloadingState"),
    error: t("somethingWentWrong"),
    done: t("databaseReady"),
  };

  // ── Render ─────────────────────────────────────────────────────

  return (
    <>
      {/* Indeterminate progress-bar animation */}
      <style>{`
        @keyframes indeterminate-slide {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(400%); }
        }
        .indeterminate-bar {
          animation: indeterminate-slide 1.5s ease-in-out infinite;
          width: 35%;
        }
      `}</style>

      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6 sm:p-8">
          {/* ── Logo icon ──────────────────────────────────────── */}
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-700 rounded-lg flex items-center justify-center shadow-lg">
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                />
              </svg>
            </div>
          </div>

          {/* ── Heading ────────────────────────────────────────── */}
          <h1 className="text-2xl font-bold text-center text-gray-900 mb-2">
            {t("lawsOfBD")}
          </h1>

          <p className="text-gray-500 text-center mb-8">
            {subheading[state]}
          </p>

          {state === "idle" && (
            <button
              onClick={startDownload}
              className="w-full py-3 px-6 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium rounded-lg shadow-md hover:from-blue-700 hover:to-blue-800 hover:shadow-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 cursor-pointer"
            >
              {t("startDownload")}
            </button>
          )}
          {state === "idle" && (
            <p className="mt-3 text-center text-sm text-gray-500">{t("downloadSize")}</p>
          )}

          {/* ── Downloading state ──────────────────────────────── */}
          {state === "downloading" && (
            <div className="space-y-4">
              {/* Progress bar track */}
              <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                {total != null ? (
                  /* Determinate – percentage fill */
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${percentage}%` }}
                  />
                ) : (
                  /* Indeterminate – animated sliding bar */
                  <div className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full indeterminate-bar" />
                )}
              </div>

              {/* Download status text */}
              <p className="text-sm text-gray-600 text-center">
                {n(formatBytes(downloaded, total))}
              </p>
            </div>
          )}

          {/* ── Error state ────────────────────────────────────── */}
          {state === "error" && (
            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  {/* Error icon */}
                  <svg
                    className="w-5 h-5 text-red-500 mt-0.5 shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-red-800">
                      {t("downloadFailed")}
                    </p>
                    <p className="text-sm text-red-600 mt-1 break-words">
                      {error}
                    </p>
                  </div>
                </div>
              </div>
              <button
                onClick={startDownload}
                className="w-full py-3 px-6 bg-gradient-to-r from-red-500 to-red-600 text-white font-medium rounded-lg shadow-md hover:from-red-600 hover:to-red-700 hover:shadow-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 cursor-pointer"
              >
                {t("retry")}
              </button>
            </div>
          )}

          {/* ── Done state ─────────────────────────────────────── */}
          {state === "done" && (
            <div className="text-center space-y-4">
              {/* Green checkmark */}
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <svg
                    className="w-8 h-8 text-green-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
              </div>
              <p className="text-gray-700 font-medium">
                {t("databaseReady")}
              </p>
              <button
                onClick={() => onComplete?.()}
                className="w-full py-3 px-6 bg-gradient-to-r from-green-500 to-green-600 text-white font-medium rounded-lg shadow-md hover:from-green-600 hover:to-green-700 hover:shadow-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 cursor-pointer"
              >
                {t("continueBtn")}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
