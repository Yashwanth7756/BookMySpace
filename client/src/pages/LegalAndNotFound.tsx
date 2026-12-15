import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react';

export function PrivacyPage() {
  return (
    <div className="min-h-screen bg-paper text-ink px-4 py-16">
      <main className="max-w-3xl mx-auto space-y-6">
        <Link to="/" className="btn-secondary">
          <ArrowLeft size={16} weight="bold" aria-hidden="true" />
          <span>Back to home</span>
        </Link>
        <div className="transit-card p-8 space-y-4">
          <p className="font-mono text-xs text-muted">Draft for a college project</p>
          <h1 className="text-3xl font-semibold text-ink">Privacy policy</h1>
          <p className="text-sm text-muted">
            BookMySpace stores your name, email, department, role, hashed password, booking records, approval records and notifications in MongoDB. Your sign in token is kept in browser storage.
          </p>
        </div>
      </main>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="min-h-screen bg-paper text-ink px-4 py-16">
      <main className="max-w-3xl mx-auto space-y-6">
        <Link to="/" className="btn-secondary">
          <ArrowLeft size={16} weight="bold" aria-hidden="true" />
          <span>Back to home</span>
        </Link>
        <div className="transit-card p-8 space-y-4">
          <p className="font-mono text-xs text-muted">Draft for a college project</p>
          <h1 className="text-3xl font-semibold text-ink">Terms of use</h1>
          <p className="text-sm text-muted">
            All hall requests follow the sequential HOD, Principal and Venue Incharge approval workflow. Pending and confirmed bookings hold the slot until confirmed, rejected or cancelled.
          </p>
        </div>
      </main>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-paper text-ink flex items-center justify-center px-4">
      <main className="max-w-md w-full transit-card p-8 text-center space-y-4">
        <p className="font-mono text-xs text-muted">404</p>
        <h1 className="text-2xl font-semibold text-ink">This address is not on our map.</h1>
        <Link to="/" className="btn-primary">
          <ArrowLeft size={16} weight="bold" aria-hidden="true" />
          <span>Back to home</span>
        </Link>
      </main>
    </div>
  );
}
