import React from 'react';
import { getTransitLine, getStatusPillClasses, TransitStatusTone } from '../../utils/transitLines';

export function Ticket({
  venueName,
  eventName,
  dateLabel,
  timeLabel,
  statusLabel,
  statusTone,
  code,
  children,
}: {
  venueName: string;
  eventName?: string;
  dateLabel: string;
  timeLabel: string;
  statusLabel: string;
  statusTone: TransitStatusTone;
  code?: string;
  children?: React.ReactNode;
}) {
  const line = getTransitLine(venueName);

  return (
    <article className="bg-paper border border-edge rounded-3xl overflow-hidden flex flex-col sm:flex-row">
      {/* Coloured line stub */}
      <div
        className="sm:w-32 p-4 flex sm:flex-col justify-between items-center sm:items-start gap-2 border-b sm:border-b-0 sm:border-r border-dashed border-edge"
        style={{ backgroundColor: line.hex, color: line.textColor }}
      >
        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-black/15">
          {line.code}
        </span>
        <div className="text-right sm:text-left">
          <p className="text-xs opacity-85">Line</p>
          <p className="text-sm font-semibold leading-tight">{venueName}</p>
        </div>
      </div>

      {/* Main ticket body */}
      <div className="flex-1 p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            {code && (
              <p className="font-mono text-xs text-muted">{code}</p>
            )}
            <h3 className="text-lg font-semibold text-ink">
              {eventName || venueName}
            </h3>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${getStatusPillClasses(
              statusTone
            )}`}
          >
            {statusLabel}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 bg-surface border border-edge rounded-xl p-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted">Date</p>
            <p className="font-mono text-sm font-medium text-ink mt-0.5">{dateLabel}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted">Time IST</p>
            <p className="font-mono text-sm font-medium text-ink mt-0.5">{timeLabel}</p>
          </div>
        </div>

        {children}
      </div>
    </article>
  );
}
