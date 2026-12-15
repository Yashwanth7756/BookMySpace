import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../../api/bookings.api';
import { venuesApi } from '../../api/venues.api';
import { Booking, Approval, Venue } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/ui/Badge';
import { CardSkeletonGrid } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { OnboardingBanner } from '../../components/ui/OnboardingBanner';
import { CampusMap } from '../../components/venue/CampusMap';
import { formatIST } from '../../utils/dateHelpers';
import toast from 'react-hot-toast';

const ROLE_META: Record<string, { title: string; subtitle: string }> = {
  HOD: {
    title: 'HOD Approval Desk',
    subtitle: 'Stage 1 · Review event requests from your department',
  },
  PRINCIPAL: {
    title: 'Principal Approval Desk',
    subtitle: 'Stage 2 · Review HOD-approved requests across all departments',
  },
  VENUE_INCHARGE: {
    title: 'Venue In-charge Desk',
    subtitle: 'Stage 3 · Final venue readiness verification for your assigned halls',
  },
};

export function ApproverDashboard({ showMap = false }: { showMap?: boolean }) {
  const { user } = useAuth();
  const [tab, setTab] = useState<'pending' | 'history'>('pending');
  const [pending, setPending] = useState<Booking[]>([]);
  const [history, setHistory] = useState<Approval[]>([]);
  const [venuesMap, setVenuesMap] = useState<Record<string, Venue>>({});
  const [loading, setLoading] = useState(true);

  const [focusedIdx, setFocusedIdx] = useState(0);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [approveCommentById, setApproveCommentById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(() => {
    setLoading(true);
    Promise.all([bookingsApi.pending(), bookingsApi.approverHistory(), venuesApi.list()])
      .then(([pRes, hRes, vRes]) => {
        setPending(pRes.data);
        setHistory(hRes.data);
        setVenuesMap(Object.fromEntries(vRes.data.map((v) => [v._id, v])));
        setFocusedIdx(0);
      })
      .catch(() => toast.error('Failed to load approvals'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApprove = useCallback(
    async (booking: Booking) => {
      setBusyId(booking._id);
      try {
        const comment = (approveCommentById[booking._id] || '').trim();
        await bookingsApi.approve(booking._id, comment);
        toast.success(`Approved "${booking.eventName}"`);
        setRejectingId(null);
        loadData();
      } catch (err: any) {
        toast.error(err.response?.data?.message || 'Approval failed');
      } finally {
        setBusyId(null);
      }
    },
    [approveCommentById, loadData]
  );

  const handleRejectSubmit = async (e: React.FormEvent, booking: Booking) => {
    e.preventDefault();
    if (rejectReason.trim().length < 5) {
      toast.error('Rejection reason must be at least 5 characters');
      return;
    }
    setBusyId(booking._id);
    try {
      await bookingsApi.reject(booking._id, rejectReason.trim());
      toast.success(`Rejected "${booking.eventName}"`);
      setRejectingId(null);
      setRejectReason('');
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Rejection failed');
    } finally {
      setBusyId(null);
    }
  };

  // Keyboard shortcuts on Pending tab: Arrow keys navigate, A approves, R opens reject box
  useEffect(() => {
    if (tab !== 'pending' || pending.length === 0) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        setFocusedIdx((i) => Math.min(pending.length - 1, i + 1));
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setFocusedIdx((i) => Math.max(0, i - 1));
      } else if ((e.key === 'a' || e.key === 'A') && !busyId) {
        e.preventDefault();
        const card = pending[focusedIdx];
        if (card) handleApprove(card);
      } else if ((e.key === 'r' || e.key === 'R') && !busyId) {
        e.preventDefault();
        const card = pending[focusedIdx];
        if (card) {
          setRejectingId(card._id);
          setRejectReason('');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab, pending, focusedIdx, busyId, handleApprove]);

  const meta = ROLE_META[user?.role || ''] || {
    title: 'Approvals Desk',
    subtitle: 'Review pending venue booking requests',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <OnboardingBanner user={user} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-widest text-crest-600 font-semibold">
            {user?.department ? `${user.department} · ` : ''}{user?.role}
          </p>
          <h1 className="page-title mt-0.5">{meta.title}</h1>
          <p className="text-ink-500 text-sm mt-1">{meta.subtitle}</p>
        </div>

        <div className="flex items-center gap-1 bg-white border border-paper-200 rounded-xl p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setTab('pending')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'pending' ? 'bg-crest-600 text-white' : 'text-ink-700 hover:bg-paper-100'
            }`}
          >
            Pending ({pending.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'history' ? 'bg-crest-600 text-white' : 'text-ink-700 hover:bg-paper-100'
            }`}
          >
            My History ({history.length})
          </button>
        </div>
      </div>

      {tab === 'pending' && pending.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-500 bg-paper-100/80 border border-paper-200 rounded-xl px-3.5 py-2">
          <span>
            Keyboard shortcuts: <kbd className="px-1.5 py-0.5 bg-white border border-paper-300 rounded font-mono text-[11px]">↑</kbd>{' '}
            <kbd className="px-1.5 py-0.5 bg-white border border-paper-300 rounded font-mono text-[11px]">↓</kbd> select card ·{' '}
            <kbd className="px-1.5 py-0.5 bg-white border border-paper-300 rounded font-mono text-[11px]">A</kbd> approve ·{' '}
            <kbd className="px-1.5 py-0.5 bg-white border border-paper-300 rounded font-mono text-[11px]">R</kbd> reject
          </span>
          <span className="font-mono">Card {focusedIdx + 1} of {pending.length}</span>
        </div>
      )}

      {loading ? (
        <CardSkeletonGrid count={2} />
      ) : tab === 'pending' ? (
        pending.length === 0 ? (
          <EmptyState
            icon="✨"
            title="Desk is clear"
            description="No pending booking requests require your signature right now."
          />
        ) : (
          <div className="space-y-4">
            {pending.map((b, idx) => {
              const venueRef = typeof b.venueId === 'object' ? b.venueId : null;
              const fullVenue = venueRef ? venuesMap[venueRef._id] : venuesMap[b.venueId as string];
              const capacity = fullVenue?.capacity || 0;
              const fitPct = capacity > 0 ? Math.min(100, Math.round((b.expectedParticipants / capacity) * 100)) : 0;
              const fitBarColor =
                fitPct > 90 ? 'bg-amber-600' : fitPct >= 50 ? 'bg-emerald-600' : 'bg-sky-700';

              const organizer = typeof b.organizerId === 'object' ? b.organizerId : null;
              const isFocused = idx === focusedIdx;
              const isRejectOpen = rejectingId === b._id;
              const isBusy = busyId === b._id;

              return (
                <article
                  key={b._id}
                  onClick={() => setFocusedIdx(idx)}
                  className={`card p-5 sm:p-6 space-y-4 transition-all ${
                    isFocused ? 'ring-2 ring-crest-600 border-crest-600 shadow-paper-lg' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/bookings/${b._id}`}
                          className="text-xl font-serif font-semibold text-ink-900 hover:text-crest-600 transition-colors"
                        >
                          {b.eventName}
                        </Link>
                        <StatusBadge status={b.status} />
                      </div>
                      <p className="text-sm text-ink-700 font-medium">
                        {venueRef?.name || fullVenue?.name || 'Venue'} · {b.eventType}
                      </p>
                      <p className="text-xs text-ink-500">
                        Requested by <span className="font-semibold text-ink-900">{organizer?.name || 'Organizer'}</span> ({b.department})
                      </p>
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <p className="text-[11px] uppercase tracking-wider text-ink-400 font-semibold">Schedule (IST)</p>
                      <p className="text-xs sm:text-sm font-mono font-semibold text-ink-900 mt-0.5">
                        {formatIST(b.startDateTime)}
                      </p>
                      <p className="text-xs font-mono text-ink-500">to {formatIST(b.endDateTime)}</p>
                    </div>
                  </div>

                  {b.description && (
                    <p className="text-sm text-ink-700 bg-paper-50 border border-paper-200 rounded-xl p-3.5 leading-relaxed">
                      {b.description}
                    </p>
                  )}

                  {/* Capacity-fit bar */}
                  <div className="card-inset p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink-700">Capacity Fit</span>
                      <span className="font-mono font-semibold text-ink-900">
                        {b.expectedParticipants} / {capacity || '?'} seats{capacity ? ` (${fitPct}%)` : ''}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-paper-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${fitBarColor}`}
                        style={{ width: `${capacity ? fitPct : 40}%` }}
                      />
                    </div>
                  </div>

                  {/* Optional approval note + big Approve / Reject buttons */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                    <input
                      type="text"
                      className="input flex-1 text-xs py-2.5"
                      placeholder="Optional approval comment..."
                      value={approveCommentById[b._id] || ''}
                      onChange={(e) =>
                        setApproveCommentById((prev) => ({ ...prev, [b._id]: e.target.value }))
                      }
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <Link to={`/bookings/${b._id}`} className="btn-secondary py-2.5 px-3 text-xs">
                        Journey
                      </Link>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApprove(b)}
                        className="btn-success py-2.5 px-5"
                      >
                        {isBusy && !isRejectOpen ? 'Saving...' : '✓ Approve'}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectingId(isRejectOpen ? null : b._id);
                          setRejectReason('');
                        }}
                        className="btn-danger py-2.5 px-5"
                      >
                        ✗ Reject
                      </button>
                    </div>
                  </div>

                  {/* Inline rejection reason box */}
                  {isRejectOpen && (
                    <form
                      onSubmit={(e) => handleRejectSubmit(e, b)}
                      className="p-4 rounded-xl bg-red-50 border border-red-300 space-y-3 animate-slide-up"
                    >
                      <div className="flex items-center justify-between">
                        <label htmlFor={`reject-${b._id}`} className="text-xs font-semibold uppercase tracking-wider text-red-900">
                          Rejection Reason (required, min 5 characters)
                        </label>
                        <span className="text-[11px] font-mono text-red-800">
                          {rejectReason.trim().length}/5+
                        </span>
                      </div>
                      <textarea
                        id={`reject-${b._id}`}
                        required
                        minLength={5}
                        rows={2}
                        autoFocus
                        className="input border-red-300 focus:border-red-600"
                        placeholder="Explain clearly why this booking cannot be approved so the organizer can revise and resubmit..."
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setRejectingId(null)}
                          className="btn-secondary text-xs py-2"
                        >
                          Cancel
                        </button>
                        <button type="submit" disabled={isBusy} className="btn-danger text-xs py-2">
                          {isBusy ? 'Rejecting...' : 'Confirm Rejection'}
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : history.length === 0 ? (
        <EmptyState
          icon="📜"
          title="No approval history yet"
          description="Decisions you sign off on will be permanently logged here."
        />
      ) : (
        <div className="space-y-3">
          {history.map((item) => {
            const b = typeof item.bookingId === 'object' ? item.bookingId : null;
            const venue = b && typeof b.venueId === 'object' ? b.venueId : null;
            return (
              <div key={item._id} className="card p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {b ? (
                      <Link to={`/bookings/${b._id}`} className="font-serif font-semibold text-ink-900 hover:text-crest-600">
                        {b.eventName}
                      </Link>
                    ) : (
                      <span className="font-serif font-semibold text-ink-900">Booking</span>
                    )}
                    <span
                      className={`badge ${
                        item.decision === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                          : 'bg-red-50 text-red-800 border-red-300'
                      }`}
                    >
                      {item.decision}
                    </span>
                    {b && <StatusBadge status={b.status} />}
                  </div>
                  <p className="text-xs text-ink-500 mt-1">
                    {venue?.name ? `${venue.name} · ` : ''}
                    {b ? `${b.department} · ` : ''}
                    Decided {formatIST(item.createdAt)}
                  </p>
                  {item.comments && (
                    <p className="text-xs text-ink-700 italic mt-1">“{item.comments}”</p>
                  )}
                </div>
                {b && (
                  <Link to={`/bookings/${b._id}`} className="btn-secondary text-xs px-3 py-2">
                    View Journey
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showMap && <CampusMap />}
    </div>
  );
}
