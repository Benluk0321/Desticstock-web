import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { routeStatusLabel } from '../types/erp';
import { evaluateExpiry } from '../utils/erpUtils';

export function Modal({
  open,
  title,
  onClose,
  children,
  maxWidthClass = 'max-w-xl',
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  maxWidthClass?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-5 py-4">
          <h3 className="text-base font-bold text-[var(--text)]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function StockLevelText({ stock, minStock }: { stock: number; minStock: number }) {
  if (stock <= 0) {
    return (
      <span className="font-mono text-xs font-bold tabular-nums text-[var(--rose)]">
        Sin stock ({stock}/{minStock})
      </span>
    );
  }
  if (stock <= minStock) {
    return (
      <span className="font-mono text-xs font-bold tabular-nums text-[var(--amber)]">
        Stock bajo ({stock}/{minStock})
      </span>
    );
  }
  return (
    <span className="font-mono text-xs font-semibold tabular-nums text-[var(--emerald)]">
      Óptimo ({stock})
    </span>
  );
}

export function ExpiryStatusText({ expiry }: { expiry: string }) {
  const ev = evaluateExpiry(expiry);
  const color =
    ev.key === 'VENCIDO'
      ? 'text-[var(--rose)] font-semibold'
      : ev.key === 'PROXIMO_30'
        ? 'text-[var(--amber)] font-semibold'
        : ev.key === 'PROXIMO_90'
          ? 'text-[var(--indigo)] font-medium'
          : ev.key === 'VIGENTE'
            ? 'text-[var(--emerald)]'
            : 'text-[var(--muted)]';
  return (
    <span className={`text-xs tabular-nums ${color}`}>
      {ev.label}
      {expiry ? ` · ${expiry}` : ''}
    </span>
  );
}

export function RouteStatusText({ status }: { status: string }) {
  const label = routeStatusLabel(status);
  const color =
    status === 'ENTREGADO'
      ? 'text-[var(--emerald)]'
      : status === 'EN_RUTA'
        ? 'text-[var(--indigo)]'
        : status === 'INCIDENCIA'
          ? 'text-[var(--rose)]'
          : 'text-[var(--muted)]';
  return <span className={`text-xs font-bold whitespace-nowrap ${color}`}>{label}</span>;
}

export function EmptyState({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-10 text-center">
      <p className="text-sm font-semibold text-[var(--text)]">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-xs text-[var(--muted)]">{subtitle}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export const inputClass =
  'w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--muted)] transition-colors focus:border-[var(--primary)]';

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-white dark:text-slate-950 transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50';

export const btnSecondary =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-[var(--primary-soft)] px-4 py-2 text-sm font-semibold text-[var(--primary-soft-text)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50';

export const btnOutline =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--text)] transition-colors hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-50';

export const btnDanger =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-[var(--rose)]/30 bg-[var(--rose-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--rose)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50';
