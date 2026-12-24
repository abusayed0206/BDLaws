import { useEffect } from "react";
import { useLanguage } from "../i18n/LanguageContext";

interface ToastProps {
  message: string | null;
  onOpenSettings: () => void;
  onDismiss: () => void;
}

export default function Toast({ message, onOpenSettings, onDismiss }: ToastProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDismiss, 10000);
    return () => clearTimeout(timer);
  }, [message]);

  if (!message) return null;
  return (
    <div
      role="status"
      className="fixed top-[calc(1rem+env(safe-area-inset-top,0px))] right-4 z-50 max-w-sm rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4 shadow-md max-sm:left-4"
    >
      <p className="text-sm text-[var(--text-primary)]">{message}</p>
      <div className="mt-3 flex gap-2">
        <button onClick={onOpenSettings} className="btn btn-primary">
          {t("openSettings")}
        </button>
        <button onClick={onDismiss} className="btn">
          {t("later")}
        </button>
      </div>
    </div>
  );
}
