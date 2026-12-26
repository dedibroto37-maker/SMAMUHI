import { X } from 'lucide-react';
import { useEffect } from 'react';

export interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="no-print fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100%-2.5rem)] pointer-events-none">
      {toasts.map((item) => (
        <ToastRow key={item.id} item={item} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastRow({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: number) => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(item.id), 4200);
    return () => window.clearTimeout(timer);
  }, [item.id, onDismiss]);

  const toneClass =
    item.tone === 'error'
      ? 'bg-red-700 text-white border-red-800'
      : item.tone === 'success'
      ? 'bg-emerald-800 text-white border-emerald-900'
      : 'bg-slate-900 text-white border-slate-800';

  return (
    <div
      role="status"
      className={`pointer-events-auto flex items-start justify-between gap-3 px-4 py-3 rounded-lg border shadow-lg text-sm transition-opacity ${toneClass}`}
    >
      <span className="leading-snug">{item.message}</span>
      <button
        type="button"
        aria-label="Tutup notifikasi"
        onClick={() => onDismiss(item.id)}
        className="shrink-0 opacity-80 hover:opacity-100 p-0.5"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
