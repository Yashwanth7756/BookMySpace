import React, { useState } from 'react';
import { useNavigate, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Spinner } from '../../components/ui/Spinner';
import toast from 'react-hot-toast';

export function LoginPage() {
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-paper-50 flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }
  if (user) return <Navigate to={redirect} replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      toast.success('Signed in to BookMySpace');
      navigate(redirect, { replace: true });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Invalid email or password');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Password123!');
  };

  const demoAccounts = [
    { label: 'Organizer (CS)', email: 'organizer.cs@college.edu', cls: 'bg-paper-100 hover:bg-paper-200 text-ink-900 border-paper-300' },
    { label: 'HOD (CS)', email: 'hod.cs@college.edu', cls: 'bg-sky-50 hover:bg-sky-100 text-sky-900 border-sky-200' },
    { label: 'Principal', email: 'principal@college.edu', cls: 'bg-brass-50 hover:bg-brass-100 text-brass-700 border-brass-300' },
    { label: 'In-charge (Aud)', email: 'incharge.aud@college.edu', cls: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-200' },
    { label: 'Admin', email: 'admin@college.edu', cls: 'bg-crest-50 hover:bg-crest-100 text-crest-800 border-crest-200' },
  ];

  return (
    <div className="min-h-screen bg-paper-50 flex flex-col justify-center px-4 py-10">
      <div className="w-full max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Left: Editorial Campus Intro */}
        <div className="md:col-span-6 space-y-5 px-1">
          <div className="inline-flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-crest-600 flex items-center justify-center shadow-paper">
              <svg className="w-6 h-6 text-brass-100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M4 5h16v8c0 5.5-8 9-8 9s-8-3.5-8-9V5z" />
                <path d="M9 10h6M12 7v6" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-crest-600 font-semibold">
                College Venue Registry
              </p>
              <h1 className="text-3xl sm:text-4xl font-serif font-bold text-ink-900 leading-tight">
                BookMySpace
              </h1>
            </div>
          </div>

          <p className="text-ink-700 text-sm sm:text-base leading-relaxed">
            Reserve campus auditoriums, seminar halls, and conference rooms with live quad availability,
            conflict-free scheduling, and transparent 3-stage academic sign-off.
          </p>

          <div className="grid grid-cols-3 gap-2.5 pt-1">
            {[
              { step: 'Stage 1', role: 'Dept HOD' },
              { step: 'Stage 2', role: 'Principal' },
              { step: 'Stage 3', role: 'In-charge' },
            ].map((s) => (
              <div key={s.step} className="card-inset px-3 py-2.5">
                <p className="text-[10px] font-mono uppercase tracking-wider text-crest-700 font-semibold">
                  {s.step}
                </p>
                <p className="text-xs font-semibold text-ink-900 mt-0.5">{s.role}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Sign-in Card */}
        <div className="md:col-span-6 space-y-4">
          <div className="card p-6 sm:p-7 shadow-paper-lg">
            <h2 className="text-xl font-serif font-semibold text-ink-900">Sign in to your account</h2>
            <p className="text-xs text-ink-500 mt-1">Use your college credentials to access your role ledger.</p>

            <form onSubmit={handleSubmit} className="space-y-4 mt-5">
              <div>
                <label htmlFor="email" className="label">College Email</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input"
                  placeholder="you@college.edu"
                  required
                  autoFocus
                />
              </div>
              <div>
                <label htmlFor="password" className="label">Password</label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input"
                  placeholder="••••••••"
                  required
                />
              </div>
              <button
                id="login-submit"
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-2.5"
              >
                {submitting ? (
                  <>
                    <Spinner size="sm" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  'Sign In'
                )}
              </button>
            </form>
          </div>

          <div className="card p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400 text-center mb-2.5">
              Quick Demo Logins · Password: Password123!
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${acc.cls}`}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
