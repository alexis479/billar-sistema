import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex max-w-sm flex-col gap-2 print:hidden">
      {toasts.map((toast) => {
        const style =
          toast.type === 'success'
            ? 'border-emerald-500/40 bg-surface-850 text-emerald-300'
            : toast.type === 'error'
              ? 'border-rose-500/40 bg-surface-850 text-rose-300'
              : toast.type === 'warning'
                ? 'border-amber-500/40 bg-surface-850 text-amber-300'
                : 'border-sky-500/40 bg-surface-850 text-sky-300';

        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error' || toast.type === 'warning'
              ? AlertCircle
              : Info;

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur ${style}`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-white">{toast.title}</div>
              {toast.description && (
                <div className="mt-0.5 text-xs text-slate-300">{toast.description}</div>
              )}
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
