import {
  AlertCircle,
  Ban,
  Calendar,
  Check,
  Clock,
  Lock,
  Pencil,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { StatusKind } from '../../types/hris';

interface StatusConfig {
  label: string;
  fgVar: string;
  bgVar: string;
  Icon: LucideIcon;
}

const STATUS_MAP: Record<StatusKind, StatusConfig> = {
  draft: {
    label: 'Draft',
    fgVar: 'var(--status-neutral-fg)',
    bgVar: 'var(--status-neutral-bg)',
    Icon: Pencil,
  },
  dibatalkan: {
    label: 'Dibatalkan',
    fgVar: 'var(--status-neutral-fg)',
    bgVar: 'var(--status-neutral-bg)',
    Icon: Ban,
  },
  menunggu: {
    label: 'Menunggu',
    fgVar: 'var(--status-warning-fg)',
    bgVar: 'var(--status-warning-bg)',
    Icon: Clock,
  },
  terlambat: {
    label: 'Terlambat',
    fgVar: 'var(--status-warning-fg)',
    bgVar: 'var(--status-warning-bg)',
    Icon: Clock,
  },
  disetujui: {
    label: 'Disetujui',
    fgVar: 'var(--status-success-fg)',
    bgVar: 'var(--status-success-bg)',
    Icon: Check,
  },
  hadir: {
    label: 'Hadir',
    fgVar: 'var(--status-success-fg)',
    bgVar: 'var(--status-success-bg)',
    Icon: Check,
  },
  ditolak: {
    label: 'Ditolak',
    fgVar: 'var(--status-danger-fg)',
    bgVar: 'var(--status-danger-bg)',
    Icon: X,
  },
  alpa: {
    label: 'Alpa',
    fgVar: 'var(--status-danger-fg)',
    bgVar: 'var(--status-danger-bg)',
    Icon: X,
  },
  final: {
    label: 'Final',
    fgVar: 'var(--status-final-fg)',
    bgVar: 'var(--status-final-bg)',
    Icon: Lock,
  },
  tidak_lengkap: {
    label: 'Tidak lengkap',
    fgVar: 'var(--status-incomplete-fg)',
    bgVar: 'var(--status-incomplete-bg)',
    Icon: AlertCircle,
  },
  cuti: {
    label: 'Cuti',
    fgVar: 'var(--status-leave-fg)',
    bgVar: 'var(--status-leave-bg)',
    Icon: Calendar,
  },
  // Employment statuses strictly mapped onto Table 3.1 palette (no extra colors invented)
  tetap: {
    label: 'Tetap',
    fgVar: 'var(--status-success-fg)',
    bgVar: 'var(--status-success-bg)',
    Icon: Check,
  },
  kontrak: {
    label: 'Kontrak',
    fgVar: 'var(--status-final-fg)',
    bgVar: 'var(--status-final-bg)',
    Icon: Calendar,
  },
  percobaan: {
    label: 'Percobaan',
    fgVar: 'var(--status-warning-fg)',
    bgVar: 'var(--status-warning-bg)',
    Icon: Clock,
  },
  nonaktif: {
    label: 'Nonaktif',
    fgVar: 'var(--status-neutral-fg)',
    bgVar: 'var(--status-neutral-bg)',
    Icon: Ban,
  },
};

export interface StatusBadgeProps {
  status: StatusKind;
  labelOverride?: string;
}

/**
 * Reusable StatusBadge component per DESIGN.md section 3.1.
 * Always renders icon (Lucide stroke 1.75) + text + semantic color with 4px radius.
 */
export function StatusBadge({ status, labelOverride }: StatusBadgeProps) {
  const cfg = STATUS_MAP[status];
  const Icon = cfg.Icon;
  const text = labelOverride ?? cfg.label;

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-[4px] px-2 py-0.5 text-[13px] leading-[18px] font-semibold whitespace-nowrap shrink-0"
      style={{
        color: cfg.fgVar,
        backgroundColor: cfg.bgVar,
      }}
    >
      <Icon size={13} strokeWidth={1.75} aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
