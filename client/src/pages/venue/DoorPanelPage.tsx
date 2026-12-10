import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { venuesApi } from '../../api/venues.api';
import { Venue, Booking } from '../../types';
import { formatTimeIST, getTodayIST } from '../../utils/dateHelpers';
import { computeLiveVenueStatus } from '../../utils/availabilityHelpers';
import { generateQrSvgData } from '../../utils/qrSvg';
import { StatusBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Spinner } from '../../components/ui/Spinner';
import toast from 'react-hot-toast';

export function DoorPanelPage() {
  const { venueId } = useParams<{ venueId: string }>();
  const [venue, setVenue] = useState<Venue | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [nowClock, setNowClock] = useState<string>('');
  const [qrOpen, setQrOpen] = useState(false);

  const loadPanel = useCallback(() => {
    if (!venueId) return;
    const today = getTodayIST();
    Promise.all([venuesApi.get(venueId), venuesApi.availability(venueId, today)])
      .then(([vRes, aRes]) => {
        setVenue(vRes.data);
        setBookings(
          [...aRes.data].sort(
            (a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime()
          )
        );
        setLastUpdated(
          new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
        );
      })
      .catch(() => toast.error('Could not load door panel'))
      .finally(() => setLoading(false));
  }, [venueId]);

  useEffect(() => {
    loadPanel();
    const poll = setInterval(loadPanel, 30000);
    return () => clearInterval(poll);
  }, [loadPanel]);

  useEffect(() => {
    const updateClock = () => {
      setNowClock(
        new Date().toLocaleTimeString('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 15000);
    return () => clearInterval(timer);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-paper-50 flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!venue) {
    return (
      <div className="min-h-screen bg-paper-50 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h1 className="page-title">Venue Not Found</h1>
        <Link to="/venues" className="btn-primary">Back to Campus Venues</Link>
      </div>
    );
  }

  const live = computeLiveVenueStatus(venue, bookings);
  const now = new Date();
  const upcomingThree = bookings.filter((b) => new Date(b.endDateTime) > now).slice(0, 3);

  const bannerStyles =
    live.state === 'FREE'
      ? {
          wrap: 'bg-emerald-700 text-white border-emerald-800',
          headline: 'Free Now',
          sub: `Next scheduled check · ${live.nextFreeSlot}`,
        }
      : live.state === 'BOOKED'
      ? {
          wrap: 'bg-sky-800 text-white border-sky-900',
          headline: `In Use Until ${formatTimeIST(live.currentBooking!.endDateTime)}`,
          sub: live.currentBooking!.eventName,
        }
      : live.state === 'PENDING'
      ? {
          wrap: 'bg-amber-600 text-white border-amber-700',
          headline: `Pending Approval Until ${formatTimeIST(live.currentBooking!.endDateTime)}`,
          sub: live.currentBooking!.eventName,
        }
      : {
          wrap: 'bg-ink-900 text-paper-50 border-ink-900',
          headline: live.state === 'INACTIVE' ? 'Venue Inactive' : 'Closed Outside Hours',
          sub: `Operating hours ${venue.operatingHours.open}–${venue.operatingHours.close} IST`,
        };

  const panelUrl = typeof window !== 'undefined' ? window.location.href : '';
  const qr = qrOpen ? generateQrSvgData(panelUrl) : null;

  return (
    <div className="min-h-screen bg-paper-50 text-ink-900 p-4 sm:p-8 flex flex-col justify-between">
      <div className="max-w-5xl w-full mx-auto space-y-6">
        {/* Top Kiosk Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-crest-600 flex items-center justify-center text-brass-100 font-serif font-bold">
              B
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-crest-600 font-semibold">
                Door Display · {venue.location}
              </p>
              <h1 className="text-2xl sm:text-4xl font-serif font-bold text-ink-900">
                {venue.name}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-white border border-paper-200 font-mono text-sm font-semibold text-ink-900">
              {nowClock} IST
            </span>
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="btn-secondary text-xs py-2"
            >
              Show QR link
            </button>
            <Link to={`/venues/${venue._id}`} className="btn-primary text-xs py-2">
              Open Schedule
            </Link>
          </div>
        </div>

        {/* Hero Status Display */}
        <div className={`rounded-3xl border-2 p-6 sm:p-10 shadow-paper-lg ${bannerStyles.wrap}`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-mono uppercase tracking-widest opacity-85">
                Live Room Status · Capacity {venue.capacity} seats
              </p>
              <h2 className="text-4xl sm:text-6xl font-serif font-bold text-white leading-none">
                {bannerStyles.headline}
              </h2>
              <p className="text-base sm:text-xl opacity-95 font-medium pt-1">
                {bannerStyles.sub}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs uppercase tracking-wider opacity-80">Operating Hours</p>
              <p className="text-lg font-mono font-semibold">
                {venue.operatingHours.open} – {venue.operatingHours.close} IST
              </p>
            </div>
          </div>
        </div>

        {/* Next 3 Events Today */}
        <div className="card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="section-title text-xl">Next Events Today ({getTodayIST()})</h3>
            <button
              type="button"
              onClick={loadPanel}
              className="text-xs font-semibold text-crest-700 hover:underline"
            >
              Refresh now
            </button>
          </div>

          {upcomingThree.length === 0 ? (
            <div className="card-inset p-6 text-center text-sm text-ink-500">
              No upcoming events scheduled for the rest of today.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {upcomingThree.map((b) => {
                const org = typeof b.organizerId === 'object' ? b.organizerId : null;
                return (
                  <div
                    key={b._id}
                    className="rounded-2xl border border-paper-200 bg-paper-50 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-crest-700">
                          {formatTimeIST(b.startDateTime)} – {formatTimeIST(b.endDateTime)}
                        </span>
                        <StatusBadge status={b.status} />
                      </div>
                      <h4 className="font-serif font-semibold text-base text-ink-900 mt-2">
                        {b.eventName}
                      </h4>
                    </div>
                    <p className="text-xs text-ink-500">
                      {org?.name ? `${org.name} · ` : ''}
                      {org?.department || ''}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer auto-refresh indicator */}
      <div className="max-w-5xl w-full mx-auto pt-6 flex flex-wrap items-center justify-between text-xs text-ink-400 gap-2">
        <span>Auto-refreshes every 30 seconds · BookMySpace Door Panel</span>
        <span className="font-mono">Last synced: {lastUpdated || '—'} IST</span>
      </div>

      {/* Pure SVG QR Link Modal */}
      <Modal open={qrOpen} onClose={() => setQrOpen(false)} title={`Door Panel QR · ${venue.name}`} size="sm">
        <div className="flex flex-col items-center text-center space-y-4">
          {qr && (
            <div className="p-4 bg-white border border-paper-300 rounded-2xl shadow-paper">
              <svg
                viewBox={`-4 -4 ${qr.size + 8} ${qr.size + 8}`}
                className="w-52 h-52"
                role="img"
                aria-label={`QR code for ${panelUrl}`}
              >
                <rect x="-4" y="-4" width={qr.size + 8} height={qr.size + 8} fill="#FFFFFF" />
                <path d={qr.pathData} fill="#1B1A1E" />
              </svg>
            </div>
          )}
          <p className="text-xs text-ink-500 break-all font-mono bg-paper-100 px-3 py-2 rounded-lg w-full">
            {panelUrl}
          </p>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(panelUrl);
              toast.success('Door panel link copied');
            }}
            className="btn-primary w-full text-xs"
          >
            Copy Link
          </button>
        </div>
      </Modal>
    </div>
  );
}
