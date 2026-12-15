import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';

const CampusWorld = lazy(() => import('../three/CampusWorld'));

function hasWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

const STATIC_VENUES = [
  { name: 'Main Auditorium', capacity: 1000, color: '#E4572E' },
  { name: 'Seminar Hall 1', capacity: 150, color: '#17A2A2' },
  { name: 'Seminar Hall 2', capacity: 100, color: '#F2B134' },
  { name: 'Conference Hall', capacity: 50, color: '#6C4AB6' },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [canRender3D, setCanRender3D] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setCanRender3D(!reduced && hasWebGL());
  }, []);

  return (
    <div className="relative min-h-screen w-full bg-canvas text-white overflow-hidden">
      {/* Full screen 3D canvas */}
      {canRender3D && (
        <div className="fixed inset-0 z-0">
          <Suspense
            fallback={
              <div className="w-full h-full flex items-center justify-center bg-canvas">
                <span className="caption-2 text-ink-500">Loading Campus After Dark</span>
              </div>
            }
          >
            <CampusWorld />
          </Suspense>
        </div>
      )}

      {/* Top overlay bar */}
      <header className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-4 flex items-center justify-between">
        <div className="glass rounded-2xl px-4 py-2 flex items-center justify-between w-full">
          <Link to="/" className="title-3 text-white">
            BookMySpace
          </Link>
          <Link to={user ? '/dashboard' : '/login'} className="btn-primary">
            <span>{user ? 'Go to dashboard' : 'Book a venue'}</span>
            <ArrowRight size={16} weight="bold" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Bottom overlay hint or static fallback */}
      {canRender3D ? (
        <div className="pointer-events-none fixed bottom-6 inset-x-0 z-10 flex justify-center px-4">
          <div className="glass rounded-2xl px-4 py-2.5 text-center">
            <p className="caption-4 text-ink-700">
              Campus After Dark · Drag to orbit · Scroll to zoom
            </p>
          </div>
        </div>
      ) : (
        <main className="relative z-10 max-w-4xl mx-auto px-4 py-12 space-y-6">
          <h1 className="heading-2 hero-text-gradient">
            Book your campus venue, track every approval
          </h1>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {STATIC_VENUES.map((v) => (
              <div key={v.name} className="glass rounded-2xl p-6 space-y-2">
                <span
                  className="inline-block w-3 h-3 rounded-full"
                  style={{ backgroundColor: v.color }}
                  aria-hidden="true"
                />
                <h2 className="title-1 text-white">{v.name}</h2>
                <p className="caption-2 text-ink-500 font-mono">{v.capacity} seats</p>
              </div>
            ))}
          </div>
        </main>
      )}
    </div>
  );
}
