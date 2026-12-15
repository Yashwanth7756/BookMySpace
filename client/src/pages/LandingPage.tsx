import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Diamond, TrainSimple } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { Venue3DCarousel } from '../components/ui/Venue3DCarousel';
import { useScrollStage } from '../hooks/useScrollStage';
import { TRANSIT_LINES } from '../utils/transitLines';

const STORY_STOPS = [
  {
    step: '01',
    title: 'Pick a venue',
    subtitle: 'Campus Line Map & Live IST Grid',
    color: '#E4572E',
    textOnHex: '#FFFFFF',
    body: 'Inspect live occupancy across Main Auditorium, Seminar Halls, and Conference Hall on one 08:00 to 22:00 IST transit schedule.',
  },
  {
    step: '02',
    title: 'Request',
    subtitle: 'Race-Safe Slot Reservation',
    color: '#17A2A2',
    textOnHex: '#FFFFFF',
    body: 'Submit your event dossier and expected participants. MongoDB transactions lock the venue so two simultaneous requests never collide.',
  },
  {
    step: '03',
    title: 'Three approvals',
    subtitle: 'HOD -> Principal -> In-charge',
    color: '#F2B134',
    textOnHex: '#151A2D',
    body: 'Your request travels down a strict 3-stop approval line with scoped department checks, timestamps, and clear feedback.',
  },
  {
    step: '04',
    title: 'Confirmed',
    subtitle: 'Boarding Pass & Schedule Lock',
    color: '#6C4AB6',
    textOnHex: '#FFFFFF',
    body: 'Receive your confirmed pass with full decision history while the slot locks cleanly on the campus schedule.',
  },
];

const MARQUEE_ITEMS = [
  '08:00-22:00 booking window',
  'No overlapping bookings',
  'HOD -> Principal -> In-charge',
  'Live availability',
  'Built for VVCE Mysuru',
];

