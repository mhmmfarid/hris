import React, { useEffect } from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import type { DataViewState, ToastMessage } from '../../types/hris';

/** Token-faithful Button (radius 6px, 36px desktop / 44px mobile touch height, 1 primary per area) */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive';
  size?: 'default' | 'sm';
}

export function Button({
  variant = 'secondary',
  size = 'default',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const heightCls =
    size === 'sm'
      ? 'min-h-[36px] md:min-h-[32px] px-3 text-[14px]'
      : 'min-h-[44px] md:min-h-[36px] px-4 text-[14px]';

  const variantCls: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[var(--primary)] text-[var(--primary-foreground)] border border-transparent hover:opacity-92 disabled:opacity-50',
    secondary:
      'bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)] hover:bg-[var(--background)] disabled:opacity-50',
    ghost:
      'bg-transparent text-[var(--foreground)] border border-transparent hover:bg-[var(--accent)] disabled:opacity-50',
    destructive:
      'bg-[var(--card)] text-[var(--destructive)] border border-[var(--destructive)]/40 hover:bg-[var(--status-danger-bg)] disabled:opacity-50',
  };

  return (
    <button
      type={props.type ?? 'button'}
      className={`inline-flex items-center justify-center gap-2 rounded-[6px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed ${heightCls} ${variantCls[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/** Standard Modal (radius 12px, shadow only for floating elements, Escape to close) */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[480px] rounded-[12px] border border-[var(--border)] bg-[var(--card)] shadow-lg">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-6 py-4">
          <div>
            <h2 id="modal-title" className="type-section text-[var(--foreground)]">
              {title}
            </h2>
            {description && (
              <p className="mt-1 type-body text-[var(--muted-foreground)]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="flex h-9 w-9 items-center justify-center rounded-[6px] text-[var(--muted-foreground)] hover:bg-[var(--background)] cursor-pointer"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>
        {children && <div className="px-6 py-5">{children}</div>}
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border)] px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/** Right Slide-over Drawer (DESIGN.md 8: detail cepat tanpa kehilangan posisi daftar) */
export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/30"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-[520px] flex-col border-l border-[var(--border)] bg-[var(--card)] shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-6 py-4">
          <div className="min-w-0">
            <h2 className="type-section text-[var(--foreground)] truncate">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 type-caption text-[var(--muted-foreground)]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] text-[var(--muted-foreground)] hover:bg-[var(--background)] cursor-pointer"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

/** 4 Mandatory Data States Wrapper (DESIGN.md 8.1: loading skeleton, kosong, error, berisi) */
export function DataStateGate({
  state,
  isEmpty,
  emptyTitle,
  emptyDescription,
  emptyAction,
  errorMessage,
  onRetry,
  skeletonRows = 5,
  children,
}: {
  state: DataViewState;
  isEmpty?: boolean;
  emptyTitle: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  errorMessage?: string;
  onRetry?: () => void;
  skeletonRows?: number;
  children: React.ReactNode;
}) {
  if (state === 'loading') {
    return (
      <div
        className="rounded-[8px] border border-[var(--border)] bg-[var(--card)]"
        aria-busy="true"
        aria-label="Memuat data"
      >
        <div className="border-b border-[var(--border)] px-4 py-3">
          <div className="h-4 w-40 rounded-[4px] bg-[var(--border)]/70" />
        </div>
        <div className="divide-y divide-[var(--border)]">
          {Array.from({ length: skeletonRows }).map((_, i) => (
            <div key={i} className="flex h-[44px] items-center justify-between gap-4 px-4">
              <div className="h-3.5 w-44 rounded-[4px] bg-[var(--border)]/60" />
              <div className="hidden sm:block h-3.5 w-28 rounded-[4px] bg-[var(--border)]/50" />
              <div className="h-5 w-20 rounded-[4px] bg-[var(--border)]/60" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div
        role="alert"
        className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] px-6 py-10 text-left"
      >
        <div className="flex items-start gap-3">
          <AlertCircle
            size={20}
            strokeWidth={1.75}
            className="mt-0.5 shrink-0"
            style={{ color: 'var(--destructive)' }}
            aria-hidden="true"
          />
          <div>
            <p className="type-label text-[var(--foreground)]">Gagal memuat data</p>
            <p className="mt-1 type-body text-[var(--muted-foreground)]">
              {errorMessage ?? 'Koneksi ke server terputus. Periksa jaringan lalu muat ulang.'}
            </p>
            {onRetry && (
              <div className="mt-4">
                <Button variant="secondary" onClick={onRetry}>
                  <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
                  Muat ulang
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (state === 'empty' || isEmpty) {
    return (
      <div className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] px-6 py-10 text-left">
        <p className="type-label text-[var(--foreground)]">{emptyTitle}</p>
        {emptyDescription && (
          <p className="mt-1 type-body text-[var(--muted-foreground)]">{emptyDescription}</p>
        )}
        {emptyAction && <div className="mt-4">{emptyAction}</div>}
      </div>
    );
  }

  return <>{children}</>;
}

/** Toast feedback container (DESIGN.md 8: konfirmasi sukses; error form tetap di form) */
export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-20 md:bottom-6 z-50 flex flex-col gap-2 max-w-[360px]"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-center justify-between gap-3 rounded-[8px] border border-[var(--border)] bg-[var(--card)] px-4 py-3 shadow-md"
        >
          <span
            className="type-body"
            style={{
              color: t.variant === 'error' ? 'var(--destructive)' : 'var(--foreground)',
            }}
          >
            {t.text}
          </span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Tutup pemberitahuan"
            className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
          >
            <X size={15} strokeWidth={1.75} />
          </button>
        </div>
      ))}
    </div>
  );
}

/** Shared input styling classes respecting 16px mobile font size & 6px radius */
export const INPUT_CLASS =
  'w-full min-h-[44px] md:min-h-[36px] rounded-[6px] border border-[var(--border)] bg-[var(--card)] px-3 text-[16px] md:text-[15px] leading-[22px] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/70 focus:border-[var(--primary)]';

export const SELECT_CLASS =
  'min-h-[44px] md:min-h-[36px] rounded-[6px] border border-[var(--border)] bg-[var(--card)] px-3 text-[16px] md:text-[15px] leading-[22px] text-[var(--foreground)] focus:border-[var(--primary)]';
