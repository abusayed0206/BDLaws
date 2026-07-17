import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import type { AiMessage, Source } from "../types";

interface LawAiChatProps {
  actTitle: string;
  actText: string;
  isOpen: boolean;
  onClose: () => void;
}

interface AiToken {
  token: string;
}

interface AiDone {
  answer: string;
  sources: Source[];
}

interface AiError {
  message: string;
}

const PROVIDERS = [
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
  { value: "google", label: "Google" },
];

export default function LawAiChat({
  actTitle,
  actText,
  isOpen,
  onClose,
}: LawAiChatProps) {
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [input, setInput] = useState("");
  const [provider, setProvider] = useState("openai");
  const [loading, setLoading] = useState(false);
  const [hasKey, setHasKey] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const unlistenRef = useRef<UnlistenFn[]>([]);

  useEffect(() => {
    invoke<boolean>("has_api_key", { provider })
      .then(setHasKey)
      .catch(() => setHasKey(false));
  }, [provider]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    return () => {
      unlistenRef.current.forEach((fn) => fn());
    };
  }, []);

  async function handleSend() {
    if (!input.trim() || loading) return;

    if (!hasKey) {
      const providerLabel =
        PROVIDERS.find((p) => p.value === provider)?.label || provider;
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `No API key configured for ${providerLabel}. Please add your API key in Settings.`,
        },
      ]);
      return;
    }

    const question = input.trim();
    setInput("");

    const userMsg: AiMessage = { role: "user", content: question };
    setMessages((prev) => [...prev, userMsg]);

    const assistantMsg: AiMessage = {
      role: "assistant",
      content: "",
      isStreaming: true,
      sources: [],
    };
    setMessages((prev) => [...prev, assistantMsg]);

    setLoading(true);

    unlistenRef.current.forEach((fn) => fn());
    unlistenRef.current = [];

    const fullPrompt = buildPrompt(actText, question);

    try {
      const unlistenToken = await listen<AiToken>("ai-token", (event) => {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.isStreaming) {
            updated[updated.length - 1] = {
              ...last,
              content: last.content + event.payload.token,
            };
          }
          return updated;
        });
      });

      const unlistenDone = await listen<AiDone>("ai-done", (event) => {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.isStreaming) {
            updated[updated.length - 1] = {
              role: "assistant",
              content: event.payload.answer,
              sources: event.payload.sources,
              isStreaming: false,
            };
          }
          return updated;
        });
        setLoading(false);
      });

      const unlistenError = await listen<AiError>("ai-error", (event) => {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.isStreaming) {
            updated[updated.length - 1] = {
              role: "assistant",
              content: `Error: ${event.payload.message}`,
              isStreaming: false,
            };
          }
          return updated;
        });
        setLoading(false);
      });

      unlistenRef.current = [unlistenToken, unlistenDone, unlistenError];

      await invoke("ask_ai", { provider, model: "", question: fullPrompt });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setMessages((prev) => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last && last.isStreaming) {
          updated[updated.length - 1] = {
            role: "assistant",
            content: `Error: ${msg}`,
            isStreaming: false,
          };
        }
        return updated;
      });
      setLoading(false);
    }
  }

  return (
    <>
      {/* Overlay */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-[var(--text-primary)]/20 backdrop-blur-sm transition-opacity duration-200 ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!isOpen}
      />

      {/* Drawer */}
      <aside
        className={`fixed bottom-0 right-0 top-0 z-50 flex w-full flex-col border-l border-[var(--border)] bg-[var(--bg-surface)] shadow-2xl transition-transform duration-200 ease-out sm:w-[420px] ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        aria-hidden={!isOpen}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-[var(--text-primary)]">
              Ask AI About This Law
            </h3>
            <p className="truncate text-xs text-[var(--text-secondary)]">
              {actTitle}
            </p>
          </div>
          <button
            onClick={onClose}
            className="ml-3 rounded-lg p-2 text-[var(--text-secondary)] transition-colors hover:bg-[var(--brand-green-light)] hover:text-[var(--brand-green)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
            aria-label="Close AI chat"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Disclaimer */}
        <div className="mx-5 mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          This is not legal advice. Verify answers against the primary text. AI
          responses are grounded in the current law.
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {messages.length === 0 && (
            <div className="py-12 text-center text-[var(--text-tertiary)]">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brand-green-light)]">
                <svg
                  className="h-6 w-6 text-[var(--brand-green)]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                  />
                </svg>
              </div>
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                Ask a question about this act
              </p>
              <p className="mt-1 text-xs">
                The full text of the law is included as context.
              </p>
            </div>
          )}

          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-[var(--brand-green)] text-white"
                    : "border border-[var(--border)] bg-[var(--bg-page)] text-[var(--text-primary)] shadow-sm"
                }`}
              >
                <div className="whitespace-pre-wrap break-words">
                  {msg.content}
                  {msg.isStreaming && (
                    <span className="ml-1 inline-block h-4 w-1.5 animate-pulse bg-[var(--brand-green)]" />
                  )}
                </div>

                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-3 border-t border-[var(--border)] pt-3">
                    <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                      Sources:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {msg.sources.map((src, si) => (
                        <div
                          key={si}
                          className="max-w-full rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                        >
                          <p className="truncate font-medium text-[var(--text-primary)]">
                            {src.act_title}
                          </p>
                          {src.section_heading && (
                            <p className="truncate text-[var(--text-secondary)]">
                              {src.section_heading}
                            </p>
                          )}
                          <p className="mt-1 line-clamp-2 text-[var(--text-tertiary)]">
                            &ldquo;{src.snippet}&rdquo;
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading &&
            messages.length > 0 &&
            messages[messages.length - 1].isStreaming &&
            messages[messages.length - 1].content === "" && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-page)] px-4 py-3 shadow-sm">
                  <div className="flex gap-1.5">
                    <div
                      className="h-2 w-2 animate-bounce rounded-full bg-[var(--text-tertiary)]"
                      style={{ animationDelay: "0ms" }}
                    />
                    <div
                      className="h-2 w-2 animate-bounce rounded-full bg-[var(--text-tertiary)]"
                      style={{ animationDelay: "150ms" }}
                    />
                    <div
                      className="h-2 w-2 animate-bounce rounded-full bg-[var(--text-tertiary)]"
                      style={{ animationDelay: "300ms" }}
                    />
                  </div>
                </div>
              </div>
            )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="border-t border-[var(--border)] p-4">
          {!hasKey && (
            <p className="mb-2 text-xs text-amber-600">
              No API key configured for{" "}
              {PROVIDERS.find((p) => p.value === provider)?.label}. Add one in
              Settings → API Keys.
            </p>
          )}
          <div className="flex gap-2">
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-secondary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
            >
              {PROVIDERS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && !e.shiftKey && handleSend()
              }
              placeholder="Ask a question..."
              disabled={loading}
              className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] disabled:opacity-50"
            />
            <button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              className="rounded-lg bg-[var(--brand-green)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--brand-green-dark)] disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
            >
              {loading ? "..." : "Send"}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

function buildPrompt(actText: string, question: string): string {
  return [
    "You are a legal research assistant with access to the following Bangladesh law.",
    "Answer the user's question based only on the law provided below. Cite specific section numbers or headings when possible.",
    "",
    "--- LAW START ---",
    actText,
    "--- LAW END ---",
    "",
    `User question: ${question}`,
  ].join("\n");
}
