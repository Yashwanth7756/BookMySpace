import React, { useState } from 'react';
import { useNavigate, Navigate, useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, TrainSimple } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { TRANSIT_LINES } from '../utils/transitLines';
import toast from 'react-hot-toast';

export function LoginPage() {
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [torn, setTorn] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-4">
        <div className="w-full max-w-md h-64 rounded-3xl bg-surface border border-edge animate-pulse" />
      </div>
    );
  }
  if (user && !torn) return <Navigate to={redirect} replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Enter a valid college email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      setTorn(true);
      toast.success('Signed in to Campus Transit');
      setTimeout(() => navigate(redirect, { replace: true }), 420);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Sign in failed. Check your email and password.';
      setErrorMsg(msg);
      toast.error(msg);
      setSubmitting(false);
    }
  };

  const demoAccounts = [
    { label: 'Organizer CS', email: 'organizer.cs@college.edu', color: TRANSIT_LINES[0].hex },
    { label: 'HOD CS', email: 'hod.cs@college.edu', color: TRANSIT_LINES[1].hex },
    { label: 'Principal', email: 'principal@college.edu', color: TRANSIT_LINES[2].hex },
    { label: 'Incharge Aud', email: 'incharge.aud@college.edu', color: TRANSIT_LINES[3].hex },
    { label: 'Admin', email: 'admin@college.edu', color: '#0A0A0A' },
  ];

  return (
    <div className="min-h-screen bg-surface text-ink flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-4xl w-full mx-auto flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2 text-base font-semibold text-ink">
          <TrainSimple size={18} weight="bold" className="text-brand" aria-hidden="true" />
          <span>BookMySpace</span>
        </Link>
        <Link to="/" className="btn-secondary">
          <ArrowLeft size={14} weight="bold" aria-hidden="true" />
          <span>Back</span>
        </Link>
      </div>

      <main className="w-full max-w-2xl mx-auto my-8">
        {/* Blank ticket form that tears at the stub on success */}
        <div className="bg-paper border border-edge rounded-3xl overflow-hidden flex flex-col sm:flex-row">
          {/* Stub */}
          <div
            className={`sm:w-44 bg-brand text-white p-6 flex sm:flex-col justify-between border-b sm:border-b-0 sm:border-r border-dashed border-edge transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              torn ? '-translate-x-8 opacity-0' : 'translate-x-0 opacity-100'
            }`}
          >
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-black/20 w-fit">PASS GATE</span>
            <div>
              <p className="text-xs opacity-80">Campus Transit</p>
              <p className="text-lg font-semibold">VVCE Mysuru</p>
            </div>
          </div>

          {/* Ticket body */}
          <div
            className={`flex-1 p-6 sm:p-8 space-y-5 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              torn ? 'translate-x-4 opacity-0' : 'translate-x-0 opacity-100'
            }`}
          >
            <div>
              <h1 className="text-2xl font-semibold text-ink">Sign in</h1>
              <p className="text-sm text-muted mt-1">Enter your college credentials to board.</p>
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-sm">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-xs font-semibold text-muted mb-1">
                  College email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="organizer.cs@college.edu"
                  className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-xs font-semibold text-muted mb-1">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full justify-center">
                <span>{submitting ? 'Signing in...' : 'Log in'}</span>
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </button>
            </form>

            <div className="pt-4 border-t border-edge space-y-2">
              <p className="font-mono text-xs text-muted">Seeded accounts</p>
              <div className="flex flex-wrap gap-2">
                {demoAccounts.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword('Password123!');
                      setErrorMsg('');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface border border-edge text-xs font-medium text-ink hover:bg-edge/50"
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: acc.color }} />
                    <span>{acc.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      <div className="h-4" />
    </div>
  );
}
