import React from 'react';
import { Check, X } from '@phosphor-icons/react';
import { BookingStatus } from '../../types';

export interface RouteStation {
  key: 'ORGANIZER' | 'HOD' | 'PRINCIPAL' | 'VENUE_INCHARGE' | 'CONFIRMED';
  label: string;
  meta?: string;
}

const DEFAULT_STATIONS: RouteStation[] = [
  { key: 'ORGANIZER', label: 'Organizer' },
  { key: 'HOD', label: 'HOD' },
  { key: 'PRINCIPAL', label: 'Principal' },
  { key: 'VENUE_INCHARGE', label: 'Venue Incharge' },
  { key: 'CONFIRMED', label: 'Confirmed' },
];

export function RouteLine({
  status,
  rejectionReason,
  rejectedAtStage,
  lineColor = '#2563EB',
  progressOverride,
  stationMeta,
}: {
  status: BookingStatus;
  rejectionReason?: string;
  rejectedAtStage?: 'HOD' | 'PRINCIPAL' | 'VENUE_INCHARGE';
  lineColor?: string;
  progressOverride?: number;
  stationMeta?: Partial<Record<RouteStation['key'], string>>;
}) {
  const activeIdx =
    status === 'PENDING_HOD'
      ? 1
      : status === 'PENDING_PRINCIPAL'
      ? 2
      : status === 'PENDING_INCHARGE'
      ? 3
      : status === 'CONFIRMED'
      ? 4
      : status === 'REJECTED'
      ? rejectedAtStage === 'VENUE_INCHARGE'
        ? 3
        : rejectedAtStage === 'PRINCIPAL'
        ? 2
        : 1
      : 0;

  const progress =
    typeof progressOverride === 'number'
      ? Math.max(0, Math.min(1, progressOverride))
      : status === 'CONFIRMED'
      ? 1
      : activeIdx / 4;

  const strokeColor = status === 'REJECTED' ? '#B91C1C' : lineColor;

  return (
    <div className="space-y-4">
      {/* Desktop horizontal self-drawing SVG route */}
      <div className="hidden md:block relative pt-2">
        <svg
          viewBox="0 0 800 32"
          className="w-full h-8 overflow-visible"
          aria-hidden="true"
        >
          <line
            x1="40"
            y1="16"
            x2="760"
            y2="16"
            stroke="#E4E4E7"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <line
            x1="40"
            y1="16"
            x2="760"
            y2="16"
            stroke={strokeColor}
            strokeWidth="4"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - progress}
            style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </svg>

        <div className="grid grid-cols-5 gap-2 -mt-6">
          {DEFAULT_STATIONS.map((s, idx) => {
            const isRejected = status === 'REJECTED' && idx === activeIdx;
            const isPassed =
              status === 'CONFIRMED' ? true : status === 'REJECTED' ? idx < activeIdx : idx < activeIdx;
            const isCurrent =
              status !== 'CONFIRMED' && status !== 'REJECTED' && status !== 'CANCELLED' && idx === activeIdx;

            return (
              <div key={s.key} className="flex flex-col items-center text-center gap-2">
                <div
                  className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isRejected
                      ? 'bg-[#FEE2E2] border-[#B91C1C] text-[#B91C1C]'
                      : isPassed
                      ? 'border-transparent text-white'
                      : isCurrent
                      ? 'bg-paper border-brand text-brand animate-station-pulse'
                      : 'bg-paper border-edge text-muted'
                  }`}
                  style={isPassed ? { backgroundColor: lineColor } : undefined}
                >
                  {isPassed ? (
                    <Check size={14} weight="bold" aria-hidden="true" />
                  ) : isRejected ? (
                    <X size={14} weight="bold" aria-hidden="true" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-current" />
                  )}
                </div>
                <span className="text-xs font-semibold text-ink">{s.label}</span>
                {stationMeta?.[s.key] && (
                  <span className="text-[11px] font-mono text-muted">{stationMeta[s.key]}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile vertical route (< 768px) */}
      <ol className="md:hidden space-y-3 border-l-2 border-edge pl-4 ml-2">
        {DEFAULT_STATIONS.map((s, idx) => {
          const isRejected = status === 'REJECTED' && idx === activeIdx;
          const isPassed =
            status === 'CONFIRMED' ? true : status === 'REJECTED' ? idx < activeIdx : idx < activeIdx;
          const isCurrent =
            status !== 'CONFIRMED' && status !== 'REJECTED' && status !== 'CANCELLED' && idx === activeIdx;

          return (
            <li key={s.key} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                    isRejected
                      ? 'bg-[#FEE2E2] border-[#B91C1C] text-[#B91C1C]'
                      : isPassed
                      ? 'border-transparent text-white'
                      : isCurrent
                      ? 'bg-paper border-brand text-brand'
                      : 'bg-paper border-edge text-muted'
                  }`}
                  style={isPassed ? { backgroundColor: lineColor } : undefined}
                >
                  {isPassed && <Check size={11} weight="bold" />}
                  {isRejected && <X size={11} weight="bold" />}
                </span>
                <span className="text-sm font-medium text-ink">{s.label}</span>
              </div>
              {stationMeta?.[s.key] && (
                <span className="text-xs font-mono text-muted">{stationMeta[s.key]}</span>
              )}
            </li>
          );
        })}
      </ol>

      {status === 'REJECTED' && rejectionReason && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-sm"
        >
          <span className="font-semibold">Rejection reason: </span>
          <span>{rejectionReason}</span>
        </div>
      )}
    </div>
  );
}
