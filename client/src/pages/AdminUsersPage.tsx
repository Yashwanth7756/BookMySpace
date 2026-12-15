import React, { useEffect, useState } from 'react';
import { MagnifyingGlass, Plus } from '@phosphor-icons/react';
import { adminApi } from '../api/admin.api';
import { venuesApi } from '../api/venues.api';
import { User, Venue, UserRole } from '../types';
import { Modal } from '../components/transit/Modal';
import toast from 'react-hot-toast';

export function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [userQuery, setUserQuery] = useState('');
  const [venueQuery, setVenueQuery] = useState('');

  const [userModal, setUserModal] = useState(false);
  const [venueModal, setVenueModal] = useState(false);

  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: 'Password123!',
    department: 'Computer Science',
    role: 'ORGANIZER' as UserRole,
  });

  const [venueForm, setVenueForm] = useState({
    name: '',
    location: '',
    capacity: 100,
    facilitiesText: 'Projector, AC',
    open: '08:00',
    close: '20:00',
    inchargeId: '',
  });

  const load = () => {
    Promise.all([adminApi.users(), venuesApi.list()]).then(([uRes, vRes]) => {
      setUsers(uRes.data);
      setVenues(vRes.data);
      const firstIncharge = uRes.data.find((u) => u.role === 'VENUE_INCHARGE');
      if (firstIncharge) {
        setVenueForm((prev) => ({ ...prev, inchargeId: prev.inchargeId || firstIncharge._id }));
      }
    });
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createUser(userForm);
      toast.success('User created.');
      setUserModal(false);
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not create user.');
    }
  };

  const handleCreateVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await venuesApi.create({
        name: venueForm.name.trim(),
        location: venueForm.location.trim(),
        capacity: Number(venueForm.capacity),
        facilities: venueForm.facilitiesText.split(',').map((s) => s.trim()).filter(Boolean),
        operatingHours: { open: venueForm.open, close: venueForm.close },
        inchargeId: venueForm.inchargeId,
        isActive: true,
      });
      toast.success('Venue created.');
      setVenueModal(false);
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not create venue.');
    }
  };

  const incharges = users.filter((u) => u.role === 'VENUE_INCHARGE');
  const filteredUsers = users.filter((u) =>
    `${u.name} ${u.email} ${u.role}`.toLowerCase().includes(userQuery.trim().toLowerCase())
  );
  const filteredVenues = venues.filter((v) =>
    `${v.name} ${v.location}`.toLowerCase().includes(venueQuery.trim().toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="transit-card p-4 bg-surface text-sm text-muted">
        Admin manages venues and user accounts. Admin cannot approve bookings or skip approval stages.
      </div>

      {/* Venues table */}
      <section className="transit-card overflow-hidden">
        <div className="p-6 border-b border-edge flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-ink">Venues</h2>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={venueQuery}
                onChange={(e) => setVenueQuery(e.target.value)}
                placeholder="Search venues"
                className="pl-9 pr-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
              />
            </div>
            <button type="button" onClick={() => setVenueModal(true)} className="btn-primary">
              <Plus size={16} weight="bold" aria-hidden="true" />
              <span>Add venue</span>
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-edge text-xs text-muted">
                <th className="py-3 px-6">Venue</th>
                <th className="py-3 px-6">Location</th>
                <th className="py-3 px-6">Capacity</th>
                <th className="py-3 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge text-sm">
              {filteredVenues.map((v) => (
                <tr key={v._id}>
                  <td className="py-3 px-6 font-medium text-ink">{v.name}</td>
                  <td className="py-3 px-6 text-muted">{v.location}</td>
                  <td className="py-3 px-6 font-mono text-ink">{v.capacity}</td>
                  <td className="py-3 px-6 text-ink">{v.isActive ? 'Active' : 'Inactive'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Users table */}
      <section className="transit-card overflow-hidden">
        <div className="p-6 border-b border-edge flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-ink">Users</h2>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="Search users"
                className="pl-9 pr-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
              />
            </div>
            <button type="button" onClick={() => setUserModal(true)} className="btn-primary">
              <Plus size={16} weight="bold" aria-hidden="true" />
              <span>Add user</span>
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-edge text-xs text-muted">
                <th className="py-3 px-6">Name</th>
                <th className="py-3 px-6">Email</th>
                <th className="py-3 px-6">Department</th>
                <th className="py-3 px-6">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge text-sm">
              {filteredUsers.map((u) => (
                <tr key={u._id}>
                  <td className="py-3 px-6 font-medium text-ink">{u.name}</td>
                  <td className="py-3 px-6 font-mono text-muted">{u.email}</td>
                  <td className="py-3 px-6 text-muted">{u.department || 'Campus'}</td>
                  <td className="py-3 px-6 text-ink">{u.role.replace('_', ' ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal open={userModal} onClose={() => setUserModal(false)} title="Create user">
        <form onSubmit={handleCreateUser} className="space-y-4">
          <input
            required
            placeholder="Full name"
            value={userForm.name}
            onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
            className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
          />
          <input
            required
            type="email"
            placeholder="Email"
            value={userForm.email}
            onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
            className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
          />
          <input
            placeholder="Department"
            value={userForm.department}
            onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
            className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
          />
          <select
            value={userForm.role}
            onChange={(e) => setUserForm({ ...userForm, role: e.target.value as UserRole })}
            className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
          >
            <option value="ORGANIZER">Organizer</option>
            <option value="HOD">HOD</option>
            <option value="PRINCIPAL">Principal</option>
            <option value="VENUE_INCHARGE">Venue Incharge</option>
            <option value="ADMIN">Admin</option>
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setUserModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create</button>
          </div>
        </form>
      </Modal>

      <Modal open={venueModal} onClose={() => setVenueModal(false)} title="Create venue">
        <form onSubmit={handleCreateVenue} className="space-y-4">
          <input
            required
            placeholder="Venue name"
            value={venueForm.name}
            onChange={(e) => setVenueForm({ ...venueForm, name: e.target.value })}
            className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
          />
          <input
            required
            placeholder="Location"
            value={venueForm.location}
            onChange={(e) => setVenueForm({ ...venueForm, location: e.target.value })}
            className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
          />
          <input
            required
            type="number"
            min={1}
            placeholder="Capacity"
            value={venueForm.capacity}
            onChange={(e) => setVenueForm({ ...venueForm, capacity: Number(e.target.value) })}
            className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
          />
          <select
            value={venueForm.inchargeId}
            onChange={(e) => setVenueForm({ ...venueForm, inchargeId: e.target.value })}
            className="w-full px-3 py-2 bg-surface border border-edge rounded-lg text-sm text-ink"
          >
            {incharges.map((inc) => (
              <option key={inc._id} value={inc._id}>{inc.name}</option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setVenueModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
