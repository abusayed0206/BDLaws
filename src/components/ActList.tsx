import { useEffect, useState } from "react";
import type { Act, PaginatedActs } from "../types";
import { useLanguage } from "../i18n/LanguageContext";

interface ActListProps {
  fetcher: (page: number, perPage: number) => Promise<PaginatedActs>;
  filterKey: string;
  onActClick: (act: Act) => void;
  emptyTitle?: string;
  emptySubtitle?: string;
}

const PER_PAGE = 50;

export default function ActList({
  fetcher,
  filterKey,
  onActClick,
  emptyTitle,
  emptySubtitle,
}: ActListProps) {
  const { t, n } = useLanguage();
  const [page, setPage] = useState(1);
  const [retryTick, setRetryTick] = useState(0);
  const [data, setData] = useState<PaginatedActs | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [filterKey]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetcher(page, PER_PAGE)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetcher, page, filterKey, retryTick]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PER_PAGE)) : 1;
  const canPrev = page > 1;
  const canNext = data ? page < totalPages : false;

  function goToPage(p: number) {
    if (p < 1 || p > totalPages) return;
    setPage(p);
  }

  if (loading && !data) {
    return <ActListSkeleton />;
  }

  if (error) {
    return (
      <div className="rounded-lg border border-[var(--brand-red)]/20 bg-[var(--brand-red-light)] p-6 text-[var(--brand-red)]">
        <p className="font-medium">{t("somethingWentWrong")}</p>
        <p className="mt-1 text-sm opacity-90">{error}</p>
        <button
          onClick={() => setRetryTick((t) => t + 1)}
          className="mt-4 rounded-lg bg-[var(--brand-green)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--brand-green-dark)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:ring-offset-1"
        >
          {t("retry")}
        </button>
      </div>
    );
  }

  if (!loading && data && data.acts.length === 0) {
    return (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-10 text-center">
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
              d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <p className="font-medium text-[var(--text-primary)]">{emptyTitle || t("noLawsFound")}</p>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {emptySubtitle || t("tryDifferentSearch")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {data?.acts.map((act) => (
          <ActRow key={act.id} act={act} onClick={() => onActClick(act)} />
        ))}
        {loading && data && (
          <div className="animate-pulse space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-20 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4"
              >
                <div className="h-5 w-2/3 rounded bg-[var(--border)]" />
                <div className="mt-3 h-4 w-24 rounded bg-[var(--border)]" />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-4">
        <button
          onClick={() => {
            goToPage(page - 1);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          disabled={!canPrev}
          className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--brand-green-light)] hover:text-[var(--text-on-green-light)] disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
        >
          {t("previous")}
        </button>
        <span className="text-sm text-[var(--text-secondary)]">
          {t("pageOf", { page: n(page), total: n(totalPages) })}
        </span>
        <button
          onClick={() => {
            goToPage(page + 1);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          disabled={!canNext}
          className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--brand-green-light)] hover:text-[var(--text-on-green-light)] disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
        >
          {t("next")}
        </button>
      </div>
    </div>
  );
}

function ActRow({ act, onClick }: { act: Act; onClick: () => void }) {
  const { t, n } = useLanguage();
  const languageLabel =
    act.language === "en"
      ? t("english")
      : act.language === "bn"
        ? t("bengali")
        : act.language || null;

  return (
    <button
      onClick={onClick}
      className="flex w-full items-center justify-between gap-4 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4 text-left shadow-sm transition-all duration-150 hover:shadow-md hover:border-[var(--brand-green)]/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
    >
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-[var(--text-primary)] sm:truncate">
          {act.title}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-[var(--text-secondary)]">
          {act.year != null && <span>{n(act.year)}</span>}
          {act.date_of_publication && (
            <span className="flex items-center gap-1.5">
              <span className="text-[var(--border)]">•</span>
              {n(act.date_of_publication)}
            </span>
          )}
          {act.status && (
            <span className={`flex items-center gap-1.5 font-medium ${
              act.status.toLowerCase().includes("repeal") 
                ? "text-[var(--brand-red)]" 
                : "text-[var(--brand-green)]"
            }`}>
              <span className="text-[var(--border)] font-normal">•</span>
              {act.status}
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {languageLabel && (
          <span className="rounded-md bg-[var(--brand-green-light)] px-2.5 py-1 text-xs font-medium text-[var(--text-on-green-light)]">
            {languageLabel}
          </span>
        )}
        <svg
          className="h-5 w-5 text-[var(--text-tertiary)]"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 5l7 7-7 7"
          />
        </svg>
      </div>
    </button>
  );
}

function ActListSkeleton() {
  return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="h-20 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4"
        >
          <div className="h-5 w-2/3 rounded bg-[var(--border)]" />
          <div className="mt-3 flex items-center gap-3">
            <div className="h-4 w-16 rounded bg-[var(--border)]" />
            <div className="h-4 w-20 rounded bg-[var(--border)]" />
          </div>
        </div>
      ))}
    </div>
  );
}
