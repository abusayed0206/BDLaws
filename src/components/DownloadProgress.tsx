import { useLanguage } from "../i18n/LanguageContext";

export interface Progress {
  downloaded_bytes: number;
  total_bytes: number | null;
}

const megabytes = (bytes: number) => (bytes / (1024 * 1024)).toFixed(1);

export default function DownloadProgress({ progress }: { progress: Progress }) {
  const { t, n } = useLanguage();
  const { downloaded_bytes: done, total_bytes: total } = progress;
  // The last step unpacks the file, which sends no progress
  const unpacking = total != null && done >= total;
  return (
    <div data-test="progress" role="status">
      <p className="mb-2 text-sm text-[var(--text-secondary)]">{t(unpacking ? "unpacking" : "downloadingState")}</p>
      <progress value={total ? done : undefined} max={total ?? undefined} className="progress block h-2 w-full" />
      <p className="mt-2 text-sm tabular-nums text-[var(--text-tertiary)]">
        {n(megabytes(done))}
        {total != null && ` / ${n(megabytes(total))}`} MB
      </p>
    </div>
  );
}