export default function LandingPage() {
  const { user } = useAuth();
  const ctaHref = user ? '/dashboard' : '/login';

  const storyRef = useRef<HTMLDivElement>(null);
  const snakePathRef = useRef<SVGPathElement>(null);
  const trainMarkerRef = useRef<SVGGElement>(null);

  const [activeStop, setActiveStop] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [pathLen, setPathLen] = useState(0);

  useEffect(() => {
    if (snakePathRef.current) {
      const len = snakePathRef.current.getTotalLength();
      setPathLen(len);
      snakePathRef.current.style.strokeDasharray = `${len}`;
      snakePathRef.current.style.strokeDashoffset = `${len}`;
    }
  }, []);

  const handleSnakeScroll = useCallback(
    (p: number) => {
      const path = snakePathRef.current;
      const marker = trainMarkerRef.current;
      if (!path || !marker) return;

      const total = pathLen || path.getTotalLength();
      const dist = p * total;
      path.style.strokeDashoffset = `${Math.max(0, total - dist)}`;

      const pt = path.getPointAtLength(dist);
      const ahead = path.getPointAtLength(Math.min(total, dist + 2));
      const angle =
        dist < total - 2
          ? (Math.atan2(ahead.y - pt.y, ahead.x - pt.x) * 180) / Math.PI
          : 90;
      marker.setAttribute('transform', `translate(${pt.x}, ${pt.y}) rotate(${angle})`);

      const idx = Math.min(STORY_STOPS.length - 1, Math.floor(p * STORY_STOPS.length));
      setActiveStop((prev) => (prev !== idx ? idx : prev));
    },
    [pathLen]
  );

  useScrollStage(storyRef, handleSnakeScroll);

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 9,
      ry: (px - 0.5) * 11,
    });
  };

  return (
    <div className="min-h-screen paper-grid-bg text-ink overflow-x-hidden">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-paper/90 backdrop-blur-md border-b-2 border-ink">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-[#FFFDF9] border-2 border-ink shadow-transit-sm flex items-center justify-center transition-transform duration-200 group-hover:-rotate-6">
              <TrainSimple size={18} weight="bold" className="text-brand" aria-hidden="true" />
            </div>
            <div>
              <span className="font-display font-bold text-lg text-ink block leading-none">
                BookMySpace
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
                VVCE Campus Dispatch
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <a
              href="#route-story"
              className="hidden sm:inline-flex font-mono text-xs font-semibold uppercase tracking-wider px-3 py-1.5 rounded-full border-2 border-ink/25 hover:border-ink bg-[#FFFDF9] transition-colors"
            >
              4-Stop Snake Route
            </a>
            <Link to={ctaHref} className="btn-primary">
              {user ? 'Open Dashboard' : 'Login'}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border-2 border-ink shadow-transit-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-brand border border-ink" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
                VVCE Mysuru · IST Live Dispatch
              </span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-display font-bold text-ink leading-[1.05] tracking-tight">
              Every campus hall,{' '}
              <span className="relative inline-block">
                <span className="relative z-10">running on one</span>
                <span
                  aria-hidden="true"
                  className="absolute left-0 bottom-1 w-full h-3 bg-line3/70 -z-0 rounded-sm"
                />
              </span>{' '}
              clear line.
            </h1>

            <p className="text-base sm:text-xl text-muted max-w-xl leading-relaxed">
              BookMySpace turns college auditoriums and seminar halls into an unmistakable transit network—check live lines, book free hours, and track all three academic sign-offs in real time.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link to={ctaHref} className="btn-primary px-6 py-3 text-base rounded-2xl">
                <span>{user ? 'Enter Campus Line' : 'Login to Book'}</span>
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </Link>
              <a href="#route-story" className="btn-secondary px-5 py-3 text-sm rounded-2xl">
                Follow the snake route ↓
              </a>
            </div>

            {/* 4 Metro Line Pills */}
            <div className="pt-2 flex flex-wrap gap-2.5">
              {[
                { line: TRANSIT_LINES[0], venue: 'Main Auditorium · 1000 seats' },
                { line: TRANSIT_LINES[1], venue: 'Seminar Hall 1 · 150 seats' },
                { line: TRANSIT_LINES[2], venue: 'Seminar Hall 2 · 100 seats' },
                { line: TRANSIT_LINES[3], venue: 'Conference Hall · 50 seats' },
              ].map(({ line, venue }) => (
                <div
                  key={line.code}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FFFDF9] border-2 border-ink shadow-transit-sm text-xs font-semibold"
                >
                  <span
                    className="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold border border-ink"
                    style={{ backgroundColor: line.hex, color: line.textColor }}
                  >
                    {line.code}
                  </span>
                  <span className="text-ink">{venue}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 3D-Tilt Live Dispatch Card */}
          <div className="lg:col-span-5">
            <div
              onMouseMove={handleCardMouseMove}
              onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
              style={{
                transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
              className="transit-card p-5 sm:p-6 transition-transform duration-200 ease-out will-change-transform"
            >
              <div className="flex items-center justify-between pb-4 border-b-2 border-ink/15">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                    Live Telemetry Board
                  </p>
                  <p className="font-display font-bold text-lg text-ink">
                    Campus Transit Status
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] border-2 border-ink font-mono text-[11px] font-bold">
                  SAMPLE DATA
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {[
                  { name: 'Main Auditorium', code: 'L1', color: '#E4572E', textColor: '#FFFFFF', status: 'AVAILABLE', slot: '10:00 – 14:00 IST' },
                  { name: 'Seminar Hall 1', code: 'L2', color: '#17A2A2', textColor: '#FFFFFF', status: 'PENDING HOD', slot: '14:00 – 16:00 IST' },
                  { name: 'Seminar Hall 2', code: 'L3', color: '#F2B134', textColor: '#151A2D', status: 'CONFIRMED', slot: '09:00 – 12:00 IST' },
                  { name: 'Conference Hall', code: 'L4', color: '#6C4AB6', textColor: '#FFFFFF', status: 'AVAILABLE', slot: '16:00 – 18:00 IST' },
                ].map((row) => (
                  <div
                    key={row.code}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-paper border-2 border-ink/20"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-7 h-7 rounded-lg border-2 border-ink font-mono text-[11px] font-bold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: row.color, color: row.textColor }}
                      >
                        {row.code}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-ink truncate">{row.name}</p>
                        <p className="font-mono text-[10px] text-muted">{row.slot}</p>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded border border-ink/30 bg-[#FFFDF9] text-ink shrink-0">
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t-2 border-dashed border-ink/20 flex items-center justify-between font-mono text-[11px] text-muted">
                <span>MOVE CURSOR TO TILT</span>
                <span className="text-ink font-bold">ASIA / KOLKATA</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Single-Line Infinite Ticker */}
      <div className="ticker-wrap border-y-2 border-ink bg-ink text-white py-3 select-none">
        <div className="ticker-track">
          <div className="flex flex-nowrap items-center shrink-0">
            {MARQUEE_ITEMS.map((label, idx) => (
              <span key={`a-${idx}`} className="inline-flex items-center gap-4 px-6 font-mono text-xs tracking-wider uppercase whitespace-nowrap">
                <span>{label}</span>
                <Diamond size={10} weight="fill" className="text-line3" aria-hidden="true" />
              </span>
            ))}
          </div>
          <div className="flex flex-nowrap items-center shrink-0 ticker-dup" aria-hidden="true">
            {MARQUEE_ITEMS.map((label, idx) => (
              <span key={`b-${idx}`} className="inline-flex items-center gap-4 px-6 font-mono text-xs tracking-wider uppercase whitespace-nowrap">
                <span>{label}</span>
                <Diamond size={10} weight="fill" className="text-line3" />
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 3D VVCE Campus Venue Showcase */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-line2">
              VVCE Mysuru · Campus Venues in 3D
            </p>
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-ink mt-1">
              Explore the spaces before you book.
            </h2>
          </div>
          <span className="font-mono text-[11px] px-3 py-1.5 rounded-full bg-[#FFFDF9] border-2 border-ink shadow-transit-sm text-ink">
            3D PERSPECTIVE STAGE · INTERACTIVE
          </span>
        </div>

        <Venue3DCarousel />
      </section>

      {/* Vertical Snake Route Story */}
      <section
        id="route-story"
        ref={storyRef}
        className="max-w-6xl mx-auto px-4 sm:px-6 py-16 border-t-2 border-ink"
      >
        <div className="mb-10 max-w-xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand">
            How Every Booking Travels
          </p>
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-ink mt-1">
            Four stops from idea to hall keys.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sticky Vertical S-Curve Snake Telemetry */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 transit-card p-6 bg-surface">
            <div className="flex items-center justify-between mb-3">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                Snake Route Telemetry
              </p>
              <span className="font-mono text-[11px] font-bold text-ink">
                STOP 0{activeStop + 1} / 04
              </span>
            </div>

            <svg
              viewBox="0 0 280 410"
              className="w-full max-w-[280px] mx-auto h-auto"
              role="img"
              aria-label="Vertical snake approval route from Pick a venue to Confirmed"
            >
              {/* Track shadow guide */}
              <path
                d="M 56 36 L 56 108 C 56 144, 224 144, 224 180 L 224 252 C 224 288, 56 288, 56 324 L 56 376"
                fill="none"
                stroke="#D4C7B4"
                strokeWidth="9"
                strokeLinecap="round"
              />
              {/* Active self-drawing snake line */}
              <path
                ref={snakePathRef}
                d="M 56 36 L 56 108 C 56 144, 224 144, 224 180 L 224 252 C 224 288, 56 288, 56 324 L 56 376"
                fill="none"
                stroke="#151A2D"
                strokeWidth="9"
                strokeLinecap="round"
              />

              {/* Stop 1 */}
              <circle cx="56" cy="36" r={activeStop === 0 ? 13 : 10} fill="#E4572E" stroke="#151A2D" strokeWidth="3" />
              <text x="80" y="40" fontSize="13" fontWeight="700" fill="#151A2D" fontFamily="DM Sans, sans-serif">
                01 · Pick a venue
              </text>

              {/* Stop 2 */}
              <circle cx="224" cy="180" r={activeStop === 1 ? 13 : 10} fill="#17A2A2" stroke="#151A2D" strokeWidth="3" />
              <text x="86" y="184" fontSize="13" fontWeight="700" fill="#151A2D" fontFamily="DM Sans, sans-serif">
                02 · Request
              </text>

              {/* Stop 3 */}
              <circle cx="224" cy="252" r={activeStop === 2 ? 13 : 10} fill="#F2B134" stroke="#151A2D" strokeWidth="3" />
              <text x="48" y="256" fontSize="13" fontWeight="700" fill="#151A2D" fontFamily="DM Sans, sans-serif">
                03 · Three approvals
              </text>

              {/* Stop 4 */}
              <circle cx="56" cy="376" r={activeStop === 3 ? 13 : 10} fill="#6C4AB6" stroke="#151A2D" strokeWidth="3" />
              <text x="80" y="380" fontSize="13" fontWeight="700" fill="#151A2D" fontFamily="DM Sans, sans-serif">
                04 · Confirmed
              </text>

              {/* Moving Snake Head / Train Marker */}
              <g ref={trainMarkerRef} transform="translate(56, 36) rotate(90)">
                <rect x="-15" y="-11" width="30" height="22" rx="7" fill="#FFFDF9" stroke="#151A2D" strokeWidth="3" />
                <circle cx="-5" cy="0" r="3.5" fill="#E4572E" />
                <circle cx="5" cy="0" r="3.5" fill="#17A2A2" />
              </g>
            </svg>
          </div>

          {/* 4 Station Cards */}
          <div className="lg:col-span-7 space-y-5">
            {STORY_STOPS.map((stop, idx) => {
              const isCurrent = activeStop === idx;
              return (
                <article
                  key={stop.step}
                  className={`transit-card p-6 flex flex-col sm:flex-row sm:items-start gap-4 transition-all duration-300 ${
                    isCurrent ? 'shadow-transit-lg -translate-y-0.5' : 'opacity-90'
                  }`}
                >
                  <div
                    className="w-11 h-11 rounded-xl border-2 border-ink shadow-transit-sm flex items-center justify-center font-mono font-bold text-sm shrink-0"
                    style={{ backgroundColor: stop.color, color: stop.textOnHex }}
                  >
                    {stop.step}
                  </div>
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-muted font-semibold">
                      {stop.subtitle}
                    </p>
                    <h3 className="text-2xl font-display font-bold text-ink mt-0.5">
                      {stop.title}
                    </h3>
                    <p className="text-sm sm:text-base text-muted mt-2 leading-relaxed">
                      {stop.body}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <footer className="border-t-2 border-ink bg-surface py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-display font-bold text-lg text-ink">Ready to board?</p>
            <p className="text-xs text-muted">
              VVCE Mysuru · All 5 campus roles on one unified ledger.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className="text-xs font-semibold text-muted hover:text-ink">Privacy</Link>
            <Link to="/terms" className="text-xs font-semibold text-muted hover:text-ink">Terms</Link>
            <Link to={ctaHref} className="btn-primary px-6 py-2.5">
              {user ? 'Go to Dashboard' : 'Login'}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
