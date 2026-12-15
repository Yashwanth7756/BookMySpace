import React, { useEffect, useState } from 'react';
import { adminApi } from '../../api/admin.api';
import { User, UserRole } from '../../types';
import { RoleBadge } from '../../components/ui/Badge';
import { SkeletonBox } from '../../components/ui/Spinner';
import { Modal } from '../../components/ui/Modal';
import toast from 'react-hot-toast';

const ROLES: UserRole[] = ['ORGANIZER', 'HOD', 'PRINCIPAL', 'VENUE_INCHARGE', 'ADMIN'];

export function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    department: '',
    role: 'ORGANIZER' as UserRole,
  });

  const loadUsers = () => {
    setLoading(true);
    adminApi
      .users()
      .then((res) => setUsers(res.data))
      .catch(() => toast.error('Failed to load users'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.createUser({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        department: form.department.trim(),
        role: form.role,
      });
      toast.success('User created');
      setModalOpen(false);
      setForm({ name: '', email: '', password: '', department: '', role: 'ORGANIZER' });
      loadUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create user');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-widest text-crest-600 font-semibold">
            Directory Administration
          </p>
          <h1 className="page-title mt-0.5">User Management</h1>
          <p className="text-ink-500 text-sm mt-1">
            Provision and inspect campus accounts across all 5 roles.
          </p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
          + Create User
        </button>
      </div>

      {loading ? (
        <div className="card p-5 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonBox key={i} className="h-12" />
          ))}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-paper-100/80 text-[11px] font-semibold uppercase tracking-wider text-ink-500 border-b border-paper-200">
                <tr>
                  <th className="px-5 py-3.5">Name</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-200">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-paper-50/70">
                    <td className="px-5 py-3.5 font-semibold text-ink-900">{u.name}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-ink-700">{u.email}</td>
                    <td className="px-5 py-3.5 text-ink-500">{u.department || '—'}</td>
                    <td className="px-5 py-3.5"><RoleBadge role={u.role} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create New User">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label">Full Name</label>
            <input
              required
              minLength={2}
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Dr. Kavita Rao"
            />
          </div>
          <div>
            <label className="label">Email</label>
            <input
              type="email"
              required
              className="input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="name@college.edu"
            />
          </div>
          <div>
            <label className="label">Password (min 8 characters)</label>
            <input
              type="password"
              required
              minLength={8}
              className="input"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Role</label>
              <select
                className="input"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Department</label>
              <input
                className="input"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                placeholder="e.g., Computer Science"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
