import { formatJam } from '../../lib/format';
import { isOvernightShift, normalizeToShiftTimeline, timeToMinutes } from '../../lib/hrisRules';
import type { AttendanceStatus } from '../../types/hris';

export interface PitaWaktuProps {
  scheduledStart: string; // HH:mm
  scheduledEnd: string; // HH:mm
  breakStart?: string; // HH:mm
  breakEnd?: string; // HH:mm
  checkIn?: string; // HH:mm
  checkOut?: string; // HH:mm
  lateMinutes?: number;
  status?: AttendanceStatus;
  /** Shared axis bounds in minutes from 00:00 (default 07:00–19:00 for day shift, 21:00–07:00 for night shift) */
  axisStartMin?: number;
  axisEndMin?: number;
  /** Optional compact label displayed alongside the bar */
  showTimeText?: boolean;
  labelPrefix?: string;
  /** Reference "now" time when checked-in without check-out (HH:mm) */
  openEndReference?: string;
}

function clampPct(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function toPct(minutes: number, axisStart: number, axisEnd: number): number {
  return clampPct(((minutes - axisStart) / (axisEnd - axisStart)) * 100);
}

/** Shared horizontal time axis ticks so multiple PitaWaktu rows align cleanly (DESIGN.md 6) */
export function PitaWaktuAxis({
  overnight = false,
  ticks,
}: {
  overnight?: boolean;
  ticks?: number[]; // hours (0..31)
}) {
  const axisStart = overnight ? 21 * 60 : 7 * 60;
  const axisEnd = overnight ? 31 * 60 : 19 * 60;
  const defaultTicks = overnight ? [21, 22, 24, 26, 27, 30, 31] : [7, 9, 12, 13, 17, 19];
  const hours = ticks ?? defaultTicks;

  return (
    <div className="relative h-5 w-full select-none" aria-hidden="true">
      {hours.map((h) => {
        const left = toPct(h * 60, axisStart, axisEnd);
        const displayHour = String(h % 24).padStart(2, '0');
        const alignCls =
          left <= 0.1 ? 'translate-x-0' : left >= 99.9 ? '-translate-x-full' : '-translate-x-1/2';
        return (
          <span
            key={h}
            className={`absolute ${alignCls} type-caption tabular-nums text-[var(--muted-foreground)]`}
            style={{ left: `${left}%` }}
          >
            {displayHour}
          </span>
        );
      })}
    </div>
  );
}

/**
 * Elemen Khas: Pita Waktu (DESIGN.md bagian 6).
 * Membandingkan jadwal shift (garis luar --input dengan celah istirahat)
 * terhadap jam kerja aktual (isi --primary), keterlambatan (arsir diagonal Menunggu),
 * dan status belum check-out (ujung putus-putus).
 */
export function PitaWaktu({
  scheduledStart,
  scheduledEnd,
  breakStart,
  breakEnd,
  checkIn,
  checkOut,
  lateMinutes = 0,
  status,
  axisStartMin,
  axisEndMin,
  showTimeText = true,
  labelPrefix,
  openEndReference,
}: PitaWaktuProps) {
  const overnight = isOvernightShift(scheduledStart, scheduledEnd);
  const axisStart = axisStartMin ?? (overnight ? 21 * 60 : 7 * 60);
  const axisEnd = axisEndMin ?? (overnight ? 31 * 60 : 19 * 60);

  const schedStartMin = timeToMinutes(scheduledStart);
  const schedEndMin = normalizeToShiftTimeline(scheduledEnd, scheduledStart, overnight);

  const hasBreak = Boolean(breakStart && breakEnd);
  const brkStartMin = hasBreak ? normalizeToShiftTimeline(breakStart!, scheduledStart, overnight) : 0;
  const brkEndMin = hasBreak ? normalizeToShiftTimeline(breakEnd!, scheduledStart, overnight) : 0;

  const actualInMin = checkIn ? normalizeToShiftTimeline(checkIn, scheduledStart, overnight) : undefined;
  const isUnfinishedCheckout = Boolean(checkIn && !checkOut);

  const fallbackOpenEnd = openEndReference
    ? normalizeToShiftTimeline(openEndReference, scheduledStart, overnight)
    : overnight
      ? Math.min(schedEndMin, (actualInMin ?? schedStartMin) + 240)
      : Math.min(schedEndMin, Math.max((actualInMin ?? schedStartMin) + 180, 15 * 60 + 30));

  const actualOutMin = checkOut
    ? normalizeToShiftTimeline(checkOut, scheduledStart, overnight)
    : isUnfinishedCheckout
      ? fallbackOpenEnd
      : undefined;

  // Build schedule outline segments (split by break gap)
  const scheduleSegments: { start: number; end: number }[] =
    hasBreak && brkStartMin > schedStartMin && brkEndMin < schedEndMin
      ? [
          { start: schedStartMin, end: brkStartMin },
          { start: brkEndMin, end: schedEndMin },
        ]
      : [{ start: schedStartMin, end: schedEndMin }];

  // Build actual worked segments (split by break gap if worked across break)
  const actualSegments: { start: number; end: number; isLast: boolean }[] = [];
  if (actualInMin !== undefined && actualOutMin !== undefined && actualOutMin > actualInMin) {
    if (hasBreak && actualInMin < brkStartMin && actualOutMin > brkEndMin) {
      actualSegments.push({ start: actualInMin, end: brkStartMin, isLast: false });
      actualSegments.push({ start: brkEndMin, end: actualOutMin, isLast: true });
    } else if (hasBreak && actualInMin < brkStartMin && actualOutMin > brkStartMin && actualOutMin <= brkEndMin) {
      actualSegments.push({ start: actualInMin, end: brkStartMin, isLast: true });
    } else {
      actualSegments.push({ start: actualInMin, end: actualOutMin, isLast: true });
    }
  }

  // Late hatched segment from scheduledStart to actualInMin
  const showLateSegment = lateMinutes > 0 && actualInMin !== undefined && actualInMin > schedStartMin;

  // Accessible summary
  const timeSummary =
    status === 'cuti'
      ? 'Cuti disetujui'
      : status === 'alpa'
        ? 'Tidak ada catatan masuk'
        : checkIn && checkOut
          ? `${formatJam(checkIn, false)} – ${formatJam(checkOut, false)} WIB`
          : checkIn
            ? `${formatJam(checkIn, false)} – belum check-out`
            : 'Belum check-in';

  const ariaDescription = [
    labelPrefix ? `${labelPrefix}:` : 'Pita waktu kehadiran:',
    `Jadwal ${formatJam(scheduledStart, false)} sampai ${formatJam(scheduledEnd, false)} WIB${overnight ? ' (lintas hari)' : ''}.`,
    checkIn
      ? `Aktual masuk ${formatJam(checkIn, false)}${checkOut ? `, pulang ${formatJam(checkOut, false)} WIB` : ', belum check-out'}.`
      : status === 'cuti'
        ? 'Status cuti.'
        : 'Belum ada check-in.',
    lateMinutes > 0 ? `Terlambat ${lateMinutes} menit.` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="w-full" role="img" aria-label={ariaDescription}>
      <div className="relative h-3 w-full">
        {/* Baseline hairline */}
        <div
          className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[var(--border)]"
          aria-hidden="true"
        />

        {/* Schedule outline (--input border, transparent fill, break gap) */}
        {scheduleSegments.map((seg, idx) => {
          const left = toPct(seg.start, axisStart, axisEnd);
          const width = Math.max(0.5, toPct(seg.end, axisStart, axisEnd) - left);
          return (
            <div
              key={`sched-${idx}`}
              className="absolute top-0 h-3 rounded-[2px] border border-[var(--input)] bg-transparent"
              style={{ left: `${left}%`, width: `${width}%` }}
            />
          );
        })}

        {/* Cuti indicator fill (calm lavender stripe matching StatusBadge Cuti) */}
        {status === 'cuti' &&
          scheduleSegments.map((seg, idx) => {
            const left = toPct(seg.start, axisStart, axisEnd);
            const width = Math.max(0.5, toPct(seg.end, axisStart, axisEnd) - left);
            return (
              <div
                key={`cuti-${idx}`}
                className="absolute top-0.5 h-2 rounded-[1px]"
                style={{
                  left: `${left}%`,
                  width: `${width}%`,
                  backgroundColor: 'var(--status-leave-bg)',
                  border: '1px solid var(--status-leave-fg)',
                }}
              />
            );
          })}

        {/* Late diagonal hatch (Menunggu color) */}
        {showLateSegment && actualInMin !== undefined && (
          <div
            className="pita-late-hatch absolute top-0 h-3 rounded-l-[2px]"
            style={{
              left: `${toPct(schedStartMin, axisStart, axisEnd)}%`,
              width: `${Math.max(1.2, toPct(actualInMin, axisStart, axisEnd) - toPct(schedStartMin, axisStart, axisEnd))}%`,
            }}
          />
        )}

        {/* Actual worked solid bar (--primary), dashed end if belum check-out */}
        {actualSegments.map((seg, idx) => {
          const left = toPct(seg.start, axisStart, axisEnd);
          const width = Math.max(1, toPct(seg.end, axisStart, axisEnd) - left);
          const dashedTail = isUnfinishedCheckout && seg.isLast;
          return (
            <div
              key={`act-${idx}`}
              className={`absolute top-0.5 h-2 rounded-[2px] ${
                dashedTail
                  ? 'border-y border-l border-r-2 border-dashed border-[var(--primary)] bg-[var(--primary)]/20'
                  : 'bg-[var(--primary)]'
              }`}
              style={{ left: `${left}%`, width: `${width}%` }}
            />
          );
        })}
      </div>

      {showTimeText && (
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 type-caption tabular-nums">
          <span className="text-[var(--foreground)]">{timeSummary}</span>
          <span className="text-[var(--muted-foreground)]">
            {lateMinutes > 0 ? (
              <span style={{ color: 'var(--status-warning-fg)' }} className="font-semibold">
                terlambat {lateMinutes} mnt
              </span>
            ) : overnight ? (
              'lintas tengah malam'
            ) : (
              `jadwal ${formatJam(scheduledStart, false)}–${formatJam(scheduledEnd, false)}`
            )}
          </span>
        </div>
      )}
    </div>
  );
}
