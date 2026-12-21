import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import type { ToastItem } from '../types/editor';

interface ToastHostProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastHost({ toasts, onDismiss }: ToastHostProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-14 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 w-[calc(100%-24px)] max-w-md pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {toasts.map((item) => {
        const icon =
          item.kind === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          ) : item.kind === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
          ) : item.kind === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-[#F97316] shrink-0" />
          );

        const borderClass =
          item.kind === 'error'
            ? 'border-rose-500/35'
            : item.kind === 'warning'
              ? 'border-amber-500/35'
              : item.kind === 'success'
                ? 'border-emerald-500/35'
                : 'border-[#E2E5EA] dark:border-[#2C323F]';

        return (
          <div
            key={item.id}
            className={`pointer-events-auto animate-sheet-in flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/95 dark:bg-[#1A1E26]/95 backdrop-blur-md border ${borderClass} shadow-lg shadow-black/15 text-[#111318] dark:text-[#F3F5F8] text-xs sm:text-sm`}
          >
            <div className="mt-0.5">{icon}</div>
            <p className="flex-1 leading-snug">{item.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              className="p-1 -m-1 rounded-md text-[#5C6370] dark:text-[#8E96A4] hover:text-[#111318] dark:hover:text-white cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
