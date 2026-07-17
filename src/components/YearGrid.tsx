import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useLanguage } from "../i18n/LanguageContext";

interface YearGridProps {
  onYearClick: (year: number) => void;
}

export default function YearGrid({ onYearClick }: YearGridProps) {
  const { t, n } = useLanguage();
  const [years, setYears] = useState<number[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    invoke<number[]>("list_years")
      .then((res) => {
        if (!cancelled) setYears(res.sort((a, b) => b - a));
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
  }, []);

  if (loading) {
    return <YearGridSkeleton />;
  }

  if (error) {
    return (
      <div className="rounded-lg border border-[var(--brand-red)]/20 bg-[var(--brand-red-light)] p-6 text-[var(--brand-red)]">
        <p className="font-medium">{t("failedToLoadYears")}</p>
        <p className="mt-1 text-sm opacity-90">{error}</p>
      </div>
    );
  }

  if (!years || years.length === 0) {
    return (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-10 text-center">
        <p className="text-[var(--text-secondary)]">{t("noYearsFound")}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
      {years.map((year) => (
        <button
          key={year}
          onClick={() => onYearClick(year)}
          className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] py-4 text-center text-sm font-semibold text-[var(--text-primary)] shadow-sm transition-all duration-150 hover:border-[var(--brand-green)]/40 hover:bg-[var(--brand-green-light)] hover:text-[var(--text-on-green-light)] hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
        >
          {n(year)}
        </button>
      ))}
    </div>
  );
}

function YearGridSkeleton() {
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className="h-14 animate-pulse rounded-lg border border-[var(--border)] bg-[var(--bg-surface)]"
        />
      ))}
    </div>
  );
}
