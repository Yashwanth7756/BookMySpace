import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { venuesApi } from '../../api/venues.api';
import { bookingsApi } from '../../api/bookings.api';
import { Venue, Booking } from '../../types';
import { AvailabilityGrid } from '../../components/venue/AvailabilityGrid';
import { SkeletonBox } from '../../components/ui/Spinner';
import { getTodayIST } from '../../utils/dateHelpers';
import toast from 'react-hot-toast';

function toISTDateAndTime(isoStr: string): { date: string; time: string } {
  const ist = new Date(new Date(isoStr).getTime() + 5.5 * 60 * 60 * 1000);
  const s = ist.toISOString();
  return { date: s.slice(0, 10), time: s.slice(11, 16) };
}

const EVENT_TYPES = ['Academic', 'Technical', 'Cultural', 'Workshop', 'Seminar', 'Sports', 'Meeting', 'Other'];

export function CreateBookingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialVenueId = searchParams.get('venueId') || '';
  const initialDate = searchParams.get('date') || getTodayIST();
  const initialStart = searchParams.get('start') || '10:00';
  const initialEnd = searchParams.get('end') || '12:00';
  const resubmitId = searchParams.get('resubmit') || '';

  const [venues, setVenues] = useState<Venue[]>([]);
  const [loadingVenues, setLoadingVenues] = useState(true);
  const [availability, setAvailability] = useState<Booking[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [venueId, setVenueId] = useState(initialVenueId);
  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState(initialStart);
  const [endTime, setEndTime] = useState(initialEnd);
  const [eventName, setEventName] = useState('');
  const [eventType, setEventType] = useState('Academic');
  const [description, setDescription] = useState('');
  const [expectedParticipants, setExpectedParticipants] = useState<number>(50);
  const [facilitiesRequired, setFacilitiesRequired] = useState<string[]>([]);
  const [specialRequirements, setSpecialRequirements] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    venuesApi
      .list()
      .then((res) => {
        const active = res.data.filter((v) => v.isActive);
        setVenues(active);
        if (!initialVenueId && !resubmitId && active.length > 0) {
          setVenueId(active[0]._id);
        }
      })
      .catch(() => toast.error('Failed to load venues'))
      .finally(() => setLoadingVenues(false));
  }, [initialVenueId, resubmitId]);

  useEffect(() => {
    if (!resubmitId) return;
    bookingsApi
      .get(resubmitId)
      .then((res) => {
        const b = res.data.booking;
        const vId = typeof b.venueId === 'object' ? b.venueId._id : b.venueId;
        setVenueId(vId);
        const s = toISTDateAndTime(b.startDateTime);
        const e = toISTDateAndTime(b.endDateTime);
        setDate(s.date);
        setStartTime(s.time);
        setEndTime(e.time);
        setEventName(b.eventName);
        setEventType(b.eventType);
        setDescription(b.description);
        setExpectedParticipants(b.expectedParticipants);
        setFacilitiesRequired(b.facilitiesRequired || []);
        setSpecialRequirements(b.specialRequirements || '');
      })
      .catch(() => toast.error('Could not load previous booking details'));
  }, [resubmitId]);

  useEffect(() => {
    if (!venueId || !date) return;
    setLoadingSlots(true);
    venuesApi
      .availability(venueId, date)
      .then((res) => setAvailability(res.data))
      .catch(() => setAvailability([]))
      .finally(() => setLoadingSlots(false));
  }, [venueId, date]);

  const selectedVenue = venues.find((v) => v._id === venueId) || null;

  const toggleFacility = (facility: string) => {
    setFacilitiesRequired((prev) =>
      prev.includes(facility) ? prev.filter((f) => f !== facility) : [...prev, facility]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!venueId) {
      setErrorMsg('Please select a venue');
      return;
    }
    if (endTime <= startTime) {
      setErrorMsg('End time must be after start time');
      return;
    }
    if (selectedVenue && expectedParticipants > selectedVenue.capacity) {
      setErrorMsg(
        `Expected participants (${expectedParticipants}) exceeds venue capacity (${selectedVenue.capacity})`
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await bookingsApi.create({
        eventName: eventName.trim(),
        eventType,
        description: description.trim(),
        venueId,
        startDateTime: `${date}T${startTime}:00+05:30`,
        endDateTime: `${date}T${endTime}:00+05:30`,
        expectedParticipants: Number(expectedParticipants),
        facilitiesRequired,
        specialRequirements: specialRequirements.trim(),
        ...(resubmitId ? { previousBookingId: resubmitId } : {}),
      });
      toast.success('Booking request submitted to HOD!');
      navigate(`/bookings/${res.data._id}`);
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        'Could not create booking. Please check your inputs and try again.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingVenues) {
    return (
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-6">
        <SkeletonBox className="lg:col-span-3 h-96" />
        <SkeletonBox className="lg:col-span-2 h-96" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-widest text-crest-600 font-semibold">
            Asia/Kolkata (IST) · 3-Stage Sign-off
          </p>
          <h1 className="page-title mt-0.5">
            {resubmitId ? 'Resubmit Revised Request' : 'Book a Campus Venue'}
          </h1>
        </div>
        <div className="flex gap-2">
          <Link to="/board" className="btn-secondary text-xs">Day Board</Link>
          <Link to="/venues" className="btn-secondary text-xs">Browse Venues</Link>
        </div>
      </div>

      {resubmitId && (
        <div className="p-4 rounded-xl bg-brass-50 border border-brass-300 text-sm text-ink-900">
          Pre-filled from your previous rejected booking. Update the details or time slot below and submit a fresh request.
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-300 text-sm text-red-900 font-medium">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 card p-6 space-y-4">
          <h2 className="section-title text-xl">Event Dossier</h2>

          <div>
            <label htmlFor="booking-venue" className="label">Venue</label>
            <select
              id="booking-venue"
              required
              className="input"
              value={venueId}
              onChange={(e) => {
                setVenueId(e.target.value);
                setFacilitiesRequired([]);
              }}
            >
              <option value="">Select a venue</option>
              {venues.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.name} — {v.capacity} seats ({v.operatingHours.open}–{v.operatingHours.close} IST)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="booking-date" className="label">Date (IST)</label>
              <input
                id="booking-date"
                type="date"
                required
                className="input font-mono"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="booking-start" className="label">Start Time</label>
              <input
                id="booking-start"
                type="time"
                required
                className="input font-mono"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="booking-end" className="label">End Time</label>
              <input
                id="booking-end"
                type="time"
                required
                className="input font-mono"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="booking-name" className="label">Event Name</label>
              <input
                id="booking-name"
                required
                minLength={3}
                className="input"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="e.g., AI Symposium 2026"
              />
            </div>
            <div>
              <label htmlFor="booking-type" className="label">Event Type</label>
              <select
                id="booking-type"
                className="input"
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="booking-participants" className="label">
              Expected Participants
              {selectedVenue && (
                <span className="normal-case font-normal text-ink-500 ml-2">
                  (Max capacity: {selectedVenue.capacity})
                </span>
              )}
            </label>
            <input
              id="booking-participants"
              type="number"
              min={1}
              max={selectedVenue?.capacity}
              required
              className="input"
              value={expectedParticipants}
              onChange={(e) => setExpectedParticipants(Number(e.target.value))}
            />
          </div>

          <div>
            <label htmlFor="booking-desc" className="label">Event Description</label>
            <textarea
              id="booking-desc"
              required
              minLength={10}
              rows={3}
              className="input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the event, speakers, and purpose (at least 10 characters)..."
            />
          </div>

          {selectedVenue && selectedVenue.facilities.length > 0 && (
            <div>
              <span className="label">Facilities Required</span>
              <div className="flex flex-wrap gap-2 mt-1">
                {selectedVenue.facilities.map((facility) => {
                  const checked = facilitiesRequired.includes(facility);
                  return (
                    <button
                      key={facility}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => toggleFacility(facility)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                        checked
                          ? 'bg-crest-600 border-crest-700 text-white'
                          : 'bg-paper-50 border-paper-300 text-ink-700 hover:bg-paper-100'
                      }`}
                    >
                      {checked ? '✓ ' : ''}{facility}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="booking-notes" className="label">Special Requirements (optional)</label>
            <input
              id="booking-notes"
              className="input"
              value={specialRequirements}
              onChange={(e) => setSpecialRequirements(e.target.value)}
              placeholder="Dais arrangement, extra microphones, stage setup..."
            />
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </div>

        {/* Live Slot Picker */}
        <div className="lg:col-span-2 card p-5 space-y-4 h-fit">
          <div>
            <h2 className="section-title">Live Slot Picker</h2>
            <p className="text-xs text-ink-500 mt-0.5">
              Tap any green hour to set your slot, or adjust start/end times on the left.
            </p>
          </div>

          {selectedVenue ? (
            loadingSlots ? (
              <div className="grid grid-cols-2 gap-2.5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <SkeletonBox key={i} className="h-14" />
                ))}
              </div>
            ) : (
              <AvailabilityGrid
                venue={selectedVenue}
                date={date}
                bookings={availability}
                selectedStart={startTime}
                selectedEnd={endTime}
                onSelectSlot={(s, e) => {
                  setStartTime(s);
                  setEndTime(e);
                }}
              />
            )
          ) : (
            <p className="text-sm text-ink-500">Select a venue to inspect hourly availability.</p>
          )}
        </div>
      </form>
    </div>
  );
}
