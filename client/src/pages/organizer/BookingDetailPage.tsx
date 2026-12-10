import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { bookingsApi } from '../../api/bookings.api';
import { Booking, Approval } from '../../types';
import { StatusBadge } from '../../components/ui/Badge';
import { StatusTimeline } from '../../components/booking/StatusTimeline';
import { SkeletonBox } from '../../components/ui/Spinner';
import { formatIST } from '../../utils/dateHelpers';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [history, setHistory] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBooking = () => {
    if (!id) return;
    setLoading(true);
    bookingsApi
      .get(id)
      .then((res) => {
        setBooking(res.data.booking);
        setHistory(res.data.approvalHistory);
      })
      .catch((err) => toast.error(err.response?.data?.message || 'Booking not found'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBooking();
  }, [id]);

  const handleCancel = async () => {
    if (!booking || !confirm('Cancel this booking? Its slot will be released.')) return;
    try {
      await bookingsApi.cancel(booking._id);
      toast.success('Booking cancelled');
      fetchBooking();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Cancel failed');
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <SkeletonBox className="h-52" />
        <SkeletonBox className="h-44" />
      </div>
    );
  }
  if (!booking) return <div className="text-center py-20 text-ink-500">Booking not found</div>;

  const venue = typeof booking.venueId === 'object' ? booking.venueId : null;
  const organizer = typeof booking.organizerId === 'object' ? booking.organizerId : null;
  const isOrganizer = user?._id === organizer?._id || user?._id === booking.organizerId;
  const canCancel =
    isOrganizer && ['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE'].includes(booking.status);

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="text-ink-500 hover:text-ink-900 text-sm font-semibold"
      >
        ← Back
      </button>

      {/* Dossier Header Card */}
      <div className="card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-widest text-crest-600 font-semibold">
              {booking.eventType} · {booking.department}
            </p>
            <h1 className="page-title mt-0.5">{booking.eventName}</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={booking.status} />
            {canCancel && (
              <button type="button" onClick={handleCancel} className="btn-danger text-xs py-2 px-3.5">
                Cancel Booking
              </button>
            )}
            {isOrganizer && booking.status === 'REJECTED' && (
              <Link to={`/bookings/new?resubmit=${booking._id}`} className="btn-primary text-xs py-2 px-3.5">
                Resubmit Revised Request
              </Link>
            )}
          </div>
        </div>

        {booking.previousBookingId && (
          <div className="text-xs text-ink-500 bg-paper-50 border border-paper-200 rounded-lg px-3 py-2 inline-block">
            Revised resubmission of{' '}
            <Link to={`/bookings/${booking.previousBookingId}`} className="text-crest-700 font-semibold hover:underline">
              previous rejected booking
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="card-inset p-3.5">
            <p className="label mb-0.5">Venue</p>
            <p className="text-sm font-semibold text-ink-900">{venue ? (venue as any).name : '—'}</p>
            {venue && <p className="text-xs text-ink-500">{(venue as any).location}</p>}
          </div>
          <div className="card-inset p-3.5">
            <p className="label mb-0.5">Organizer</p>
            <p className="text-sm font-semibold text-ink-900">{organizer ? (organizer as any).name : '—'}</p>
            {organizer && <p className="text-xs text-ink-500">{(organizer as any).email}</p>}
          </div>
          <div className="card-inset p-3.5">
            <p className="label mb-0.5">Attendance</p>
            <p className="text-sm font-semibold text-ink-900">{booking.expectedParticipants} participants</p>
            <p className="text-xs text-ink-500">Submitted {formatIST(booking.createdAt)}</p>
          </div>
          <div className="card-inset p-3.5 sm:col-span-2 lg:col-span-3 flex flex-wrap gap-6">
            <div>
              <p className="label mb-0.5">Start (IST)</p>
              <p className="text-sm font-mono font-semibold text-ink-900">{formatIST(booking.startDateTime)}</p>
            </div>
            <div>
              <p className="label mb-0.5">End (IST)</p>
              <p className="text-sm font-mono font-semibold text-ink-900">{formatIST(booking.endDateTime)}</p>
            </div>
          </div>
        </div>

        {booking.description && (
          <div>
            <p className="label">Description</p>
            <p className="text-sm text-ink-700 leading-relaxed">{booking.description}</p>
          </div>
        )}

        {booking.facilitiesRequired.length > 0 && (
          <div>
            <p className="label">Facilities Required</p>
            <div className="flex flex-wrap gap-1.5">
              {booking.facilitiesRequired.map((f) => (
                <span key={f} className="px-2.5 py-1 bg-paper-50 border border-paper-200 rounded-md text-xs font-medium text-ink-800">
                  {f}
                </span>
              ))}
            </div>
          </div>
        )}

        {booking.specialRequirements && (
          <div>
            <p className="label">Special Requirements</p>
            <p className="text-sm text-ink-700">{booking.specialRequirements}</p>
          </div>
        )}
      </div>

      {/* Signature Feature 3: Approval Journey Tracker */}
      <div className="card p-6">
        <div className="mb-6">
          <p className="text-[11px] font-mono uppercase tracking-widest text-crest-600 font-semibold">
            Sequential Sign-Off Route
          </p>
          <h2 className="section-title text-xl mt-0.5">Approval Journey Tracker</h2>
        </div>
        <StatusTimeline
          booking={booking}
          approvalHistory={history}
          canResubmit={isOrganizer}
        />
      </div>
    </div>
  );
}
