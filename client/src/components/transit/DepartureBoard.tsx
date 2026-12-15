import React, { useState } from 'react';
import { getTransitLine, getStatusPillClasses, TransitStatusTone } from '../../utils/transitLines';

export interface DepartureRow {
  id: string;
  venueName: string;
  time: string;
  statusLabel: string;
  tone: TransitStatusTone;
  subtitle?: string;
}

export function DepartureBoard({
  title = 'Campus departure board',
  rows,
  sampleBadge = false,
  tilt = false,
  onSelectRow,
  selectedId,
}: {
  title?: string;
  rows: DepartureRow[];
  sampleBadge?: boolean;
  tilt?: boolean;
  onSelectRow?: (row: DepartureRow) => void;
  selectedId?: string | null;
}) {
  const [rot, setRot] = useState({ rx: 0, ry: 0 });

  return (
    <div
      onMouseMove={
        tilt
          ? (e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const px = (e.clientX - r.left) / r.width;
              const py = (e.clientY - r.top) / r.height;
              setRot({ rx: (0.5 - py) * 6, ry: (px - 0.5) * 6 });
            }
          : undefined
      }
      onMouseLeave={tilt ? () => setRot({ rx: 0, ry: 0 }) : undefined}
      style={
        tilt
          ? { transform: `perspective(1000px) rotateX(${rot.rx}deg) rotateY(${rot.ry}deg)` }
          : undefined
      }
      className="bg-paper border border-edge rounded-3xl p-6 space-y-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-medium text-ink">{title}</h2>
        {sampleBadge && (
          <span className="px-2.5 py-1 rounded-lg bg-surface border border-edge font-mono text-xs text-muted">
            Sample data
          </span>
        )}
      </div>

      <div className="space-y-2">
        {rows.map((row, idx) => {
          const line = getTransitLine(row.venueName, idx);
          const isSelected = selectedId === row.id;
          const Tag = onSelectRow ? 'button' : 'div';
          return (
            <Tag
              key={row.id}
              type={onSelectRow ? 'button' : undefined}
              onClick={onSelectRow ? () => onSelectRow(row) : undefined}
              className={`w-full text-left rounded-xl bg-surface border px-3 py-2.5 flex items-center justify-between gap-3 transition-colors duration-300 ${
                isSelected ? 'border-brand bg-brand/5' : 'border-edge'
              } ${onSelectRow ? 'hover:border-muted/40 cursor-pointer' : ''}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-8 h-8 rounded-lg font-mono text-xs font-semibold flex items-center justify-center shrink-0"
                  style={{ backgroundColor: line.hex, color: line.textColor }}
                >
                  {line.code}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink truncate">{row.venueName}</p>
                  <p className="font-mono text-xs text-muted truncate">
                    {row.subtitle ? `${row.subtitle} · ${row.time}` : row.time}
                  </p>
                </div>
              </div>

              <span
                key={`${row.id}-${row.statusLabel}`}
                className={`animate-board-flip shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusPillClasses(
                  row.tone
                )}`}
              >
                {row.statusLabel}
              </span>
            </Tag>
          );
        })}
      </div>
    </div>
  );
}
