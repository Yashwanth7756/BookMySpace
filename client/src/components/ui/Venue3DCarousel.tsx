import React, { useEffect, useState } from 'react';
import { VVCE_VENUE_GALLERY } from '../../utils/venuePhotos';

export function Venue3DCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [imgErrors, setImgErrors] = useState<Record<number, boolean>>({});

  const total = VVCE_VENUE_GALLERY.length;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!autoRotate || isHovered || prefersReduced) return;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 4200);
    return () => clearInterval(timer);
  }, [autoRotate, isHovered, total]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 14,
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });
  const prev = () => setActiveIndex((i) => (i - 1 + total) % total);
  const next = () => setActiveIndex((i) => (i + 1) % total);
  const activeItem = VVCE_VENUE_GALLERY[activeIndex];

  return (
    <div
      className="relative select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        resetTilt();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') prev();
        if (e.key === 'ArrowRight') next();
      }}
      tabIndex={0}
      aria-label="3D VVCE Campus Venue Showcase"
    >
      <div
        className="relative h-[380px] sm:h-[430px] w-full flex items-center justify-center overflow-visible"
        style={{ perspective: '1400px' }}
        onMouseMove={handleMouseMove}
      >
        <div
          className="relative w-full max-w-[560px] h-[330px] sm:h-[370px]"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {VVCE_VENUE_GALLERY.map((item, idx) => {
            let offset = idx - activeIndex;
            if (offset > 1) offset -= total;
            if (offset < -1) offset += total;

            const isFront = offset === 0;
            const translateX = offset * 52;
            const translateZ = isFront ? 50 : -110;
            const rotateY = isFront ? tilt.ry : offset * -28;
            const rotateX = isFront ? tilt.rx : 0;
            const scale = isFront ? 1 : 0.84;
            const opacity = isFront ? 1 : 0.72;
            const zIndex = isFront ? 30 : 10;

            return (
              <div
                key={item.vvceLandmark}
                onClick={() => !isFront && setActiveIndex(idx)}
                style={{
                  transform: `translate3d(${translateX}%, 0, ${translateZ}px) rotateY(${rotateY}deg) rotateX(${rotateX}deg) scale(${scale})`,
                  transformStyle: 'preserve-3d',
                  opacity,
                  zIndex,
                  transition: isFront
                    ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease'
                    : 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1), opacity 400ms ease',
                }}
                className={`absolute inset-0 rounded-2xl border border-paper-300 bg-white shadow-paper-lg overflow-hidden ${
                  !isFront ? 'cursor-pointer hover:opacity-90' : ''
                }`}
              >
                {!imgErrors[idx] ? (
                  <img
                    src={item.src}
                    alt={item.alt}
                    onError={() => setImgErrors((prevErr) => ({ ...prevErr, [idx]: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full flex flex-col items-center justify-center p-8 text-center"
                    style={{
                      background: `radial-gradient(circle at 30% 30%, ${item.colorHex}26, #FAF7F2 70%)`,
                    }}
                  >
                    <span
                      className="px-3 py-1 rounded-lg font-mono text-xs font-bold text-white mb-3"
                      style={{ backgroundColor: item.colorHex }}
                    >
                      {item.lineCode} · VVCE MYSURU
                    </span>
                    <h3 className="font-serif font-bold text-2xl text-ink-900">
                      {item.vvceLandmark}
                    </h3>
                    <p className="font-mono text-xs text-ink-500 mt-1">{item.capacityLabel}</p>
                  </div>
                )}

                <div
                  className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink-900/90 via-ink-900/45 to-transparent pointer-events-none"
                  aria-hidden="true"
                />

                <div
                  className="absolute inset-x-4 bottom-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3 pointer-events-none"
                  style={{ transform: 'translateZ(26px)' }}
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span
                        className="px-2 py-0.5 rounded font-mono text-[10px] font-bold text-white"
                        style={{ backgroundColor: item.colorHex }}
                      >
                        {item.lineCode}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-white/90">
                        {item.capacityLabel}
                      </span>
                    </div>
                    <h3 className="font-serif font-bold text-lg sm:text-xl text-white leading-tight">
                      {item.vvceLandmark}
                    </h3>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {item.highlights.slice(0, 2).map((h) => (
                      <span
                        key={h}
                        className="px-2 py-0.5 rounded-md bg-white/95 text-ink-900 font-mono text-[10px] font-semibold border border-paper-300"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {VVCE_VENUE_GALLERY.map((item, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={item.vvceLandmark}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`px-3 py-1.5 rounded-xl border font-mono text-xs font-semibold transition-all ${
                  active
                    ? 'bg-crest-600 text-white border-crest-700 shadow-sm'
                    : 'bg-white text-ink-900 border-paper-300 hover:bg-paper-100'
                }`}
              >
                {item.lineCode} · {item.vvceLandmark.split(' (')[0]}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRotate((a) => !a)}
            className="px-3 py-1.5 rounded-xl border border-paper-300 bg-white hover:bg-paper-100 font-mono text-[11px] font-semibold text-ink-900"
          >
            {autoRotate ? '⏸ Auto-3D' : '▶ Auto-3D'}
          </button>
          <button
            type="button"
            onClick={prev}
            aria-label="Previous venue"
            className="w-9 h-9 rounded-xl border border-paper-300 bg-white hover:bg-paper-100 font-bold text-ink-900 shadow-sm"
          >
            ←
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next venue"
            className="w-9 h-9 rounded-xl border border-paper-300 bg-white hover:bg-paper-100 font-bold text-ink-900 shadow-sm"
          >
            →
          </button>
        </div>
      </div>

      <p className="mt-2 font-mono text-[11px] text-ink-500">
        Viewing: <span className="font-semibold text-ink-900">{activeItem.vvceLandmark}</span> · Move pointer over card for 3D tilt or use ← / → keys.
      </p>
    </div>
  );
}
