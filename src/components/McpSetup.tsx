import { useState } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import Panel from "./Panel";

const MCP_URL = "https://laws.sayed.app/mcp";
const CLAUDE_CODE = `claude mcp add --transport http laws-of-bangladesh ${MCP_URL}`;
const CONFIG = JSON.stringify({ mcpServers: { "laws-of-bangladesh": { type: "http", url: MCP_URL } } }, null, 2);

/** How to let an AI assistant search the laws through the website's public MCP server. */
export default function McpSetup() {
  const { t } = useLanguage();
  return (
    <Panel title={t("mcpTitle")} description={t("mcpDesc")}>
      <div className="space-y-6">
        <Snippet label={t("mcpAddress")} help={t("mcpAddressHelp")} text={MCP_URL} />
        <Snippet label="Claude Code" help={t("mcpClaudeCodeHelp")} text={CLAUDE_CODE} />
        <Snippet label="Cursor, VS Code" help={t("mcpConfigHelp")} text={CONFIG} />
      </div>
      <p className="mt-5 text-sm text-[var(--text-tertiary)]">{t("mcpNote")}</p>
    </Panel>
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
      <h3 className="font-medium text-[var(--text-primary)]">{label}</h3>
      <p className="mt-0.5 text-sm text-[var(--text-secondary)]">{help}</p>
      <div className="mt-2 flex items-start gap-2">
        <pre className="min-h-11 min-w-0 flex-1 select-all whitespace-pre-wrap break-words rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2.5 font-mono text-sm text-[var(--text-primary)]">
          {text}
        </pre>
        <button data-test="copy" onClick={copy} aria-label={`${t("copy")}: ${label}`} className="btn min-w-20 shrink-0 px-3">
          <span aria-live="polite">{t(result ?? "copy")}</span>
        </button>
      </div>
    </div>
  );
}
