import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/admin.api';
import { venuesApi } from '../../api/venues.api';
import { AdminStats, Venue, User } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { SkeletonBox } from '../../components/ui/Spinner';
import { Modal } from '../../components/ui/Modal';
import { OnboardingBanner } from '../../components/ui/OnboardingBanner';
import { CampusMap } from '../../components/venue/CampusMap';
import toast from 'react-hot-toast';

export function AdminDashboard({ showMap = false }: { showMap?: boolean }) {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [incharges, setIncharges] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const [assignModal, setAssignModal] = useState<Venue | null>(null);
  const [selectedIncharge, setSelectedIncharge] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAll = () => {
    setLoading(true);
    Promise.all([adminApi.stats(), venuesApi.list(), adminApi.users()])
      .then(([sRes, vRes, uRes]) => {
        setStats(sRes.data);
        setVenues(vRes.data);
        setIncharges(uRes.data.filter((u) => u.role === 'VENUE_INCHARGE'));
      })
      .catch(() => toast.error('Failed to load admin console'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleVenueActive = async (venue: Venue) => {
    try {
      await venuesApi.update(venue._id, { isActive: !venue.isActive });
      toast.success(`${venue.name} ${venue.isActive ? 'deactivated' : 'activated'}`);
      loadAll();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModal || !selectedIncharge) return;
    setSaving(true);
    try {
      await venuesApi.update(assignModal._id, { inchargeId: selectedIncharge });
      toast.success('Venue in-charge updated');
      setAssignModal(null);
      loadAll();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to assign in-charge');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBox key={i} className="h-24" />
          ))}
        </div>
        <SkeletonBox className="h-72" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <OnboardingBanner user={user} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-widest text-crest-600 font-semibold">
            Registry Console
          </p>
          <h1 className="page-title mt-0.5">Admin Overview</h1>
          <p className="text-ink-500 text-sm mt-1">
            Manage venues, in-charge assignments, user accounts, and campus utilization counts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/venues" className="btn-secondary text-xs">Manage Venues</Link>
          <Link to="/admin/users" className="btn-primary text-xs">Manage Users</Link>
        </div>
      </div>

      {/* Stat Cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Users', value: stats.totalUsers, accent: 'text-ink-900' },
            { label: 'Active Venues', value: `${stats.activeVenues} / ${stats.totalVenues}`, accent: 'text-emerald-800' },
            { label: 'Pending Queue', value: stats.pendingBookings, accent: 'text-amber-800' },
            { label: 'Confirmed Events', value: stats.confirmedBookings, accent: 'text-sky-800' },
            { label: 'Total Bookings', value: stats.totalBookings, accent: 'text-ink-900' },
            { label: 'Rejected', value: stats.rejectedBookings, accent: 'text-red-800' },
            { label: 'Cancelled', value: stats.cancelledBookings, accent: 'text-ink-500' },
          ].map((card) => (
            <div key={card.label} className="card p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">{card.label}</p>
              <p className={`text-2xl font-serif font-bold mt-1 ${card.accent}`}>{card.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Venue & In-charge Assignment Table */}
        <div className="lg:col-span-2 card overflow-hidden">
          <div className="px-5 py-4 border-b border-paper-200 bg-paper-50/70 flex items-center justify-between">
            <h2 className="section-title">Venues & In-charge Assignment</h2>
            <Link to="/venues" className="text-xs font-semibold text-crest-700 hover:underline">
              Full Editor →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-paper-100/70 text-[11px] font-semibold uppercase tracking-wider text-ink-500 border-b border-paper-200">
                <tr>
                  <th className="px-4 py-3">Venue</th>
                  <th className="px-4 py-3">Capacity</th>
                  <th className="px-4 py-3">In-charge</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-200">
                {venues.map((v) => {
                  const ic = typeof v.inchargeId === 'object' ? v.inchargeId : null;
                  return (
                    <tr key={v._id} className="hover:bg-paper-50/60">
                      <td className="px-4 py-3">
                        <Link to={`/venues/${v._id}`} className="font-semibold text-ink-900 hover:text-crest-600">
                          {v.name}
                        </Link>
                        <p className="text-xs text-ink-500">{v.location}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-ink-700">{v.capacity}</td>
                      <td className="px-4 py-3 text-ink-700">{ic ? ic.name : 'Unassigned'}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`badge ${
                            v.isActive
                              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                              : 'bg-paper-100 text-ink-500 border-paper-300'
                          }`}
                        >
                          {v.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setAssignModal(v);
                            setSelectedIncharge(
                              typeof v.inchargeId === 'object' ? v.inchargeId._id : v.inchargeId
                            );
                          }}
                          className="text-xs font-semibold text-crest-700 hover:underline"
                        >
                          Assign
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleVenueActive(v)}
                          className="text-xs font-semibold text-ink-500 hover:text-ink-900"
                        >
                          {v.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Department Breakdown */}
        <div className="card p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <h2 className="section-title">Bookings by Department</h2>
            {!stats || stats.byDepartment.length === 0 ? (
              <p className="text-sm text-ink-500">No bookings recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {stats.byDepartment.map((d) => (
                  <div key={d._id || 'Unknown'} className="flex items-center justify-between py-1.5 border-b border-paper-100 last:border-b-0">
                    <span className="text-sm font-medium text-ink-800">{d._id || 'Unassigned'}</span>
                    <span className="badge bg-crest-50 text-crest-800 border-crest-200 font-mono">
                      {d.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="card-inset p-3.5 text-xs text-ink-500 leading-relaxed">
            Governance rule: Admin accounts manage users and venues only and cannot approve, reject, or skip approval stages.
          </div>
        </div>
      </div>

      {showMap && <CampusMap />}

      {/* Assign In-charge Modal */}
      <Modal
        open={!!assignModal}
        onClose={() => setAssignModal(null)}
        title={`Assign In-charge · ${assignModal?.name}`}
        size="sm"
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <div>
            <label className="label">Venue In-charge</label>
            <select
              required
              className="input"
              value={selectedIncharge}
              onChange={(e) => setSelectedIncharge(e.target.value)}
            >
              <option value="">Select user</option>
              {incharges.map((ic) => (
                <option key={ic._id} value={ic._id}>
                  {ic.name} ({ic.email})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAssignModal(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Update Assignment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
