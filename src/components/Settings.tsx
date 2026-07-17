import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import type { UpdateStatus } from "../types";

export default function Settings() {
  const [updateState, setUpdateState] = useState<UpdateStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const unlistenRef = useRef<UnlistenFn | null>(null);
  const [downloadedBytes, setDownloadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState<number | null>(null);
  const [actsParsed, setActsParsed] = useState(0);
  const [totalActs, setTotalActs] = useState(0);
  const [apiKeys, setApiKeys] = useState<Record<string, string>>({});
  const [keyInputs, setKeyInputs] = useState<Record<string, string>>({});
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const providers = [
    { key: "openai", label: "OpenAI", model: "GPT-4o Mini" },
    { key: "anthropic", label: "Anthropic", model: "Claude 3 Haiku" },
    { key: "google", label: "Google", model: "Gemini 1.5 Flash" },
  ];

  useEffect(() => {
    return () => {
      if (unlistenRef.current) unlistenRef.current();
    };
  }, []);

  useEffect(() => {
    providers.forEach(async (p) => {
      const exists = await invoke<boolean>("has_api_key", { provider: p.key });
      if (exists) {
        setApiKeys((prev) => ({ ...prev, [p.key]: "••••••••" }));
      }
    });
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

  return (
    <div className="min-h-full p-6 lg:p-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="mb-2">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            Settings
          </h1>
          <p className="text-[var(--text-secondary)]">
            Manage AI provider keys and update the law database.
          </p>
        </div>

        {/* API Keys Section */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-2">
            API Keys
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mb-4">
            Your API keys are stored securely in your operating system&rsquo;s
            keychain and are never sent anywhere except the chosen AI provider.
          </p>

          <div className="space-y-4">
            {providers.map((p) => (
              <div
                key={p.key}
                className="rounded-xl border border-[var(--border)] p-4"
              >
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="font-medium text-[var(--text-primary)] text-sm">
                      {p.label}
                    </p>
                    <p className="text-xs text-[var(--text-tertiary)]">
                      {p.model}
                    </p>
                  </div>
                  {apiKeys[p.key] && (
                    <button
                      onClick={async () => {
                        await invoke("delete_api_key", { provider: p.key });
                        setApiKeys((prev) => {
                          const next = { ...prev };
                          delete next[p.key];
                          return next;
                        });
                        setKeyInputs((prev) => {
                          const next = { ...prev };
                          delete next[p.key];
                          return next;
                        });
                      }}
                      className="text-xs font-medium text-[var(--brand-red)] transition-colors hover:text-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-red)] rounded"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {apiKeys[p.key] ? (
                  <p className="text-sm text-[var(--text-secondary)]">
                    Key saved &bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;
                  </p>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type={showKeys[p.key] ? "text" : "password"}
                      value={keyInputs[p.key] || ""}
                      onChange={(e) =>
                        setKeyInputs((prev) => ({
                          ...prev,
                          [p.key]: e.target.value,
                        }))
                      }
                      placeholder="Paste API key..."
                      className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] px-3 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
                    />
                    <button
                      onClick={() =>
                        setShowKeys((prev) => ({
                          ...prev,
                          [p.key]: !prev[p.key],
                        }))
                      }
                      className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--brand-green-light)] hover:text-[var(--brand-green)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
                    >
                      {showKeys[p.key] ? "Hide" : "Show"}
                    </button>
                    <button
                      onClick={async () => {
                        const key = keyInputs[p.key];
                        if (!key?.trim()) return;
                        await invoke("save_api_key", {
                          provider: p.key,
                          apiKey: key.trim(),
                        });
                        setApiKeys((prev) => ({
                          ...prev,
                          [p.key]: "••••••••",
                        }));
                        setKeyInputs((prev) => {
                          const next = { ...prev };
                          delete next[p.key];
                          return next;
                        });
                      }}
                      disabled={!keyInputs[p.key]?.trim()}
                      className="rounded-lg bg-[var(--brand-green)] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--brand-green-dark)] disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
                    >
                      Save
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Update section */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-4">
            Database Update
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mb-4">
            Check for the latest version of the Bangladesh law database. Your
            existing data will be preserved until the update is verified.
          </p>

          {updateState && (
            <div
              className={`mb-4 rounded-lg border p-3 text-sm ${
                updateState.status === "error"
                  ? "border-[var(--brand-red)]/20 bg-[var(--brand-red-light)] text-[var(--brand-red)]"
                  : updateState.status === "updated"
                    ? "border-green-200 bg-green-50 text-green-700"
                    : updateState.status === "up_to_date"
                      ? "border-[var(--brand-green)]/20 bg-[var(--brand-green-light)] text-[var(--brand-green)]"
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
                    {formatBytes(downloadedBytes)}
                    {totalBytes != null && ` / ${formatBytes(totalBytes)} MB`}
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
                    Parsing {actsParsed} of {totalActs || "?"} acts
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
            {loading ? "Updating..." : "Check for Updates"}
          </button>
        </div>

        {/* Database info */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-2">
            Database Status
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            The app checks for database updates automatically every 2 weeks.
            You&rsquo;ll see a notification when a newer version is available.
            You can also manually check above.
          </p>
        </div>

        {/* About section */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-2">
            About
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            BDLaws v0.1.0 — Offline-first Bangladeshi law reference app. Laws
            sourced from{" "}
            <a
              href="https://laws.sayed.app"
              className="font-medium text-[var(--brand-green)] hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              laws.sayed.app
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
