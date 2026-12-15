import React, { useState } from 'react';
import { Booking, BookingStatus } from '../types';
import { RouteLine } from '../components/transit/RouteLine';
import { Ticket } from '../components/transit/Ticket';
import { DepartureBoard, DepartureRow } from '../components/transit/DepartureBoard';
import { TimeStrip } from '../components/transit/TimeStrip';
import { getTodayIST } from '../utils/dateHelpers';

const INITIAL_ROWS: DepartureRow[] = [
  { id: '1', venueName: 'Main Auditorium', time: '10:00 to 14:00 IST', statusLabel: 'Available', tone: 'Available' },
  { id: '2', venueName: 'Seminar Hall 1', time: '14:00 to 16:00 IST', statusLabel: 'Pending', tone: 'Pending' },
  { id: '3', venueName: 'Seminar Hall 2', time: '09:00 to 12:00 IST', statusLabel: 'Confirmed', tone: 'Confirmed' },
  { id: '4', venueName: 'Conference Hall', time: '16:00 to 18:00 IST', statusLabel: 'Booked', tone: 'Booked' },
];

export function TestComponentsPage() {
  const [routeStatus, setRouteStatus] = useState<BookingStatus>('PENDING_PRINCIPAL');
  const [rows, setRows] = useState<DepartureRow[]>(INITIAL_ROWS);
  const [selectedStart, setSelectedStart] = useState('10:00');
  const [selectedEnd, setSelectedEnd] = useState('11:00');

  const today = getTodayIST();
  const sampleBookings: Booking[] = [
    {
      _id: 'sample-1',
      eventName: 'Sample Symposium',
      eventType: 'Technical',
      description: 'Sample data block',
      organizerId: 'org',
      department: 'Computer Science',
      venueId: 'v1',
      startDateTime: `${today}T12:00:00+05:30`,
      endDateTime: `${today}T14:00:00+05:30`,
      expectedParticipants: 100,
      facilitiesRequired: [],
      specialRequirements: '',
      status: 'CONFIRMED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'sample-2',
      eventName: 'Sample Workshop',
      eventType: 'Workshop',
      description: 'Sample data block',
      organizerId: 'org',
      department: 'Electronics',
      venueId: 'v1',
      startDateTime: `${today}T15:00:00+05:30`,
      endDateTime: `${today}T16:00:00+05:30`,
      expectedParticipants: 80,
      facilitiesRequired: [],
      specialRequirements: '',
      status: 'PENDING_HOD',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const cycleFirstRow = () => {
    setRows((prev) =>
      prev.map((r, i) =>
        i === 0
          ? r.tone === 'Available'
            ? { ...r, statusLabel: 'Pending', tone: 'Pending' }
            : r.tone === 'Pending'
            ? { ...r, statusLabel: 'Confirmed', tone: 'Confirmed' }
            : { ...r, statusLabel: 'Available', tone: 'Available' }
          : r
      )
    );
  };

  return (
    <div className="min-h-screen bg-paper text-ink py-12 px-4 sm:px-6">
      <main className="max-w-5xl mx-auto space-y-12">
        <header className="space-y-2 border-b border-edge pb-6">
          <p className="font-mono text-xs text-muted uppercase tracking-wider">
            Stage 1 · Campus Transit Component Test Page
          </p>
          <h1 className="text-3xl font-semibold text-ink">Signature Transit Components</h1>
        </header>

        {/* 1. RouteLine */}
        <section className="transit-card p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-ink">1. RouteLine</h2>
            <div className="flex flex-wrap gap-2">
              {(['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE', 'CONFIRMED', 'REJECTED'] as BookingStatus[]).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setRouteStatus(st)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                      routeStatus === st ? 'bg-brand text-white border-brand' : 'bg-surface text-ink border-edge'
                    }`}
                  >
                    {st.replace('_', ' ')}
                  </button>
                )
              )}
            </div>
          </div>

          <RouteLine
            status={routeStatus}
            lineColor="#E4572E"
            rejectedAtStage="PRINCIPAL"
            rejectionReason={
              routeStatus === 'REJECTED' ? 'Sample data: Date clashes with semester exam.' : undefined
            }
          />
        </section>

        {/* 2. Ticket */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-ink">2. Ticket (L1 to L4)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Ticket
              venueName="Main Auditorium"
              eventName="Annual Tech Symposium"
              dateLabel="2026-12-20"
              timeLabel="10:00 to 14:00 IST"
              statusLabel="Confirmed"
              statusTone="Confirmed"
              code="SAMPLE DATA"
            />
            <Ticket
              venueName="Seminar Hall 2"
              eventName="AI Workshop"
              dateLabel="2026-12-21"
              timeLabel="14:00 to 16:00 IST"
              statusLabel="Pending"
              statusTone="Pending"
              code="SAMPLE DATA"
            />
          </div>
        </section>

        {/* 3. DepartureBoard */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-ink">3. DepartureBoard</h2>
            <button type="button" onClick={cycleFirstRow} className="btn-secondary">
              Flip first row status
            </button>
          </div>
          <DepartureBoard rows={rows} sampleBadge tilt />
        </section>

        {/* 4. TimeStrip */}
        <section className="transit-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold text-ink">4. TimeStrip (08:00 to 22:00 IST)</h2>
            <span className="font-mono text-xs text-muted">
              Selected: {selectedStart} to {selectedEnd}
            </span>
          </div>
          <TimeStrip
            date={today}
            bookings={sampleBookings}
            selectedStart={selectedStart}
            selectedEnd={selectedEnd}
            onSelectSlot={(s, e) => {
              setSelectedStart(s);
              setSelectedEnd(e);
            }}
          />
        </section>
      </main>
    </div>
  );
}
