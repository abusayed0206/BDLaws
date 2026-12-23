import { useState } from "react";
import { useLanguage } from "../i18n/LanguageContext";

const MCP_URL = "https://laws.sayed.app/mcp";
const CLAUDE_CODE = `claude mcp add --transport http laws-of-bangladesh ${MCP_URL}`;
const CONFIG = JSON.stringify({ mcpServers: { "laws-of-bangladesh": { type: "http", url: MCP_URL } } }, null, 2);

/** How to let an AI assistant search the laws through the website's public MCP server. */
export default function McpSetup() {
  const { t } = useLanguage();
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm">
      <h2 className="mb-2 text-lg font-semibold text-[var(--text-primary)]">{t("mcpTitle")}</h2>
      <p className="mb-4 text-sm text-[var(--text-secondary)]">{t("mcpDesc")}</p>
      <div className="space-y-5">
        <Snippet label={t("mcpAddress")} help={t("mcpAddressHelp")} text={MCP_URL} />
        <Snippet label="Claude Code" help={t("mcpClaudeCodeHelp")} text={CLAUDE_CODE} />
        <Snippet label="Cursor, VS Code, …" help={t("mcpConfigHelp")} text={CONFIG} />
      </div>
      <p className="mt-4 text-xs text-[var(--text-tertiary)]">{t("mcpNote")}</p>
    </div>
  );
}

function Snippet({ label, help, text }: { label: string; help: string; text: string }) {
  const { t } = useLanguage();
  const [result, setResult] = useState<"copied" | "copyFailed" | null>(null);

  async function copy() {
    setResult(await navigator.clipboard.writeText(text).then(() => "copied" as const, () => "copyFailed" as const));
    setTimeout(() => setResult(null), 2000);
  }

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3">
        <h3 className="text-sm font-medium text-[var(--text-primary)]">{label}</h3>
        <button
          onClick={copy}
          aria-label={`${t("copy")}: ${label}`}
          className="min-w-20 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--brand-green)] hover:bg-[var(--brand-green-light)] hover:text-[var(--text-on-green-light)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
        >
          <span aria-live="polite">{t(result ?? "copy")}</span>
        </button>
      </div>
      <p className="mb-2 text-xs text-[var(--text-secondary)]">{help}</p>
      <pre className="select-all whitespace-pre-wrap break-all rounded-lg border border-[var(--border)] bg-[var(--bg-page)] p-3 font-mono text-xs text-[var(--text-primary)]">
        {text}
      </pre>
    </div>
  );
}
