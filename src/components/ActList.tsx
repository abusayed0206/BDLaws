import { useEffect, useState } from "react";
import type { Act, PaginatedActs } from "../types";
import { useLanguage } from "../i18n/LanguageContext";

interface ActListProps {
  fetcher: (page: number, perPage: number) => Promise<PaginatedActs>;
  onActClick: (act: Act) => void;
  /** Print the year in the margin, once for each group of laws. */
  showYears?: boolean;
}

const PER_PAGE = 50;

export function isRepealed(status: string | null | undefined) {
  return !!status?.toLowerCase().includes("repeal");
}

export default function ActList({ fetcher, onActClick, showYears = true }: ActListProps) {
  const { t, n } = useLanguage();
  const [page, setPage] = useState(1);
  const [retryTick, setRetryTick] = useState(0);
  const [data, setData] = useState<PaginatedActs | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    fetcher(page, PER_PAGE)
      .then((result) => !cancelled && setData(result))
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : String(err)));
    return () => {
      cancelled = true;
    };
  }, [fetcher, page, retryTick]);

  if (error) {
    return (
      <div className="notice-error">
        <p className="font-medium">{t("somethingWentWrong")}</p>
        <p className="mt-1">{error}</p>
        <button onClick={() => setRetryTick((tick) => tick + 1)} className="btn mt-3">
          {t("retry")}
        </button>
      </div>
    );
  }
  if (!data) return <p className="py-10 text-[var(--text-tertiary)]">{t("loading")}</p>;
  if (data.acts.length === 0) return <p className="py-10 text-[var(--text-secondary)]">{t("noLawsFound")}</p>;

  const totalPages = Math.max(1, Math.ceil(data.total / PER_PAGE));
  function goTo(next: number) {
    setPage(next);
    window.scrollTo(0, 0);
  }

  return (
    <>
      <ol>
        {data.acts.map((act, index) => {
          const newYear = showYears && act.year !== data.acts[index - 1]?.year;
          return (
            <li key={act.id} className={index === 0 ? "" : `border-t ${newYear ? "border-[var(--text-tertiary)]" : "border-[var(--border)]"}`}>
              <button
                data-test="law"
                onClick={() => onActClick(act)}
                className="flex w-full gap-4 py-3.5 text-left hover:bg-[var(--brand-green-light)]"
              >
                {showYears && (
                  <span className="w-12 shrink-0 font-semibold tabular-nums text-[var(--text-primary)]">
                    {newYear && act.year != null ? n(act.year) : ""}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block font-medium leading-snug text-[var(--text-primary)]">{act.title}</span>
                  <span className="mt-1 flex flex-wrap gap-x-4 text-sm text-[var(--text-tertiary)]">
                    {act.date_of_publication && <span>{n(act.date_of_publication)}</span>}
                    {isRepealed(act.status) && <span className="font-medium text-[var(--brand-red)]">{t("repealed")}</span>}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
          <button onClick={() => goTo(page - 1)} disabled={page <= 1} className="btn">
            {t("previous")}
          </button>
          <span className="text-sm text-[var(--text-secondary)]">{t("pageOf", { page: n(page), total: n(totalPages) })}</span>
          <button onClick={() => goTo(page + 1)} disabled={page >= totalPages} className="btn">
            {t("next")}
          </button>
        </div>
      )}
    </>
  );
}
