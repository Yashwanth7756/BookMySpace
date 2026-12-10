import React from 'react';
import { Link } from 'react-router-dom';
import { Booking, Approval } from '../../types';
import { formatIST } from '../../utils/dateHelpers';

interface Props {
  booking: Booking;
  approvalHistory: Approval[];
  canResubmit?: boolean;
}

type StopState = 'done' | 'current' | 'pending' | 'rejected' | 'cancelled';

export function StatusTimeline({ booking, approvalHistory, canResubmit = false }: Props) {
  const organizer = typeof booking.organizerId === 'object' ? booking.organizerId : null;
  const rejectedApproval = approvalHistory.find((a) => a.decision === 'REJECTED');

  const stageOrder = ['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE', 'CONFIRMED'] as const;

  const getStageState = (stageStatus: string): StopState => {
    if (booking.status === 'REJECTED') {
      const roleForStage: Record<string, string> = {
        PENDING_HOD: 'HOD',
        PENDING_PRINCIPAL: 'PRINCIPAL',
        PENDING_INCHARGE: 'VENUE_INCHARGE',
      };
      if (rejectedApproval && roleForStage[stageStatus] === rejectedApproval.role) {
        return 'rejected';
      }
      const approvalForStage = approvalHistory.find(
        (a) => a.decision === 'APPROVED' && roleForStage[stageStatus] === a.role
      );
      return approvalForStage ? 'done' : 'pending';
    }

    if (booking.status === 'CANCELLED') {
      const roleForStage: Record<string, string> = {
        PENDING_HOD: 'HOD',
        PENDING_PRINCIPAL: 'PRINCIPAL',
        PENDING_INCHARGE: 'VENUE_INCHARGE',
      };
      const approvalForStage = approvalHistory.find(
        (a) => a.decision === 'APPROVED' && roleForStage[stageStatus] === a.role
      );
      return approvalForStage ? 'done' : 'cancelled';
    }

    const currentIdx = stageOrder.indexOf(booking.status as any);
    const stepIdx = stageOrder.indexOf(stageStatus as any);
    if (booking.status === 'CONFIRMED') return 'done';
    if (stepIdx < currentIdx) return 'done';
    if (stepIdx === currentIdx) return 'current';
    return 'pending';
  };

  const stops: {
    key: string;
    title: string;
    subtitle: string;
    state: StopState;
    waitingOn?: string;
    approverName?: string;
    timestamp?: string;
    comment?: string;
  }[] = [
    {
      key: 'ORGANIZER',
      title: 'Organizer',
      subtitle: 'Submitted',
      state: 'done',
      approverName: organizer?.name || 'Organizer',
      timestamp: formatIST(booking.createdAt),
    },
    ...([
      {
        status: 'PENDING_HOD',
        title: 'HOD',
        role: 'HOD',
        waitingOn: `Waiting on HOD (${booking.department})`,
      },
      {
        status: 'PENDING_PRINCIPAL',
        title: 'Principal',
        role: 'PRINCIPAL',
        waitingOn: 'Waiting on Principal',
      },
      {
        status: 'PENDING_INCHARGE',
        title: 'Venue In-charge',
        role: 'VENUE_INCHARGE',
        waitingOn: 'Waiting on Venue In-charge',
      },
    ] as const).map((s) => {
      const approval = approvalHistory.find((a) => a.role === s.role);
      const state = getStageState(s.status);
      return {
        key: s.status,
        title: s.title,
        subtitle:
          state === 'done'
            ? 'Approved'
            : state === 'rejected'
            ? 'Rejected'
            : state === 'current'
            ? 'In Review'
            : state === 'cancelled'
            ? 'Halted'
            : 'Queued',
        state,
        waitingOn: state === 'current' ? s.waitingOn : undefined,
        approverName: approval ? (approval.approverId as any)?.name : undefined,
        timestamp: approval ? formatIST(approval.createdAt) : undefined,
        comment: approval?.comments || undefined,
      };
    }),
    {
      key: 'CONFIRMED',
      title: 'Confirmed',
      subtitle: booking.status === 'CONFIRMED' ? 'Ready for Event' : 'Final Stage',
      state: booking.status === 'CONFIRMED' ? 'done' : booking.status === 'CANCELLED' ? 'cancelled' : 'pending',
    },
  ];

  const dotStyles: Record<StopState, string> = {
    done: 'bg-emerald-700 text-white border-emerald-700',
    current: 'bg-amber-500 text-white border-amber-600 ring-4 ring-amber-200 motion-safe:animate-pulse',
    rejected: 'bg-red-700 text-white border-red-700 ring-4 ring-red-100',
    cancelled: 'bg-paper-200 text-ink-500 border-paper-300',
    pending: 'bg-white text-ink-400 border-paper-300',
  };

  return (
    <div className="space-y-5">
      {/* Horizontal on md+, Vertical on mobile */}
      <ol className="flex flex-col md:flex-row md:items-start gap-4 md:gap-0">
        {stops.map((stop, idx) => {
          const isLast = idx === stops.length - 1;
          return (
            <li key={stop.key} className="relative flex md:flex-col md:flex-1 gap-3.5 md:gap-2.5">
              {/* Connector line (vertical mobile / horizontal desktop) */}
              {!isLast && (
                <>
                  <span
                    aria-hidden="true"
                    className={`md:hidden absolute left-[17px] top-9 bottom-[-18px] w-0.5 ${
                      stop.state === 'done' ? 'bg-emerald-600' : 'bg-paper-300'
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    className={`hidden md:block absolute top-[17px] left-[calc(50%+18px)] right-[calc(-50%+18px)] h-0.5 ${
                      stop.state === 'done' ? 'bg-emerald-600' : 'bg-paper-300'
                    }`}
                  />
                </>
              )}

              {/* Stop circle */}
              <div className="md:w-full md:flex md:justify-center z-10 shrink-0">
                <div
                  className={`w-9 h-9 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all ${dotStyles[stop.state]}`}
                >
                  {stop.state === 'done'
                    ? '✓'
                    : stop.state === 'rejected'
                    ? '✗'
                    : stop.state === 'cancelled'
                    ? '—'
                    : idx + 1}
                </div>
              </div>

              {/* Stop details */}
              <div className="flex-1 md:text-center md:px-2 pb-2 md:pb-0 min-w-0">
                <p className="text-sm font-serif font-semibold text-ink-900">{stop.title}</p>
                <p
                  className={`text-xs font-semibold mt-0.5 ${
                    stop.state === 'done'
                      ? 'text-emerald-800'
                      : stop.state === 'current'
                      ? 'text-amber-800'
                      : stop.state === 'rejected'
                      ? 'text-red-800'
                      : 'text-ink-400'
                  }`}
                >
                  {stop.subtitle}
                </p>

                {stop.waitingOn && (
                  <p className="mt-1.5 inline-block px-2 py-0.5 rounded-md bg-amber-50 border border-amber-300 text-[11px] font-semibold text-amber-900">
                    {stop.waitingOn}
                  </p>
                )}

                {stop.approverName && (
                  <div className="mt-2 p-2.5 rounded-xl bg-paper-50 border border-paper-200 text-left md:text-center">
                    <p className="text-xs font-semibold text-ink-900 truncate">{stop.approverName}</p>
                    {stop.timestamp && (
                      <p className="text-[11px] text-ink-500 mt-0.5">{stop.timestamp}</p>
                    )}
                    {stop.comment && (
                      <p className="text-xs text-ink-700 mt-1 italic break-words">
                        “{stop.comment}”
                      </p>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {booking.status === 'REJECTED' && rejectedApproval && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-300 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-red-900">
              Request rejected at {rejectedApproval.role} stage by {(rejectedApproval.approverId as any)?.name || rejectedApproval.role}
            </p>
            <p className="text-sm text-red-800 mt-0.5">
              Reason: “{rejectedApproval.comments}”
            </p>
          </div>
          {canResubmit && (
            <Link to={`/bookings/new?resubmit=${booking._id}`} className="btn-primary text-xs">
              Resubmit Revised Request
            </Link>
          )}
        </div>
      )}

      {booking.status === 'CANCELLED' && (
        <div className="p-3.5 rounded-xl bg-paper-100 border border-paper-300 text-xs sm:text-sm text-ink-700">
          This request was cancelled by the organizer and its time slot has been released.
        </div>
      )}
    </div>
  );
}
