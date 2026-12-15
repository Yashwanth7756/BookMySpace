import React, { useState, useEffect } from 'react';
import { User } from '../../types';

const ROLE_HINTS: Record<string, { title: string; tip: string }> = {
  ORGANIZER: {
    title: 'Welcome, Event Organizer',
    tip: 'Tap any building on the Campus Map or drag across free hours on the Venue Day Board to start a booking request.',
  },
  HOD: {
    title: 'Stage 1 Approver · Department HOD',
    tip: 'Use ↑/↓ keys to step through pending requests from your department, A to approve, or R to enter a rejection reason.',
  },
  PRINCIPAL: {
    title: 'Stage 2 Approver · Principal Office',
    tip: 'Review HOD-endorsed campus events below. Use ↑/↓ to switch cards, A to approve, and R to reject with feedback.',
  },
  VENUE_INCHARGE: {
    title: 'Stage 3 Approver · Venue In-charge',
    tip: 'Verify logistics for your assigned halls and check live room status on any hall’s Door Panel display.',
  },
  ADMIN: {
    title: 'Campus Registry Administrator',
    tip: 'Manage campus venues, assign venue in-charges, and create role accounts. Approval stages remain strictly separated.',
  },
};

export function OnboardingBanner({ user }: { user: User | null }) {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (!user) return;
    const key = `bms_onboarded_${user._id}_${user.role}`;
    setDismissed(localStorage.getItem(key) === '1');
  }, [user]);

  if (!user || dismissed) return null;
  const info = ROLE_HINTS[user.role];
  if (!info) return null;

  const dismiss = () => {
    const key = `bms_onboarded_${user._id}_${user.role}`;
    localStorage.setItem(key, '1');
    setDismissed(true);
  };

  return (
    <div className="rounded-2xl bg-brass-50 border border-brass-300/80 px-4 py-3.5 flex items-start justify-between gap-4 shadow-sm animate-fade-in">
      <div className="flex items-start gap-3">
        <span
          className="w-8 h-8 rounded-xl bg-crest-600 text-white flex items-center justify-center shrink-0 text-sm font-serif font-bold mt-0.5"
          aria-hidden="true"
        >
          ★
        </span>
        <div>
          <p className="text-sm font-semibold text-ink-900">{info.title}</p>
          <p className="text-xs sm:text-sm text-ink-700 mt-0.5 leading-relaxed">{info.tip}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={dismiss}
        className="text-xs font-semibold text-crest-700 hover:text-crest-800 px-2.5 py-1 rounded-lg hover:bg-brass-100 transition-colors shrink-0"
      >
        Got it
      </button>
    </div>
  );
}
