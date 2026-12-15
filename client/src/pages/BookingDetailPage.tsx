import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react';
import { bookingsApi } from '../api/bookings.api';
import { Booking, Approval } from '../types';
import { Ticket } from '../components/transit/Ticket';
import { RouteLine, RouteStation } from '../components/transit/RouteLine';
import { formatIST } from '../utils/dateHelpers';
import { STATUS_LABELS } from '../utils/statusHelpers';
import { getTransitLine, TransitStatusTone } from '../utils/transitLines';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

function toTone(status: Booking['status']): TransitStatusTone {
  if (status === 'CONFIRMED') return 'Confirmed';
  if (status === 'REJECTED') return 'Rejected';
  if (status === 'CANCELLED') return 'Cancelled';
  return 'Pending';
}

export function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [history, setHistory] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const load = () => {
    if (!id) return;
    setLoading(true);
    bookingsApi
      .get(id)
      .then((res) => {
        setBooking(res.data.booking);
        setHistory(res.data.approvalHistory);
      })
      .catch(() => toast.error('Booking not found'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleCancel = async () => {
    if (!booking) return;
    setCancelling(true);
    try {
      await bookingsApi.cancel(booking._id);
      toast.success('Booking cancelled. The slot is now released.');
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Cancel failed.');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return <div className="h-64 rounded-3xl bg-surface border border-edge animate-pulse" />;
  }
  if (!booking) {
    return <div className="transit-card p-8 text-center text-muted">Booking not found.</div>;
  }

  const venueName = typeof booking.venueId === 'object' ? booking.venueId.name : 'Venue';
  const line = getTransitLine(venueName);
  const organizerId = typeof booking.organizerId === 'object' ? booking.organizerId._id : booking.organizerId;
  const isOwner = user?.role === 'ORGANIZER' && user._id === organizerId;
  const canCancel = isOwner && ['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE'].includes(booking.status);
  const canResubmit = isOwner && booking.status === 'REJECTED';
  const rejected = history.find((h) => h.decision === 'REJECTED');

  const stationMeta: Partial<Record<RouteStation['key'], string>> = {};
  history.forEach((h) => {
    const name = typeof h.approverId === 'object' ? h.approverId.name : h.role;
    if (h.role === 'HOD') stationMeta.HOD = name;
    if (h.role === 'PRINCIPAL') stationMeta.PRINCIPAL = name;
    if (h.role === 'VENUE_INCHARGE') stationMeta.VENUE_INCHARGE = name;
  });

  return (
    <div className="max-w-4xl space-y-6">
      <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
        <ArrowLeft size={14} weight="bold" aria-hidden="true" />
        <span>Back</span>
      </button>

      <Ticket
        venueName={venueName}
        eventName={booking.eventName}
        dateLabel={formatIST(booking.startDateTime).slice(0, 11)}
        timeLabel={`${formatIST(booking.startDateTime)} to ${formatIST(booking.endDateTime)}`}
        statusLabel={STATUS_LABELS[booking.status]}
        statusTone={toTone(booking.status)}
      >
        <p className="text-sm text-muted">{booking.description}</p>
        {(canCancel || canResubmit) && (
          <div className="flex flex-wrap gap-3 pt-2">
            {canResubmit && (
              <Link
                to={`/bookings/new?venueId=${typeof booking.venueId === 'object' ? booking.venueId._id : booking.venueId}`}
                className="btn-primary"
              >
                Resubmit request
              </Link>
            )}
            {canCancel && (
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancel}
                className="px-4 py-2 rounded-lg bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-sm font-semibold"
              >
                {cancelling ? 'Cancelling...' : 'Cancel booking'}
              </button>
            )}
          </div>
        )}
      </Ticket>

      <section className="transit-card p-6 space-y-6">
        <h2 className="text-lg font-semibold text-ink">Approval route</h2>
        <RouteLine
          status={booking.status}
          lineColor={line.hex}
          rejectedAtStage={
            rejected?.role === 'HOD' || rejected?.role === 'PRINCIPAL' || rejected?.role === 'VENUE_INCHARGE'
              ? rejected.role
              : undefined
          }
          rejectionReason={rejected?.comments}
          stationMeta={stationMeta}
        />

        <div className="space-y-2 pt-2 border-t border-edge">
          <p className="font-mono text-xs uppercase tracking-wider text-muted">Decision log</p>
          {history.length === 0 ? (
            <p className="text-sm text-muted">Waiting for HOD review.</p>
          ) : (
            history.map((h) => {
              const name = typeof h.approverId === 'object' ? h.approverId.name : h.role;
              return (
                <div key={h._id} className="bg-surface border border-edge rounded-xl p-3 flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {name} ({h.role.replace('_', ' ')}) · {h.decision}
                    </p>
                    {h.comments && <p className="text-sm text-muted mt-0.5">{h.comments}</p>}
                  </div>
                  <span className="font-mono text-xs text-muted">{formatIST(h.createdAt)}</span>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
