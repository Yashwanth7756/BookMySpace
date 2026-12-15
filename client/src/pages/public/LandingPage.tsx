import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Venue3DCarousel } from '../../components/ui/Venue3DCarousel';

const STEPS = [
  { step: '01', title: 'Pick a venue', detail: 'Check live availability across Main Auditorium, Seminar Halls, and Conference Hall.' },
  { step: '02', title: 'Submit request', detail: 'Book a free slot between 08:00 and 22:00 IST with race-safe conflict checks.' },
  { step: '03', title: 'Three approvals', detail: 'HOD, Principal, and Venue In-charge review in strict sequential order.' },
  { step: '04', title: 'Confirmed', detail: 'Track timestamps, comments, and live door panel schedules.' },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 8,
      ry: (px - 0.5) * 10,
    });
  };

  return (
    <div className="min-h-screen bg-paper-50 text-ink-900">
      <header className="sticky top-0 z-40 bg-paper-50/95 backdrop-blur-sm border-b border-paper-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-crest-600 text-white font-serif font-bold flex items-center justify-center">
              B
            </span>
            <span className="font-serif font-bold text-lg text-ink-900">BookMySpace</span>
          </Link>

          <Link to={user ? '/dashboard' : '/login'} className="btn-primary">
            {user ? 'Open Dashboard' : 'Login'}
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-16">
        {/* Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-crest-50 text-crest-700 border border-crest-200 text-xs font-semibold">
              VVCE Campus Venue Booking · IST Live
            </span>
            <h1 className="text-4xl sm:text-5xl font-serif font-bold text-ink-900 leading-tight">
              Book your campus venue, track every approval.
            </h1>
            <p className="text-base sm:text-lg text-ink-500 max-w-xl leading-relaxed">
              Check free slots across college auditoriums and seminar halls, submit one request, and follow HOD, Principal, and Venue In-charge sign-offs in real time.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to={user ? '/dashboard' : '/login'} className="btn-primary px-6 py-3">
                {user ? 'Go to Dashboard' : 'Login to Book'}
              </Link>
              <a href="#venues-3d" className="btn-secondary px-5 py-3">
                Explore VVCE Venues ↓
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div
              onMouseMove={handleCardMove}
              onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
              style={{
                transform: `perspective(950px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
              className="card p-6 space-y-4 transition-transform duration-200 ease-out"
            >
              <div className="flex items-center justify-between border-b border-paper-200 pb-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
                    Live Dispatch
                  </p>
                  <p className="font-serif font-semibold text-lg text-ink-900">Campus Venues</p>
                </div>
                <span className="badge bg-emerald-50 text-emerald-900 border-emerald-300">
                  IST 08:00–22:00
                </span>
              </div>

              <div className="space-y-2.5">
                {[
                  { name: 'Main Auditorium', cap: '1,000 seats', tag: 'L1' },
                  { name: 'Seminar Hall 1', cap: '150 seats', tag: 'L2' },
                  { name: 'Seminar Hall 2', cap: '100 seats', tag: 'L3' },
                  { name: 'Conference Hall', cap: '50 seats', tag: 'L4' },
                ].map((v) => (
                  <div
                    key={v.tag}
                    className="flex items-center justify-between p-3 rounded-xl bg-paper-50 border border-paper-200"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="px-2 py-0.5 rounded bg-crest-600 text-white font-mono text-xs font-bold">
                        {v.tag}
                      </span>
                      <span className="font-semibold text-sm text-ink-900">{v.name}</span>
                    </div>
                    <span className="font-mono text-xs text-ink-500">{v.cap}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3D VVCE Campus Venue Showcase */}
        <section id="venues-3d" className="space-y-6 pt-6 border-t border-paper-200">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-crest-600 font-semibold">
                VVCE Mysuru · Campus Venues in 3D
              </p>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-ink-900 mt-1">
                Explore the spaces before you book
              </h2>
            </div>
          </div>
          <Venue3DCarousel />
        </section>

        {/* 4-Step Approval Workflow */}
        <section className="space-y-6 pt-6 border-t border-paper-200">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-ink-900">
            How every booking moves
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {STEPS.map((s) => (
              <div key={s.step} className="card p-5 space-y-2">
                <span className="font-mono text-xs font-bold text-crest-600">{s.step}</span>
                <h3 className="font-serif font-semibold text-lg text-ink-900">{s.title}</h3>
                <p className="text-sm text-ink-500 leading-relaxed">{s.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
