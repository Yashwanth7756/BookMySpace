import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from '@phosphor-icons/react';
import { venuesApi } from '../api/venues.api';
import { bookingsApi } from '../api/bookings.api';
import { Venue, Booking } from '../types';
import { getTodayIST } from '../utils/dateHelpers';
import { getTransitLine } from '../utils/transitLines';
import { TimeStrip } from '../components/transit/TimeStrip';
import { Ticket } from '../components/transit/Ticket';
import toast from 'react-hot-toast';

const EVENT_TYPES = ['Academic', 'Technical', 'Cultural', 'Workshop', 'Seminar', 'Sports', 'Meeting', 'Other'];

export function CreateBookingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialVenueId = searchParams.get('venueId') || '';
  const initialDate = searchParams.get('date') || getTodayIST();

  const [step, setStep] = useState<1 | 2 | 3>(initialVenueId ? 2 : 1);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [venueId, setVenueId] = useState(initialVenueId);
  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [eventName, setEventName] = useState('');
  const [eventType, setEventType] = useState('Academic');
  const [description, setDescription] = useState('');
  const [expectedParticipants, setExpectedParticipants] = useState(50);
  const [facilitiesRequired, setFacilitiesRequired] = useState<string[]>([]);
  const [specialRequirements, setSpecialRequirements] = useState('');

  const [availability, setAvailability] = useState<Booking[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    venuesApi.list().then((res) => {
      const active = res.data.filter((v) => v.isActive);
      setVenues(active);
      if (!venueId && active.length > 0) setVenueId(active[0]._id);
    });
  }, [venueId]);

  useEffect(() => {
    if (!venueId || !date) return;
    venuesApi.availability(venueId, date).then((res) => setAvailability(res.data));
  }, [venueId, date]);

  const selectedVenue = venues.find((v) => v._id === venueId);

  const hasOverlap = useMemo(() => {
    if (!date || !startTime || !endTime || startTime >= endTime) return false;
    const s = new Date(`${date}T${startTime}:00+05:30`);
    const e = new Date(`${date}T${endTime}:00+05:30`);
    return availability.some((b) => new Date(b.startDateTime) < e && new Date(b.endDateTime) > s);
  }, [availability, date, startTime, endTime]);

  const handleStep2Next = () => {
    setErrorMsg('');
    if (!date) {
      setErrorMsg('Select a date.');
      return;
    }
    if (startTime >= endTime) {
      setErrorMsg('End time must be after start time.');
      return;
    }
    if (hasOverlap) {
      setErrorMsg('Booking failed. The hall is already booked or pending for that time.');
      return;
    }
    setStep(3);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!eventName.trim() || eventName.trim().length < 3) {
      setErrorMsg('Enter an event name (at least 3 characters).');
      return;
    }
    if (!description.trim() || description.trim().length < 10) {
      setErrorMsg('Enter an event description (at least 10 characters).');
      return;
    }
    if (selectedVenue && expectedParticipants > selectedVenue.capacity) {
      setErrorMsg(`Participants cannot exceed ${selectedVenue.capacity}.`);
      return;
    }
    if (hasOverlap) {
      setErrorMsg('Booking failed. The selected slot overlaps an existing request.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await bookingsApi.create({
        venueId,
        eventName: eventName.trim(),
        eventType,
        description: description.trim(),
        startDateTime: new Date(`${date}T${startTime}:00+05:30`).toISOString(),
        endDateTime: new Date(`${date}T${endTime}:00+05:30`).toISOString(),
        expectedParticipants: Number(expectedParticipants),
        facilitiesRequired,
        specialRequirements: specialRequirements.trim(),
      });
      toast.success('Request submitted. Your HOD will review it next.');
      navigate(`/bookings/${res.data._id}`);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Booking submission failed.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink">New booking</h1>
          <p className="text-sm text-muted mt-1">Stop {step} of 3</p>
        </div>
        <div className="flex gap-2">
          {[
            { num: 1 as const, label: '1. Venue' },
            { num: 2 as const, label: '2. Date and time' },
            { num: 3 as const, label: '3. Details' },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                step === s.num ? 'bg-brand text-white border-brand' : 'bg-surface text-muted border-edge'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="p-4 rounded-2xl bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-sm">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 transit-card p-6 space-y-6">
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-ink">Stop 1 · Choose a venue</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {venues.map((v, i) => {
                  const line = getTransitLine(v.name, i);
                  const active = v._id === venueId;
                  return (
                    <button
                      key={v._id}
                      type="button"
                      onClick={() => setVenueId(v._id)}
                      className={`text-left p-4 rounded-xl border transition-colors ${
                        active ? 'border-brand bg-brand/5' : 'border-edge bg-surface hover:bg-edge/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="px-2 py-0.5 rounded font-mono text-xs font-semibold"
                          style={{ backgroundColor: line.hex, color: line.textColor }}
                        >
                          {line.code}
                        </span>
                        <span className="font-mono text-xs text-muted">{v.capacity} seats</span>
                      </div>
                      <p className="text-base font-semibold text-ink mt-2">{v.name}</p>
                      <p className="text-xs text-muted">{v.location}</p>
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-end">
                <button type="button" onClick={() => setStep(2)} disabled={!venueId} className="btn-primary">
                  <span>Next</span>
                  <ArrowRight size={16} weight="bold" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-ink">Stop 2 · Pick date and time</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="b-date" className="block text-xs font-semibold text-muted mb-1">Date IST</label>
                  <input
                    id="b-date"
                    type="date"
                    min={getTodayIST()}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 bg-surface border border-edge rounded-lg font-mono text-sm text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="b-start" className="block text-xs font-semibold text-muted mb-1">Start</label>
                  <input
                    id="b-start"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 bg-surface border border-edge rounded-lg font-mono text-sm text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="b-end" className="block text-xs font-semibold text-muted mb-1">End</label>
                  <input
                    id="b-end"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 bg-surface border border-edge rounded-lg font-mono text-sm text-ink"
                  />
                </div>
              </div>

              <TimeStrip
                date={date}
                bookings={availability}
                selectedStart={startTime}
                selectedEnd={endTime}
                onSelectSlot={(s, e) => {
                  setStartTime(s);
                  setEndTime(e);
                  setErrorMsg('');
                }}
              />

              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setStep(1)} className="btn-secondary">
                  <ArrowLeft size={16} weight="bold" aria-hidden="true" />
                  <span>Back</span>
                </button>
                <button type="button" onClick={handleStep2Next} className="btn-primary">
                  <span>Next</span>
                  <ArrowRight size={16} weight="bold" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-lg font-semibold text-ink">Stop 3 · Event details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="e-name" className="block text-xs font-semibold text-muted mb-1">Event name</label>
                  <input
                    id="e-name"
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    placeholder="Annual Tech Symposium"
                    className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="e-type" className="block text-xs font-semibold text-muted mb-1">Event type</label>
                  <select
                    id="e-type"
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
                  >
                    {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="e-desc" className="block text-xs font-semibold text-muted mb-1">Description</label>
                <textarea
                  id="e-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the event schedule and purpose"
                  className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="e-part" className="block text-xs font-semibold text-muted mb-1">
                  Expected participants {selectedVenue ? `(max ${selectedVenue.capacity})` : ''}
                </label>
                <input
                  id="e-part"
                  type="number"
                  min={1}
                  max={selectedVenue?.capacity}
                  value={expectedParticipants}
                  onChange={(e) => setExpectedParticipants(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-surface border border-edge rounded-lg font-mono text-sm text-ink"
                />
              </div>

              {selectedVenue && selectedVenue.facilities.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-muted">Facilities</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedVenue.facilities.map((f) => {
                      const active = facilitiesRequired.includes(f);
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() =>
                            setFacilitiesRequired((prev) =>
                              prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
                            )
                          }
                          className={`px-3 py-1 rounded-full text-xs font-medium border ${
                            active ? 'bg-brand text-white border-brand' : 'bg-surface text-muted border-edge'
                          }`}
                        >
                          {f}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="e-spec" className="block text-xs font-semibold text-muted mb-1">
                  Special requirements (optional)
                </label>
                <input
                  id="e-spec"
                  value={specialRequirements}
                  onChange={(e) => setSpecialRequirements(e.target.value)}
                  placeholder="Extra microphones or seating arrangement"
                  className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
                />
              </div>

              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setStep(2)} className="btn-secondary">
                  <ArrowLeft size={16} weight="bold" aria-hidden="true" />
                  <span>Back</span>
                </button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  <Check size={16} weight="bold" aria-hidden="true" />
                  <span>{submitting ? 'Submitting...' : 'Submit request'}</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Live Ticket Preview */}
        <aside className="lg:col-span-5 space-y-3 lg:sticky lg:top-6">
          <p className="font-mono text-xs uppercase tracking-wider text-muted">Live ticket preview</p>
          <Ticket
            venueName={selectedVenue ? selectedVenue.name : 'Select venue'}
            eventName={eventName || 'Your event title'}
            dateLabel={date}
            timeLabel={`${startTime} to ${endTime} IST`}
            statusLabel="Draft"
            statusTone="Pending"
          />
        </aside>
      </div>
    </div>
  );
}
