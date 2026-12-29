interface StatusBadgeProps {
  status: string;
}

const STYLE_MAP: Record<string, { bg: string; text: string; border: string; dot: string; label?: string }> = {
  // PRD 7.2 Standard Statuses mapped to exact semantic tokens
  Draft: {
    bg: 'bg-[#F3EFF4]',
    text: 'text-[#625B6E]',
    border: 'border-[#E5DCE7]',
    dot: 'bg-[#8A8296]',
  },
  Menunggu: {
    bg: 'bg-[#FDF4E6]',
    text: 'text-[#9E6510]',
    border: 'border-[#F4D9AC]/80',
    dot: 'bg-[#D99022]',
  },
  Disetujui: {
    bg: 'bg-[#E8F5F0]',
    text: 'text-[#16845B]',
    border: 'border-[#BCE2D3]/80',
    dot: 'bg-[#16845B]',
  },
  Ditolak: {
    bg: 'bg-[#FCECEC]',
    text: 'text-[#D64545]',
    border: 'border-[#F4BDBD]/80',
    dot: 'bg-[#D64545]',
  },
  Dibatalkan: {
    bg: 'bg-[#F3EFF4]',
    text: 'text-[#625B6E]',
    border: 'border-[#E5DCE7]',
    dot: 'bg-[#8A8296]',
  },
  Final: {
    bg: 'bg-[#EBF2FA]',
    text: 'text-[#3975B7]',
    border: 'border-[#BFD6EE]/80',
    dot: 'bg-[#3975B7]',
  },

  // Attendance Statuses
  present: {
    bg: 'bg-[#E8F5F0]',
    text: 'text-[#16845B]',
    border: 'border-[#BCE2D3]/80',
    dot: 'bg-[#16845B]',
    label: 'Hadir',
  },
  late: {
    bg: 'bg-[#FDF4E6]',
    text: 'text-[#9E6510]',
    border: 'border-[#F4D9AC]/80',
    dot: 'bg-[#D99022]',
    label: 'Terlambat',
  },
  incomplete: {
    bg: 'bg-[#FCECEC]',
    text: 'text-[#D64545]',
    border: 'border-[#F4BDBD]/80',
    dot: 'bg-[#D64545]',
    label: 'Tidak Lengkap',
  },
  absent: {
    bg: 'bg-[#F3EFF4]',
    text: 'text-[#625B6E]',
    border: 'border-[#E5DCE7]',
    dot: 'bg-[#8A8296]',
    label: 'Alpa',
  },
  leave: {
    bg: 'bg-[#EBF2FA]',
    text: 'text-[#3975B7]',
    border: 'border-[#BFD6EE]/80',
    dot: 'bg-[#3975B7]',
    label: 'Cuti',
  },
  corrected: {
    bg: 'bg-[#FDEBF3]',
    text: 'text-[#C40B5B]',
    border: 'border-[#F8C5DC]/80',
    dot: 'bg-[#E60F6B]',
    label: 'Terkoreksi',
  },

  // Employment Statuses
  permanent: {
    bg: 'bg-[#E8F5F0]',
    text: 'text-[#16845B]',
    border: 'border-[#BCE2D3]/80',
    dot: 'bg-[#16845B]',
    label: 'Tetap (PKWTT)',
  },
  contract: {
    bg: 'bg-[#EBF2FA]',
    text: 'text-[#3975B7]',
    border: 'border-[#BFD6EE]/80',
    dot: 'bg-[#3975B7]',
    label: 'Kontrak (PKWT)',
  },
  probation: {
    bg: 'bg-[#FDF4E6]',
    text: 'text-[#9E6510]',
    border: 'border-[#F4D9AC]/80',
    dot: 'bg-[#D99022]',
    label: 'Probation',
  },
  offboarded: {
    bg: 'bg-[#F3EFF4]',
    text: 'text-[#625B6E]',
    border: 'border-[#E5DCE7]',
    dot: 'bg-[#8A8296]',
    label: 'Nonaktif',
  },

  // Tenant Statuses
  active: {
    bg: 'bg-[#E8F5F0]',
    text: 'text-[#16845B]',
    border: 'border-[#BCE2D3]/80',
    dot: 'bg-[#16845B]',
    label: 'Aktif',
  },
  trial: {
    bg: 'bg-[#FDF4E6]',
    text: 'text-[#9E6510]',
    border: 'border-[#F4D9AC]/80',
    dot: 'bg-[#D99022]',
    label: 'Trial',
  },
  suspended: {
    bg: 'bg-[#FCECEC]',
    text: 'text-[#D64545]',
    border: 'border-[#F4BDBD]/80',
    dot: 'bg-[#D64545]',
    label: 'Suspended',
  },
  cancelled: {
    bg: 'bg-[#F3EFF4]',
    text: 'text-[#625B6E]',
    border: 'border-[#E5DCE7]',
    dot: 'bg-[#8A8296]',
    label: 'Dibatalkan',
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const style = STYLE_MAP[status] ?? {
    bg: 'bg-[#F3EFF4]',
    text: 'text-[#625B6E]',
    border: 'border-[#E5DCE7]',
    dot: 'bg-[#8A8296]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap border ${style.bg} ${style.text} ${style.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`} aria-hidden="true" />
      {style.label ?? status}
    </span>
  );
}
