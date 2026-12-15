import React, { useState } from 'react';
import { getVenuePhoto } from '../../utils/venuePhotos';

interface VenuePhotoBannerProps {
  venueName: string;
  className?: string;
  showLandmarkBadge?: boolean;
}

export function VenuePhotoBanner({
  venueName,
  className = 'h-40',
  showLandmarkBadge = true,
}: VenuePhotoBannerProps) {
  const photo = getVenuePhoto(venueName);
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-paper-300 bg-paper-100 group ${className}`}
    >
      {!imgError ? (
        <img
          src={photo.src}
          alt={photo.alt}
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center p-4 text-center"
          style={{
            background: `linear-gradient(135deg, ${photo.colorHex}20 0%, #FAF7F2 55%, ${photo.colorHex}14 100%)`,
          }}
        >
          <span
            className="px-2.5 py-0.5 rounded-md font-mono text-[11px] font-bold text-white mb-1.5"
            style={{ backgroundColor: photo.colorHex }}
          >
            {photo.lineCode} · VVCE CAMPUS
          </span>
          <p className="font-serif font-semibold text-sm text-ink-900">{photo.vvceLandmark}</p>
          <p className="font-mono text-[11px] text-ink-500 mt-0.5">{photo.capacityLabel}</p>
        </div>
      )}

      <div
        className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-ink-900/75 via-ink-900/25 to-transparent pointer-events-none"
        aria-hidden="true"
      />

      {showLandmarkBadge && (
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
          <span className="px-2.5 py-1 rounded-lg bg-white/95 border border-paper-300 font-mono text-[10px] font-semibold text-ink-900 truncate shadow-sm">
            {photo.vvceLandmark}
          </span>
          <span
            className="px-2 py-0.5 rounded font-mono text-[10px] font-bold text-white shrink-0"
            style={{ backgroundColor: photo.colorHex }}
          >
            {photo.lineCode}
          </span>
        </div>
      )}
    </div>
  );
}
