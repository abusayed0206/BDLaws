import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useLanguage } from "../i18n/LanguageContext";

export default function YearGrid({ onYearClick }: { onYearClick: (year: number) => void }) {
  const { t, n } = useLanguage();
  const [years, setYears] = useState<number[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    invoke<number[]>("list_years").then(setYears, (err) => setError(String(err)));
  }, []);

  if (error) return <p className="notice-error">{`${t("failedToLoadYears")}: ${error}`}</p>;
  if (!years) return <p className="py-10 text-[var(--text-tertiary)]">{t("loading")}</p>;

  const decades = new Map<number, number[]>();
  for (const year of [...years].sort((a, b) => b - a)) {
    const decade = Math.floor(year / 10) * 10;
    decades.set(decade, [...(decades.get(decade) ?? []), year]);
  }

  return (
    <ul>
      {[...decades].map(([decade, list]) => (
        <li key={decade} className="grid grid-cols-5 border-b border-[var(--border)] py-1 sm:grid-cols-10">
          {list.map((year) => (
            <button
              key={year}
              data-test="year"
              onClick={() => onYearClick(year)}
              className="min-h-11 rounded-lg text-center font-medium tabular-nums text-[var(--text-primary)] hover:bg-[var(--brand-green-light)] hover:text-[var(--brand-green)]"
            >
              {n(year)}
            </button>
          ))}
        </li>
      ))}
    </ul>
  );
}
