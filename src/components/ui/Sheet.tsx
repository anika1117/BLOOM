import { type ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  side?: 'bottom' | 'right';
}

export function Sheet({ open, onClose, title, children, side = 'bottom' }: SheetProps) {
  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = prev; };
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div
        className={
          'relative surface border-soft shadow-float animate-slide-up ' +
          (side === 'bottom'
            ? 'mt-auto w-full rounded-t-4xl max-h-[90vh] overflow-y-auto no-scrollbar'
            : 'ml-auto h-full w-full max-w-md rounded-l-3xl overflow-y-auto')
        }
      >
        <div className="sticky top-0 z-10 glass border-b border-soft px-5 py-4 flex items-center justify-between">
          <div className="w-10" />
          <div className="absolute left-1/2 -translate-x-1/2 top-2 h-1.5 w-12 rounded-full bg-[rgb(var(--border))]" />
          <h3 className="font-display text-lg font-semibold">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition">
            <X size={20} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
