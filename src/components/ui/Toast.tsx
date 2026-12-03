import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { CheckCircle2, Info, AlertCircle } from 'lucide-react';

type ToastKind = 'success' | 'info' | 'error';
interface Toast { id: number; kind: ToastKind; msg: string }

interface ToastCtx {
  toast: (msg: string, kind?: ToastKind) => void;
}

const Ctx = createContext<ToastCtx | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((msg: string, kind: ToastKind = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  return (
    <Ctx.Provider value={{ toast }}>
      {children}
      <div className="fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 pointer-events-none px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="glass surface border-soft shadow-float rounded-2xl px-4 py-3 flex items-center gap-2.5 animate-slide-up max-w-sm"
          >
            {t.kind === 'success' && <CheckCircle2 size={18} className="text-mint-500" style={{ color: 'rgb(var(--success))' }} />}
            {t.kind === 'info' && <Info size={18} className="text-lavender-500" style={{ color: 'rgb(var(--accent))' }} />}
            {t.kind === 'error' && <AlertCircle size={18} style={{ color: 'rgb(var(--warning))' }} />}
            <span className="text-sm font-medium">{t.msg}</span>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast(): ToastCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useToast must be used within ToastProvider');
  return c;
}
