import React, { useCallback, useEffect, useState } from 'react';
import { Check, X } from '@phosphor-icons/react';
import { bookingsApi } from '../api/bookings.api';
import { Booking, Approval } from '../types';
import { DepartureBoard, DepartureRow } from '../components/transit/DepartureBoard';
import { Ticket } from '../components/transit/Ticket';
import { formatIST } from '../utils/dateHelpers';
import { STATUS_LABELS } from '../utils/statusHelpers';
import toast from 'react-hot-toast';

export function ApprovalsPage() {
  const [pending, setPending] = useState<Booking[]>([]);
  const [selected, setSelected] = useState<Booking | null>(null);
  const [history, setHistory] = useState<Approval[]>([]);
  const [comment, setComment] = useState('');
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [stamped, setStamped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    bookingsApi
      .pending()
      .then((res) => {
        const sorted = [...res.data].sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
        setPending(sorted);
        setSelected(sorted[0] || null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!selected) return;
    setRejectOpen(false);
    setRejectReason('');
    setComment('');
    setStamped(false);
    bookingsApi.get(selected._id).then((r) => setHistory(r.data.approvalHistory));
  }, [selected?._id]);

  const handleApprove = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await bookingsApi.approve(selected._id, comment.trim());
      setStamped(true);
      toast.success(`Approved ${selected.eventName}.`);
      setTimeout(() => load(), 600);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Approval failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    if (!selected) return;
    if (rejectReason.trim().length < 5) {
      toast.error('Enter a rejection reason of at least 5 characters.');
      return;
    }
    setBusy(true);
    try {
      await bookingsApi.reject(selected._id, rejectReason.trim());
      toast.success(`Rejected ${selected.eventName}.`);
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Rejection failed.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="h-64 rounded-3xl bg-surface border border-edge animate-pulse" />;
  }

  const rows: DepartureRow[] = pending.map((b) => ({
    id: b._id,
    venueName: typeof b.venueId === 'object' ? b.venueId.name : 'Venue',
    subtitle: `${b.eventName} · ${b.department}`,
    time: formatIST(b.startDateTime),
    statusLabel: STATUS_LABELS[b.status],
    tone: 'Pending',
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-semibold text-ink">Pending approvals</h1>

      {pending.length === 0 ? (
        <div className="transit-card p-8 text-center space-y-2">
          <p className="text-base font-semibold text-ink">No pending requests</p>
          <p className="text-sm text-muted">Requests waiting at your stage will appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5">
            <DepartureBoard
              title="Queue (oldest first)"
              rows={rows}
              selectedId={selected?._id}
              onSelectRow={(row) => {
                const found = pending.find((p) => p._id === row.id) || null;
                setSelected(found);
              }}
            />
          </div>

          {selected && (
            <aside className="fixed inset-0 z-50 bg-paper p-4 overflow-y-auto lg:static lg:z-auto lg:p-0 lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between lg:hidden">
                <span className="text-sm font-semibold text-ink">Request details</span>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close panel"
                  className="w-8 h-8 rounded-lg bg-surface border border-edge inline-flex items-center justify-center text-ink"
                >
                  <X size={16} weight="bold" />
                </button>
              </div>

              <Ticket
                venueName={typeof selected.venueId === 'object' ? selected.venueId.name : 'Venue'}
                eventName={selected.eventName}
                dateLabel={formatIST(selected.startDateTime).slice(0, 11)}
                timeLabel={`${formatIST(selected.startDateTime)} to ${formatIST(selected.endDateTime)}`}
                statusLabel={stamped ? 'Approved' : STATUS_LABELS[selected.status]}
                statusTone={stamped ? 'Confirmed' : 'Pending'}
              >
                <p className="text-sm text-muted">{selected.description}</p>

                {history.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-edge">
                    <p className="font-mono text-xs text-muted uppercase">Earlier decisions</p>
                    {history.map((h) => (
                      <div key={h._id} className="bg-surface border border-edge rounded-lg p-2.5 text-xs">
                        <span className="font-semibold text-ink">{h.role.replace('_', ' ')}: </span>
                        <span className="text-muted">{h.comments || h.decision}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-edge space-y-3">
                  {!rejectOpen ? (
                    <>
                      <textarea
                        rows={2}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Optional comment"
                        className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleApprove}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0] text-sm font-semibold"
                        >
                          <Check size={16} weight="bold" aria-hidden="true" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setRejectOpen(true)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA] text-sm font-semibold"
                        >
                          <X size={16} weight="bold" aria-hidden="true" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-3">
                      <textarea
                        rows={3}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Enter rejection reason (minimum 5 characters)"
                        className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleReject}
                          className="px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-sm font-semibold"
                        >
                          Confirm rejection
                        </button>
                        <button type="button" onClick={() => setRejectOpen(false)} className="btn-secondary">
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </Ticket>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
