import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { Volume } from "../types";
import { useLanguage } from "../i18n/LanguageContext";

interface VolumeGridProps {
  onVolumeClick: (volume: Volume) => void;
}

export default function VolumeGrid({ onVolumeClick }: VolumeGridProps) {
  const { t, translateTitle } = useLanguage();
  const [volumes, setVolumes] = useState<Volume[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    invoke<Volume[]>("list_volumes")
      .then((res) => {
        if (!cancelled) setVolumes(res);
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
    return <VolumeGridSkeleton />;
  }

  if (error) {
    return (
      <div className="rounded-lg border border-[var(--brand-red)]/20 bg-[var(--brand-red-light)] p-6 text-[var(--brand-red)]">
        <p className="font-medium">{t("failedToLoadVolumes")}</p>
        <p className="mt-1 text-sm opacity-90">{error}</p>
      </div>
    );
  }

  if (!volumes || volumes.length === 0) {
    return (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-10 text-center">
        <p className="text-[var(--text-secondary)]">{t("noVolumesFound")}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {volumes.map((volume) => (
        <button
          key={volume.id}
          onClick={() => onVolumeClick(volume)}
          className="group relative overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-5 text-left shadow-sm transition-all duration-150 hover:border-[var(--brand-green)]/40 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
        >
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--brand-green-light)] text-[var(--text-on-green-light)] transition-colors group-hover:bg-[var(--brand-green)] group-hover:text-white">
            <span className="text-sm font-bold">{toRoman(volume.number)}</span>
          </div>
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-tertiary)]">
            {t("volumeX", { number: volume.number })}
          </p>
          <p className="mt-1 font-semibold text-[var(--text-primary)] line-clamp-2">
            {translateTitle(volume.title)}
          </p>
        </button>
      ))}
    </div>
  );
}

function VolumeGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="h-36 animate-pulse rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-5"
        >
          <div className="h-10 w-10 rounded-lg bg-[var(--border)]" />
          <div className="mt-3 h-3 w-16 rounded bg-[var(--border)]" />
          <div className="mt-2 h-5 w-3/4 rounded bg-[var(--border)]" />
        </div>
      ))}
    </div>
  );
}

function toRoman(num: number): string {
  const values = [
    { value: 1000, symbol: "M" },
    { value: 900, symbol: "CM" },
    { value: 500, symbol: "D" },
    { value: 400, symbol: "CD" },
    { value: 100, symbol: "C" },
    { value: 90, symbol: "XC" },
    { value: 50, symbol: "L" },
    { value: 40, symbol: "XL" },
    { value: 10, symbol: "X" },
    { value: 9, symbol: "IX" },
    { value: 5, symbol: "V" },
    { value: 4, symbol: "IV" },
    { value: 1, symbol: "I" },
  ];

  let result = "";
  let remaining = num;
  for (const { value, symbol } of values) {
    while (remaining >= value) {
      result += symbol;
      remaining -= value;
    }
  }
  return result;
}
