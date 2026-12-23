import { useState, useEffect } from "react";

interface ToastData {
  title: string;
  message: string;
  action: string;
}

interface ToastProps {
  toast: ToastData | null;
  onDismiss: () => void;
}

export default function Toast({ toast, onDismiss }: ToastProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (toast) {
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
        setTimeout(onDismiss, 300); // Wait for fade-out animation
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  if (!toast) return null;

  const bgColor =
    toast.action === "update_available"
      ? "bg-[var(--brand-green)]"
      : toast.action === "error"
        ? "bg-[var(--brand-red)]"
        : "bg-[var(--brand-green)]";

  return (
    <div
      className={`fixed top-[calc(1rem+env(safe-area-inset-top,0px))] right-4 z-50 max-w-sm max-sm:left-4 transition-all duration-300 ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"
      }`}
    >
      <div
        className={`${bgColor} text-white rounded-lg shadow-lg p-4 flex items-start gap-3`}
      >
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">{toast.title}</p>
          <p className="text-xs mt-1 opacity-90">{toast.message}</p>
        </div>
        <button
          onClick={onDismiss}
          className="text-white/70 hover:text-white shrink-0 cursor-pointer"
        >
          <svg
            className="w-4 h-4"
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
    </div>
  );
}
