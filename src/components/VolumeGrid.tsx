import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { Volume } from "../types";
import { useLanguage } from "../i18n/LanguageContext";

export default function VolumeGrid({ onVolumeClick }: { onVolumeClick: (volume: Volume) => void }) {
  const { t, translateTitle } = useLanguage();
  const [volumes, setVolumes] = useState<Volume[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    invoke<Volume[]>("list_volumes").then(setVolumes, (err) => setError(String(err)));
  }, []);

  if (error) return <p className="notice-error">{`${t("failedToLoadVolumes")}: ${error}`}</p>;
  if (!volumes) return <p className="py-10 text-[var(--text-tertiary)]">{t("loading")}</p>;

  return (
    <ul className="grid sm:grid-cols-2 sm:gap-x-8">
      {volumes.map((volume) => (
        <li key={volume.id} className="border-b border-[var(--border)]">
          <button
            data-test="volume"
            onClick={() => onVolumeClick(volume)}
            className="min-h-13 w-full py-3 text-left font-medium text-[var(--text-primary)] hover:bg-[var(--brand-green-light)]"
          >
            {translateTitle(volume.title)}
          </button>
        </li>
      ))}
    </ul>
  );
}
