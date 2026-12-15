import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { venuesApi } from '../../api/venues.api';
import { adminApi } from '../../api/admin.api';
import { Venue, User, Booking } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { CardSkeletonGrid } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { getTodayIST, minutesToHHMM, getNowMinutesIST, toMinutes } from '../../utils/dateHelpers';
import { computeLiveVenueStatus, fuzzyMatchVenue } from '../../utils/availabilityHelpers';
import { VenuePhotoBanner } from '../../components/ui/VenuePhotoBanner';
import toast from 'react-hot-toast';

export function VenueListPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isOrganizer = user?.role === 'ORGANIZER';

  const [venues, setVenues] = useState<Venue[]>([]);
  const [incharges, setIncharges] = useState<User[]>([]);
  const [todayBookingsMap, setTodayBookingsMap] = useState<Record<string, Booking[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Smart Venue Finder filters
  const [search, setSearch] = useState('');
  const [minCapacity, setMinCapacity] = useState<number>(0);
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
  const [freeFilterEnabled, setFreeFilterEnabled] = useState(false);

  const defaultHour = Math.min(21, Math.max(8, Math.floor(getNowMinutesIST() / 60)));
  const [freeDate, setFreeDate] = useState(getTodayIST());
  const [freeStart, setFreeStart] = useState(minutesToHHMM(defaultHour * 60));
  const [freeEnd, setFreeEnd] = useState(minutesToHHMM((defaultHour + 1) * 60));
  const [slotBookingsMap, setSlotBookingsMap] = useState<Record<string, Booking[]>>({});
  const [checkingFree, setCheckingFree] = useState(false);

  // Admin Create/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    location: '',
    capacity: 100,
    facilitiesText: '',
    open: '08:00',
    close: '20:00',
    inchargeId: '',
    isActive: true,
  });

  const loadVenues = () => {
    setLoading(true);
    setError('');
    const today = getTodayIST();
    venuesApi
      .list()
      .then(async (res) => {
        setVenues(res.data);
        const entries = await Promise.all(
          res.data.map((v) =>
            venuesApi
              .availability(v._id, today)
              .then((r) => [v._id, r.data] as const)
              .catch(() => [v._id, [] as Booking[]] as const)
          )
        );
        const map = Object.fromEntries(entries);
        setTodayBookingsMap(map);
        setSlotBookingsMap(map);
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load venues'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadVenues();
    if (isAdmin) {
      adminApi
        .users()
        .then((res) => setIncharges(res.data.filter((u) => u.role === 'VENUE_INCHARGE')))
        .catch(() => {});
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!freeFilterEnabled || venues.length === 0 || !freeDate) return;
    if (freeDate === getTodayIST() && Object.keys(todayBookingsMap).length > 0) {
      setSlotBookingsMap(todayBookingsMap);
      return;
    }
    setCheckingFree(true);
    Promise.all(
      venues.map((v) =>
        venuesApi
          .availability(v._id, freeDate)
          .then((r) => [v._id, r.data] as const)
          .catch(() => [v._id, [] as Booking[]] as const)
      )
    )
      .then((entries) => setSlotBookingsMap(Object.fromEntries(entries)))
      .finally(() => setCheckingFree(false));
  }, [freeFilterEnabled, freeDate, venues, todayBookingsMap]);

  const allFacilities = useMemo(() => {
    const set = new Set<string>();
    venues.forEach((v) => v.facilities.forEach((f) => set.add(f)));
    return Array.from(set).sort();
  }, [venues]);

  const toggleFacilityFilter = (facility: string) => {
    setSelectedFacilities((prev) =>
      prev.includes(facility) ? prev.filter((f) => f !== facility) : [...prev, facility]
    );
  };

  const isFreeInWindow = (v: Venue): boolean => {
    if (!v.isActive) return false;
    if (freeEnd <= freeStart) return false;
    const startMin = toMinutes(freeStart);
    const endMin = toMinutes(freeEnd);
    const openMin = toMinutes(v.operatingHours.open);
    const closeMin = toMinutes(v.operatingHours.close);
    if (startMin < openMin || endMin > closeMin) return false;

    const reqStart = new Date(`${freeDate}T${freeStart}:00+05:30`);
    const reqEnd = new Date(`${freeDate}T${freeEnd}:00+05:30`);
    const bookings = slotBookingsMap[v._id] || [];
    return !bookings.some((b) => new Date(b.startDateTime) < reqEnd && new Date(b.endDateTime) > reqStart);
  };

  const filtered = venues.filter((v) => {
    if (!fuzzyMatchVenue(search, v)) return false;
    if (minCapacity > 0 && v.capacity < minCapacity) return false;
    if (selectedFacilities.length > 0) {
      const hasAll = selectedFacilities.every((f) => v.facilities.includes(f));
      if (!hasAll) return false;
    }
    if (freeFilterEnabled && !isFreeInWindow(v)) return false;
    return true;
  });

  const openCreateModal = () => {
    setEditingVenue(null);
    setForm({
      name: '',
      location: '',
      capacity: 100,
      facilitiesText: 'Projector, AC, Sound System',
      open: '08:00',
      close: '20:00',
      inchargeId: incharges[0]?._id || '',
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (v: Venue) => {
    setEditingVenue(v);
    setForm({
      name: v.name,
      location: v.location,
      capacity: v.capacity,
      facilitiesText: v.facilities.join(', '),
      open: v.operatingHours.open,
      close: v.operatingHours.close,
      inchargeId: typeof v.inchargeId === 'object' ? v.inchargeId._id : v.inchargeId,
      isActive: v.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.inchargeId) {
      toast.error('Please select a Venue In-charge');
      return;
    }
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      location: form.location.trim(),
      capacity: Number(form.capacity),
      facilities: form.facilitiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      operatingHours: { open: form.open, close: form.close },
      inchargeId: form.inchargeId,
      isActive: form.isActive,
    };
    try {
      if (editingVenue) {
        await venuesApi.update(editingVenue._id, payload);
        toast.success('Venue updated');
      } else {
        await venuesApi.create(payload);
        toast.success('Venue created');
      }
      setModalOpen(false);
      loadVenues();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save venue');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-widest text-crest-600 font-semibold">
            Smart Venue Finder
          </p>
          <h1 className="page-title mt-0.5">Campus Venues</h1>
          <p className="text-ink-500 text-sm mt-1">
            Filter by name, minimum seating, facilities, or live open time windows.
          </p>
        </div>
        {isAdmin && (
          <button type="button" onClick={openCreateModal} className="btn-primary">
            + Add Venue
          </button>
        )}
      </div>

      {/* Smart Finder Bar */}
      <div className="card p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label htmlFor="venue-search" className="label">Search Name / Location</label>
            <input
              id="venue-search"
              type="text"
              placeholder="e.g., auditorium, sem 1, block b..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input"
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="min-capacity" className="label">Min Capacity</label>
            <select
              id="min-capacity"
              className="input"
              value={minCapacity}
              onChange={(e) => setMinCapacity(Number(e.target.value))}
            >
              <option value={0}>Any capacity</option>
              <option value={50}>50+ seats</option>
              <option value={100}>100+ seats</option>
              <option value={150}>150+ seats</option>
              <option value={500}>500+ seats</option>
            </select>
          </div>
          <div className="sm:col-span-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFreeFilterEnabled((v) => !v)}
              aria-pressed={freeFilterEnabled}
              className={`flex-1 py-2.5 px-3.5 rounded-xl border text-sm font-semibold transition-all ${
                freeFilterEnabled
                  ? 'bg-emerald-700 text-white border-emerald-800 shadow-sm'
                  : 'bg-paper-50 text-ink-900 border-paper-300 hover:bg-paper-100'
              }`}
            >
              {freeFilterEnabled ? '✓ Free at this time' : 'Filter: Free at time'}
            </button>
            {(search || minCapacity > 0 || selectedFacilities.length > 0 || freeFilterEnabled) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setMinCapacity(0);
                  setSelectedFacilities([]);
                  setFreeFilterEnabled(false);
                }}
                className="btn-secondary px-3 py-2.5 text-xs"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {freeFilterEnabled && (
          <div className="card-inset p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label htmlFor="free-date" className="label">Date (IST)</label>
              <input
                id="free-date"
                type="date"
                className="input py-2 text-xs font-mono"
                value={freeDate}
                onChange={(e) => setFreeDate(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="free-start" className="label">From</label>
              <input
                id="free-start"
                type="time"
                className="input py-2 text-xs font-mono"
                value={freeStart}
                onChange={(e) => setFreeStart(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="free-end" className="label">To</label>
              <input
                id="free-end"
                type="time"
                className="input py-2 text-xs font-mono"
                value={freeEnd}
                onChange={(e) => setFreeEnd(e.target.value)}
              />
            </div>
          </div>
        )}

        {allFacilities.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-400 mr-1">
              Facilities:
            </span>
            {allFacilities.map((f) => {
              const active = selectedFacilities.includes(f);
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleFacilityFilter(f)}
                  className={`px-3 py-1 rounded-full border text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-crest-600 text-white border-crest-700'
                      : 'bg-paper-50 text-ink-700 border-paper-300 hover:bg-paper-100'
                  }`}
                >
                  {active ? '✓ ' : ''}{f}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Results */}
      {loading || checkingFree ? (
        <CardSkeletonGrid count={4} />
      ) : error ? (
        <div className="card p-6 text-center text-red-700">{error}</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="🏛️"
          title="No matching venues"
          description="Try widening your capacity, facility, or free-time filters."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((venue) => {
            const incharge = typeof venue.inchargeId === 'object' ? venue.inchargeId : null;
            const live = computeLiveVenueStatus(venue, todayBookingsMap[venue._id] || []);
            const badgeStyle =
              live.state === 'FREE'
                ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                : live.state === 'PENDING'
                ? 'bg-amber-50 text-amber-900 border-amber-300'
                : live.state === 'BOOKED'
                ? 'bg-sky-50 text-sky-900 border-sky-300'
                : 'bg-paper-100 text-ink-500 border-paper-300';

            return (
              <article key={venue._id} className="card p-5 flex flex-col justify-between hover:border-paper-300 transition-all">
                <div>
                  <VenuePhotoBanner venueName={venue.name} className="h-36 mb-4" />
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-serif font-semibold text-ink-900">{venue.name}</h2>
                      <p className="text-sm text-ink-500">{venue.location}</p>
                    </div>
                    <span className={`badge shrink-0 ${badgeStyle}`}>{live.label}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
                    <div className="card-inset p-3">
                      <p className="text-[11px] uppercase tracking-wider text-ink-400 font-semibold">Capacity</p>
                      <p className="font-bold text-ink-900 mt-0.5">{venue.capacity} seats</p>
                    </div>
                    <div className="card-inset p-3">
                      <p className="text-[11px] uppercase tracking-wider text-ink-400 font-semibold">Hours (IST)</p>
                      <p className="font-mono font-semibold text-ink-900 mt-0.5">
                        {venue.operatingHours.open} – {venue.operatingHours.close}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-ink-500 mt-3">
                    Next free today: <span className="font-mono font-semibold text-emerald-800">{live.nextFreeSlot}</span>
                    {incharge && (
                      <>
                        {' · '}In-charge: <span className="font-semibold text-ink-800">{incharge.name}</span>
                      </>
                    )}
                  </p>

                  {venue.facilities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {venue.facilities.map((f) => (
                        <span
                          key={f}
                          className="px-2.5 py-0.5 bg-paper-50 border border-paper-200 rounded-md text-xs font-medium text-ink-700"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 mt-5 pt-4 border-t border-paper-200">
                  <Link to={`/panel/${venue._id}`} className="btn-secondary text-xs px-3 py-2">
                    Door Panel
                  </Link>
                  <Link to={`/venues/${venue._id}`} className="btn-secondary text-xs px-3 py-2">
                    Availability
                  </Link>
                  {isOrganizer && venue.isActive && (
                    <Link
                      to={
                        freeFilterEnabled
                          ? `/bookings/new?venueId=${venue._id}&date=${freeDate}&start=${freeStart}&end=${freeEnd}`
                          : `/bookings/new?venueId=${venue._id}`
                      }
                      className="btn-primary text-xs px-3.5 py-2"
                    >
                      Book Venue
                    </Link>
                  )}
                  {isAdmin && (
                    <button type="button" onClick={() => openEditModal(venue)} className="btn-primary text-xs px-3.5 py-2">
                      Edit
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Admin Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingVenue ? `Edit ${editingVenue.name}` : 'Add New Venue'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Venue Name</label>
            <input
              required
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Main Auditorium"
            />
          </div>
          <div>
            <label className="label">Location</label>
            <input
              required
              className="input"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g., Block A, Ground Floor"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Capacity</label>
              <input
                type="number"
                min={1}
                required
                className="input"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="label">Open (IST)</label>
              <input
                type="time"
                required
                className="input"
                value={form.open}
                onChange={(e) => setForm({ ...form, open: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Close (IST)</label>
              <input
                type="time"
                required
                className="input"
                value={form.close}
                onChange={(e) => setForm({ ...form, close: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="label">Facilities (comma-separated)</label>
            <input
              className="input"
              value={form.facilitiesText}
              onChange={(e) => setForm({ ...form, facilitiesText: e.target.value })}
              placeholder="Projector, Sound System, AC"
            />
          </div>
          <div>
            <label className="label">Assigned Venue In-charge</label>
            <select
              required
              className="input"
              value={form.inchargeId}
              onChange={(e) => setForm({ ...form, inchargeId: e.target.value })}
            >
              <option value="">Select Venue In-charge</option>
              {incharges.map((ic) => (
                <option key={ic._id} value={ic._id}>
                  {ic.name} ({ic.email})
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="rounded border-paper-300 text-crest-600 focus:ring-crest-600"
            />
            Venue is active and open for bookings
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingVenue ? 'Save Changes' : 'Create Venue'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
