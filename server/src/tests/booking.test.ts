import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import mongoose, { Types } from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { Venue } from '../models/Venue';
import { Booking } from '../models/Booking';
import { Approval } from '../models/Approval';
import { Notification } from '../models/Notification';
import { createBooking } from '../services/booking.service';
import { approveBooking, rejectBooking, getPendingForUser } from '../services/approval.service';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../index';
import { env } from '../config/env';

// --- Test setup: in-memory MongoDB replica set for transaction support ---
let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const uri = replSet.getUri();
  await mongoose.connect(uri);
}, 30000);

afterAll(async () => {
  await mongoose.disconnect();
  await replSet.stop();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Venue.deleteMany({});
  await Booking.deleteMany({});
  await Approval.deleteMany({});
  await Notification.deleteMany({});
});

// ─── Helpers ────────────────────────────────────────────────────────────────

async function makeUser(overrides: Partial<{
  email: string; role: string; department: string; name: string;
}> = {}) {
  return User.create({
    name: overrides.name ?? 'Test User',
    email: overrides.email ?? `user+${Date.now()}@test.com`,
    passwordHash: await bcrypt.hash('Password123!', 4),
    department: overrides.department ?? 'Computer Science',
    role: overrides.role ?? 'ORGANIZER',
  });
}

async function makeVenue(inchargeId: Types.ObjectId) {
  return Venue.create({
    name: 'Test Hall',
    location: 'Block A',
    capacity: 200,
    facilities: ['Projector'],
    operatingHours: { open: '08:00', close: '22:00' },
    inchargeId,
    isActive: true,
  });
}

function makeSlot(dateStr: string, startHour: number, endHour: number) {
  return {
    startDateTime: `${dateStr}T${String(startHour).padStart(2, '0')}:00:00+05:30`,
    endDateTime: `${dateStr}T${String(endHour).padStart(2, '0')}:00:00+05:30`,
  };
}

// ─── Test suite ────────────────────────────────────────────────────────────

describe('Booking: overlap detection', () => {
  it('rejects a booking that overlaps an existing PENDING_HOD booking', async () => {
    const incharge = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic@test.com' });
    const venue = await makeVenue(incharge._id as Types.ObjectId);
    const organizer = await makeUser({ role: 'ORGANIZER' });

    const bookingInput = (slot: ReturnType<typeof makeSlot>) => ({
      eventName: 'Event',
      eventType: 'Academic',
      description: 'A test event description here',
      venueId: venue._id.toString(),
      expectedParticipants: 50,
      facilitiesRequired: [],
      specialRequirements: '',
      ...slot,
    });

    // First booking: 10:00 – 12:00 IST
    await createBooking(bookingInput(makeSlot('2025-06-15', 10, 12)), organizer as any);

    // Overlapping booking: 11:00 – 13:00 IST — should throw
    await expect(
      createBooking(bookingInput(makeSlot('2025-06-15', 11, 13)), organizer as any)
    ).rejects.toThrow(/already booked/i);
  });

  it('rejects overlap against a CONFIRMED booking', async () => {
    const incharge = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic2@test.com' });
    const venue = await makeVenue(incharge._id as Types.ObjectId);
    const organizer = await makeUser({ role: 'ORGANIZER', email: 'org2@test.com' });

    // Create first booking and manually set to CONFIRMED
    const first = await createBooking({
      eventName: 'Event',
      eventType: 'Academic',
      description: 'A test event description here',
      venueId: venue._id.toString(),
      expectedParticipants: 50,
      facilitiesRequired: [],
      specialRequirements: '',
      ...makeSlot('2025-06-16', 9, 11),
    }, organizer as any);

    await Booking.findByIdAndUpdate((first as any)._id, { status: 'CONFIRMED' });

    // Another booking that overlaps with the confirmed one
    await expect(
      createBooking({
        eventName: 'Event 2',
        eventType: 'Cultural',
        description: 'Another test description here',
        venueId: venue._id.toString(),
        expectedParticipants: 30,
        facilitiesRequired: [],
        specialRequirements: '',
        ...makeSlot('2025-06-16', 10, 12),
      }, organizer as any)
    ).rejects.toThrow(/already booked/i);
  });
});

describe('Booking: adjacent slots allowed', () => {
  it('allows a booking from 12:00-14:00 when 10:00-12:00 exists', async () => {
    const incharge = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic3@test.com' });
    const venue = await makeVenue(incharge._id as Types.ObjectId);
    const organizer = await makeUser({ role: 'ORGANIZER', email: 'org3@test.com' });

    const base = {
      eventType: 'Academic',
      description: 'A test event description here',
      venueId: venue._id.toString(),
      expectedParticipants: 50,
      facilitiesRequired: [],
      specialRequirements: '',
    };

    await createBooking({ ...base, eventName: 'Morning Event', ...makeSlot('2025-06-17', 10, 12) }, organizer as any);
    
    // Adjacent, should NOT throw
    await expect(
      createBooking({ ...base, eventName: 'Afternoon Event', ...makeSlot('2025-06-17', 12, 14) }, organizer as any)
    ).resolves.toBeDefined();
  });
});

describe('Approval: out-of-order blocked', () => {
  it('prevents Principal from approving a PENDING_HOD booking', async () => {
    const incharge = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic4@test.com' });
    const venue = await makeVenue(incharge._id as Types.ObjectId);
    const organizer = await makeUser({ role: 'ORGANIZER', email: 'org4@test.com' });
    const principal = await makeUser({ role: 'PRINCIPAL', email: 'pr@test.com', department: '' });

    const booking = await createBooking({
      eventName: 'Event',
      eventType: 'Academic',
      description: 'A test event description here',
      venueId: venue._id.toString(),
      expectedParticipants: 50,
      facilitiesRequired: [],
      specialRequirements: '',
      ...makeSlot('2025-06-18', 10, 12),
    }, organizer as any);

    // Booking is PENDING_HOD — Principal cannot approve
    await expect(
      approveBooking((booking as any)._id.toString(), principal._id.toString(), 'PRINCIPAL', 'Looks good')
    ).rejects.toThrow(/PENDING_HOD|Only HOD/i);
  });
});

describe('Approval: wrong-role blocked', () => {
  it('prevents ORGANIZER and wrong-department HOD from calling approve', async () => {
    const incharge = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic5@test.com' });
    const venue = await makeVenue(incharge._id as Types.ObjectId);
    const organizer = await makeUser({ role: 'ORGANIZER', email: 'org5@test.com', department: 'Computer Science' });
    const wrongDeptHod = await makeUser({ role: 'HOD', email: 'hod5@test.com', department: 'Electronics' });

    const booking = await createBooking({
      eventName: 'Event',
      eventType: 'Academic',
      description: 'Test description here for the event',
      venueId: venue._id.toString(),
      expectedParticipants: 50,
      facilitiesRequired: [],
      specialRequirements: '',
      ...makeSlot('2025-06-19', 10, 12),
    }, organizer as any);

    // ORGANIZER cannot approve at service level
    await expect(
      approveBooking(
        (booking as any)._id.toString(),
        organizer._id.toString(),
        'ORGANIZER',
        'self approve'
      )
    ).rejects.toThrow(/Only HOD/i);

    // HOD of WRONG department cannot approve
    await expect(
      approveBooking(
        (booking as any)._id.toString(),
        wrongDeptHod._id.toString(),
        'HOD',
        'comments'
      )
    ).rejects.toThrow(/department/i);
  });
});

describe('Approval: rejection reason required', () => {
  it('throws when rejection comments are too short', async () => {
    const incharge = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic6@test.com' });
    const venue = await makeVenue(incharge._id as Types.ObjectId);
    const organizer = await makeUser({ role: 'ORGANIZER', email: 'org6@test.com' });
    const hod = await makeUser({ role: 'HOD', email: 'hod6@test.com' });

    const booking = await createBooking({
      eventName: 'Event',
      eventType: 'Academic',
      description: 'Test description here for the event',
      venueId: venue._id.toString(),
      expectedParticipants: 50,
      facilitiesRequired: [],
      specialRequirements: '',
      ...makeSlot('2025-06-20', 10, 12),
    }, organizer as any);

    await expect(
      rejectBooking(
        (booking as any)._id.toString(),
        hod._id.toString(),
        'HOD',
        'No' // too short
      )
    ).rejects.toThrow(/reason|5 characters/i);
  });
});

describe('Admin: cannot approve', () => {
  it('throws when admin tries to approve a booking', async () => {
    const incharge = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic7@test.com' });
    const venue = await makeVenue(incharge._id as Types.ObjectId);
    const organizer = await makeUser({ role: 'ORGANIZER', email: 'org7@test.com' });
    const admin = await makeUser({ role: 'ADMIN', email: 'adm7@test.com', department: '' });

    const booking = await createBooking({
      eventName: 'Event',
      eventType: 'Academic',
      description: 'Test description here for the event',
      venueId: venue._id.toString(),
      expectedParticipants: 50,
      facilitiesRequired: [],
      specialRequirements: '',
      ...makeSlot('2025-06-21', 10, 12),
    }, organizer as any);

    await expect(
      approveBooking((booking as any)._id.toString(), admin._id.toString(), 'ADMIN', '')
    ).rejects.toThrow(/Admin cannot/i);
  });
});

describe('Concurrency: race-safe booking', () => {
  it('only allows one booking when two concurrent requests target the same slot', async () => {
    const incharge = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic8@test.com' });
    const venue = await makeVenue(incharge._id as Types.ObjectId);
    const org1 = await makeUser({ role: 'ORGANIZER', email: 'org8a@test.com' });
    const org2 = await makeUser({ role: 'ORGANIZER', email: 'org8b@test.com', department: 'Computer Science' });

    const bookingPayload = {
      eventName: 'Race Event',
      eventType: 'Academic',
      description: 'Concurrent booking race condition test event',
      venueId: venue._id.toString(),
      expectedParticipants: 50,
      facilitiesRequired: [] as string[],
      specialRequirements: '',
      ...makeSlot('2025-06-22', 10, 12),
    };

    // Fire both simultaneously
    const results = await Promise.allSettled([
      createBooking(bookingPayload, org1 as any),
      createBooking(bookingPayload, org2 as any),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    // Confirm exactly one booking exists in DB
    const count = await Booking.countDocuments({ venueId: venue._id });
    expect(count).toBe(1);
  }, 15000);
});

describe('API Middleware & Sequential Workflow Integration', () => {
  const signToken = (userId: string) =>
    jwt.sign({ userId }, env.JWT_SECRET, { expiresIn: '1h' });

  it('blocks ADMIN and ORGANIZER at route middleware when calling approve, and enforces full 3-stage approval', async () => {
    const incharge = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic_api@test.com', department: '' });
    const venue = await makeVenue(incharge._id as Types.ObjectId);
    const organizer = await makeUser({ role: 'ORGANIZER', email: 'org_api@test.com', department: 'Computer Science' });
    const hodCS = await makeUser({ role: 'HOD', email: 'hod_cs_api@test.com', department: 'Computer Science' });
    const hodEC = await makeUser({ role: 'HOD', email: 'hod_ec_api@test.com', department: 'Electronics' });
    const principal = await makeUser({ role: 'PRINCIPAL', email: 'prin_api@test.com', department: '' });
    const admin = await makeUser({ role: 'ADMIN', email: 'adm_api@test.com', department: '' });

    // Create booking via API
    const createRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${signToken(organizer._id.toString())}`)
      .send({
        eventName: 'Annual Tech Fest',
        eventType: 'Technical',
        description: 'Departmental technical festival in main hall',
        venueId: venue._id.toString(),
        expectedParticipants: 100,
        facilitiesRequired: ['Projector'],
        specialRequirements: '',
        ...makeSlot('2025-07-10', 10, 12),
      });
    expect(createRes.status).toBe(201);
    const bookingId = createRes.body._id;
    expect(createRes.body.status).toBe('PENDING_HOD');

    // ADMIN cannot approve (403)
    const adminApprove = await request(app)
      .post(`/api/bookings/${bookingId}/approve`)
      .set('Authorization', `Bearer ${signToken(admin._id.toString())}`)
      .send({ comments: 'Bypass attempt' });
    expect(adminApprove.status).toBe(403);

    // ORGANIZER cannot approve (403)
    const orgApprove = await request(app)
      .post(`/api/bookings/${bookingId}/approve`)
      .set('Authorization', `Bearer ${signToken(organizer._id.toString())}`)
      .send({ comments: 'Self approve' });
    expect(orgApprove.status).toBe(403);

    // Wrong department HOD cannot approve (400/403)
    const wrongHodApprove = await request(app)
      .post(`/api/bookings/${bookingId}/approve`)
      .set('Authorization', `Bearer ${signToken(hodEC._id.toString())}`)
      .send({ comments: 'Wrong dept' });
    expect(wrongHodApprove.status).toBeGreaterThanOrEqual(400);

    // Out-of-order: Principal cannot approve while PENDING_HOD
    const earlyPrincipal = await request(app)
      .post(`/api/bookings/${bookingId}/approve`)
      .set('Authorization', `Bearer ${signToken(principal._id.toString())}`)
      .send({ comments: 'Too early' });
    expect(earlyPrincipal.status).toBe(403);

    // Stage 1: CS HOD approves -> PENDING_PRINCIPAL
    const hodApprove = await request(app)
      .post(`/api/bookings/${bookingId}/approve`)
      .set('Authorization', `Bearer ${signToken(hodCS._id.toString())}`)
      .send({ comments: 'Approved by CS HOD' });
    expect(hodApprove.status).toBe(200);
    expect(hodApprove.body.status).toBe('PENDING_PRINCIPAL');

    // Stage 2: Principal approves -> PENDING_INCHARGE
    const prinApprove = await request(app)
      .post(`/api/bookings/${bookingId}/approve`)
      .set('Authorization', `Bearer ${signToken(principal._id.toString())}`)
      .send({ comments: 'Approved by Principal' });
    expect(prinApprove.status).toBe(200);
    expect(prinApprove.body.status).toBe('PENDING_INCHARGE');

    // Stage 3: Venue Incharge approves -> CONFIRMED
    const icApprove = await request(app)
      .post(`/api/bookings/${bookingId}/approve`)
      .set('Authorization', `Bearer ${signToken(incharge._id.toString())}`)
      .send({ comments: 'Hall allocated' });
    expect(icApprove.status).toBe(200);
    expect(icApprove.body.status).toBe('CONFIRMED');

    // Approval history is preserved for all 3 decisions
    const detailRes = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${signToken(organizer._id.toString())}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.approvalHistory).toHaveLength(3);
    expect(detailRes.body.approvalHistory.map((a: any) => a.role)).toEqual([
      'HOD',
      'PRINCIPAL',
      'VENUE_INCHARGE',
    ]);
  });

  it('blocks wrong venue incharge and records rejection reason & approver in history', async () => {
    const incharge1 = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic_a@test.com', department: '' });
    const incharge2 = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic_b@test.com', department: '' });
    const venue = await makeVenue(incharge1._id as Types.ObjectId);
    const organizer = await makeUser({ role: 'ORGANIZER', email: 'org_rej@test.com', department: 'Computer Science' });
    const hod = await makeUser({ role: 'HOD', email: 'hod_rej@test.com', department: 'Computer Science' });
    const principal = await makeUser({ role: 'PRINCIPAL', email: 'prin_rej@test.com', department: '' });

    const createRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${signToken(organizer._id.toString())}`)
      .send({
        eventName: 'Workshop Event',
        eventType: 'Workshop',
        description: 'Hands-on workshop in seminar hall',
        venueId: venue._id.toString(),
        expectedParticipants: 40,
        facilitiesRequired: [],
        specialRequirements: '',
        ...makeSlot('2025-07-12', 10, 12),
      });
    const bookingId = createRes.body._id;

    await request(app)
      .post(`/api/bookings/${bookingId}/approve`)
      .set('Authorization', `Bearer ${signToken(hod._id.toString())}`)
      .send({ comments: 'HOD ok' });

    await request(app)
      .post(`/api/bookings/${bookingId}/approve`)
      .set('Authorization', `Bearer ${signToken(principal._id.toString())}`)
      .send({ comments: 'Principal ok' });

    // Unassigned incharge2 cannot approve
    const wrongIcRes = await request(app)
      .post(`/api/bookings/${bookingId}/approve`)
      .set('Authorization', `Bearer ${signToken(incharge2._id.toString())}`)
      .send({ comments: 'Trying wrong venue' });
    expect(wrongIcRes.status).toBe(400);

    // Rejection without reason fails (400)
    const emptyReject = await request(app)
      .post(`/api/bookings/${bookingId}/reject`)
      .set('Authorization', `Bearer ${signToken(incharge1._id.toString())}`)
      .send({ comments: '' });
    expect(emptyReject.status).toBe(400);

    // Assigned incharge1 rejects with reason
    const rejectRes = await request(app)
      .post(`/api/bookings/${bookingId}/reject`)
      .set('Authorization', `Bearer ${signToken(incharge1._id.toString())}`)
      .send({ comments: 'Audio maintenance scheduled during this slot' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.status).toBe('REJECTED');

    // Verify history stores who rejected and why
    const detailRes = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${signToken(organizer._id.toString())}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.approvalHistory).toHaveLength(3);
    const last = detailRes.body.approvalHistory[2];
    expect(last.decision).toBe('REJECTED');
    expect(last.role).toBe('VENUE_INCHARGE');
    expect(last.comments).toBe('Audio maintenance scheduled during this slot');
    expect(last.approverId._id).toBe(incharge1._id.toString());
  });
});

describe('Auth, Venue CRUD, Validation, and Slot Release', () => {
  const signToken = (userId: string) =>
    jwt.sign({ userId }, env.JWT_SECRET, { expiresIn: '1h' });

  it('serves GET /api/health with 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('authenticates every role, rejects wrong password, and protects routes from missing/invalid tokens', async () => {
    const roles = ['ORGANIZER', 'HOD', 'PRINCIPAL', 'VENUE_INCHARGE', 'ADMIN'] as const;
    for (const role of roles) {
      const email = `${role.toLowerCase()}@auth.test.com`;
      await makeUser({ role, email, department: 'Computer Science' });
      const res = await request(app).post('/api/auth/login').send({
        email,
        password: 'Password123!',
      });
      expect(res.status).toBe(200);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user.role).toBe(role);
    }

    const badPass = await request(app).post('/api/auth/login').send({
      email: 'admin@auth.test.com',
      password: 'WrongPassword!',
    });
    expect(badPass.status).toBe(401);

    const noToken = await request(app).get('/api/auth/me');
    expect(noToken.status).toBe(401);

    const invalidToken = await request(app)
      .get('/api/venues')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(invalidToken.status).toBe(401);
  });

  it('allows ADMIN to create and update venues while blocking all other roles', async () => {
    const admin = await makeUser({ role: 'ADMIN', email: 'adm_v@test.com', department: '' });
    const incharge = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic_v@test.com', department: '' });
    const organizer = await makeUser({ role: 'ORGANIZER', email: 'org_v@test.com' });
    const hod = await makeUser({ role: 'HOD', email: 'hod_v@test.com' });
    const principal = await makeUser({ role: 'PRINCIPAL', email: 'prin_v@test.com', department: '' });

    const payload = {
      name: 'New Conference Room',
      location: 'Block C',
      capacity: 60,
      facilities: ['Projector', 'AC'],
      operatingHours: { open: '09:00', close: '18:00' },
      inchargeId: incharge._id.toString(),
      isActive: true,
    };

    for (const nonAdmin of [organizer, hod, principal, incharge]) {
      const denied = await request(app)
        .post('/api/venues')
        .set('Authorization', `Bearer ${signToken(nonAdmin._id.toString())}`)
        .send(payload);
      expect(denied.status).toBe(403);
    }

    const created = await request(app)
      .post('/api/venues')
      .set('Authorization', `Bearer ${signToken(admin._id.toString())}`)
      .send(payload);
    expect(created.status).toBe(201);

    const updated = await request(app)
      .patch(`/api/venues/${created.body._id}`)
      .set('Authorization', `Bearer ${signToken(admin._id.toString())}`)
      .send({ capacity: 80 });
    expect(updated.status).toBe(200);
    expect(updated.body.capacity).toBe(80);
  });

  it('validates missing fields, end before start, over capacity, inactive venue, and outside operating hours', async () => {
    const incharge = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic_val@test.com', department: '' });
    const venue = await makeVenue(incharge._id as Types.ObjectId); // open 08:00–22:00, capacity 200
    const organizer = await makeUser({ role: 'ORGANIZER', email: 'org_val@test.com' });
    const token = signToken(organizer._id.toString());

    // Missing fields
    const missing = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({ eventName: 'X' });
    expect(missing.status).toBe(400);

    // End before start
    const badRange = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        eventName: 'Invalid Range Event',
        eventType: 'Academic',
        description: 'Testing end before start date validation',
        venueId: venue._id.toString(),
        expectedParticipants: 50,
        startDateTime: '2025-07-15T14:00:00+05:30',
        endDateTime: '2025-07-15T12:00:00+05:30',
      });
    expect(badRange.status).toBe(400);

    // Over capacity
    const overCap = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        eventName: 'Crowded Event',
        eventType: 'Cultural',
        description: 'Testing participant capacity limit check',
        venueId: venue._id.toString(),
        expectedParticipants: 500,
        ...makeSlot('2025-07-15', 10, 12),
      });
    expect(overCap.status).toBe(400);

    // Outside operating hours (06:00 before 08:00 open)
    const outsideHours = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        eventName: 'Early Morning Event',
        eventType: 'Academic',
        description: 'Testing operating hours boundary validation',
        venueId: venue._id.toString(),
        expectedParticipants: 40,
        ...makeSlot('2025-07-15', 6, 9),
      });
    expect(outsideHours.status).toBe(400);

    // Inactive venue
    await Venue.findByIdAndUpdate(venue._id, { isActive: false });
    const inactive = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        eventName: 'Inactive Venue Event',
        eventType: 'Academic',
        description: 'Testing inactive venue rejection check',
        venueId: venue._id.toString(),
        expectedParticipants: 40,
        ...makeSlot('2025-07-15', 10, 12),
      });
    expect(inactive.status).toBe(400);
  });

  it('releases the slot when a booking is REJECTED or CANCELLED', async () => {
    const incharge = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic_rel@test.com', department: '' });
    const venue = await makeVenue(incharge._id as Types.ObjectId);
    const organizer = await makeUser({ role: 'ORGANIZER', email: 'org_rel@test.com', department: 'Computer Science' });
    const hod = await makeUser({ role: 'HOD', email: 'hod_rel@test.com', department: 'Computer Science' });
    const orgToken = signToken(organizer._id.toString());
    const hodToken = signToken(hod._id.toString());

    const payload = {
      eventName: 'Releasable Event',
      eventType: 'Academic',
      description: 'Testing slot release after rejection and cancellation',
      venueId: venue._id.toString(),
      expectedParticipants: 50,
      ...makeSlot('2025-07-20', 10, 12),
    };

    // 1. Create and reject -> slot should be released
    const b1 = await request(app).post('/api/bookings').set('Authorization', `Bearer ${orgToken}`).send(payload);
    expect(b1.status).toBe(201);
    const rej = await request(app)
      .post(`/api/bookings/${b1.body._id}/reject`)
      .set('Authorization', `Bearer ${hodToken}`)
      .send({ comments: 'Reschedule to another topic' });
    expect(rej.status).toBe(200);

    // 2. Rebook same slot -> succeeds, then cancel -> slot released again
    const b2 = await request(app).post('/api/bookings').set('Authorization', `Bearer ${orgToken}`).send(payload);
    expect(b2.status).toBe(201);
    const cancel = await request(app)
      .post(`/api/bookings/${b2.body._id}/cancel`)
      .set('Authorization', `Bearer ${orgToken}`);
    expect(cancel.status).toBe(200);
    expect(cancel.body.status).toBe('CANCELLED');

    // 3. Rebook same slot third time -> succeeds
    const b3 = await request(app).post('/api/bookings').set('Authorization', `Bearer ${orgToken}`).send(payload);
    expect(b3.status).toBe(201);
  });
});

describe('Phase 2: Rescheduling, Calendar, Notifications, and Admin Reports', () => {
  const signToken = (userId: string) =>
    jwt.sign({ userId }, env.JWT_SECRET, { expiresIn: '1h' });

  it('reschedules a booking safely, releases old slot, rejects overlaps, and logs audit history', async () => {
    const incharge = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic_p2@test.com', department: '' });
    const venue = await makeVenue(incharge._id as Types.ObjectId);
    const org1 = await makeUser({ role: 'ORGANIZER', email: 'org1_p2@test.com', department: 'Computer Science' });
    const org2 = await makeUser({ role: 'ORGANIZER', email: 'org2_p2@test.com', department: 'Computer Science' });
    const hod = await makeUser({ role: 'HOD', email: 'hod_p2@test.com', department: 'Computer Science' });

    const org1Token = signToken(org1._id.toString());
    const org2Token = signToken(org2._id.toString());
    const hodToken = signToken(hod._id.toString());

    // Create two bookings on 2025-08-10: 10-12 and 14-16
    const b1 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${org1Token}`)
      .send({
        eventName: 'Event One',
        eventType: 'Academic',
        description: 'First booking to be rescheduled later',
        venueId: venue._id.toString(),
        expectedParticipants: 40,
        ...makeSlot('2025-08-10', 10, 12),
      });
    expect(b1.status).toBe(201);

    const b2 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${org2Token}`)
      .send({
        eventName: 'Event Two',
        eventType: 'Workshop',
        description: 'Second booking occupying 14-16 slot',
        venueId: venue._id.toString(),
        expectedParticipants: 30,
        ...makeSlot('2025-08-10', 14, 16),
      });
    expect(b2.status).toBe(201);

    // HOD approves b1 -> PENDING_PRINCIPAL
    await request(app)
      .post(`/api/bookings/${b1.body._id}/approve`)
      .set('Authorization', `Bearer ${hodToken}`)
      .send({ comments: 'Looks good' });

    // Non-owner cannot reschedule
    const forbidden = await request(app)
      .post(`/api/bookings/${b1.body._id}/reschedule`)
      .set('Authorization', `Bearer ${org2Token}`)
      .send(makeSlot('2025-08-10', 16, 18));
    expect(forbidden.status).toBe(403);

    // Overlapping reschedule (15-17 overlaps b2 14-16) fails with 409
    const conflict = await request(app)
      .post(`/api/bookings/${b1.body._id}/reschedule`)
      .set('Authorization', `Bearer ${org1Token}`)
      .send(makeSlot('2025-08-10', 15, 17));
    expect(conflict.status).toBe(409);

    // Valid reschedule to 16-18 succeeds and resets status to PENDING_HOD
    const ok = await request(app)
      .post(`/api/bookings/${b1.body._id}/reschedule`)
      .set('Authorization', `Bearer ${org1Token}`)
      .send({
        ...makeSlot('2025-08-10', 16, 18),
        reason: 'Keynote speaker flight delayed',
      });
    expect(ok.status).toBe(200);
    expect(ok.body.status).toBe('PENDING_HOD');
    expect(ok.body.rescheduleCount).toBe(1);

    // Old 10-12 slot is now released and bookable
    const rebookOld = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${org2Token}`)
      .send({
        eventName: 'Rebooked Morning',
        eventType: 'Seminar',
        description: 'Taking the released 10-12 slot',
        venueId: venue._id.toString(),
        expectedParticipants: 25,
        ...makeSlot('2025-08-10', 10, 12),
      });
    expect(rebookOld.status).toBe(201);

    // Audit history contains RESCHEDULED entry
    const detail = await request(app)
      .get(`/api/bookings/${b1.body._id}`)
      .set('Authorization', `Bearer ${org1Token}`);
    expect(detail.body.approvalHistory.some((a: any) => a.decision === 'RESCHEDULED')).toBe(true);
  });

  it('serves calendar bookings, marks all notifications read, and returns ADMIN utilization reports', async () => {
    const admin = await makeUser({ role: 'ADMIN', email: 'adm_p2@test.com', department: '' });
    const incharge = await makeUser({ role: 'VENUE_INCHARGE', email: 'ic2_p2@test.com', department: '' });
    const venue = await makeVenue(incharge._id as Types.ObjectId);
    const org = await makeUser({ role: 'ORGANIZER', email: 'org3_p2@test.com', department: 'Computer Science' });
    const hod = await makeUser({ role: 'HOD', email: 'hod2_p2@test.com', department: 'Computer Science' });
    const principal = await makeUser({ role: 'PRINCIPAL', email: 'prin_p2@test.com', department: '' });

    const orgToken = signToken(org._id.toString());
    const hodToken = signToken(hod._id.toString());
    const prinToken = signToken(principal._id.toString());
    const icToken = signToken(incharge._id.toString());
    const admToken = signToken(admin._id.toString());

    const b = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${orgToken}`)
      .send({
        eventName: 'Annual Convocation',
        eventType: 'Academic',
        description: 'Main convocation ceremony for graduates',
        venueId: venue._id.toString(),
        expectedParticipants: 120,
        ...makeSlot('2025-09-10', 10, 13), // 3 hours
      });
    expect(b.status).toBe(201);

    // Approve through all 3 stages -> CONFIRMED
    await request(app).post(`/api/bookings/${b.body._id}/approve`).set('Authorization', `Bearer ${hodToken}`).send({});
    await request(app).post(`/api/bookings/${b.body._id}/approve`).set('Authorization', `Bearer ${prinToken}`).send({});
    await request(app).post(`/api/bookings/${b.body._id}/approve`).set('Authorization', `Bearer ${icToken}`).send({});

    // Calendar endpoint returns the booking
    const cal = await request(app)
      .get('/api/bookings/calendar?start=2025-09-01T00:00:00Z&end=2025-10-01T00:00:00Z')
      .set('Authorization', `Bearer ${orgToken}`);
    expect(cal.status).toBe(200);
    expect(cal.body).toHaveLength(1);
    expect(cal.body[0].eventName).toBe('Annual Convocation');

    // Notifications read-all marks organizer's unread notifications as read
    const notifsBefore = await request(app).get('/api/notifications').set('Authorization', `Bearer ${orgToken}`);
    expect(notifsBefore.body.some((n: any) => !n.isRead)).toBe(true);
    const readAll = await request(app).patch('/api/notifications/read-all').set('Authorization', `Bearer ${orgToken}`);
    expect(readAll.status).toBe(200);
    const notifsAfter = await request(app).get('/api/notifications').set('Authorization', `Bearer ${orgToken}`);
    expect(notifsAfter.body.every((n: any) => n.isRead)).toBe(true);

    // Non-admin blocked from /api/admin/reports
    const nonAdmReport = await request(app)
      .get('/api/admin/reports?month=2025-09')
      .set('Authorization', `Bearer ${orgToken}`);
    expect(nonAdmReport.status).toBe(403);

    // Admin report computes 3 confirmed hours and department breakdown
    const report = await request(app)
      .get('/api/admin/reports?month=2025-09')
      .set('Authorization', `Bearer ${admToken}`);
    expect(report.status).toBe(200);
    expect(report.body.month).toBe('2025-09');
    expect(report.body.venueUtilization[0].confirmedHours).toBe(3);
    expect(report.body.venueUtilization[0].confirmedBookings).toBe(1);
    expect(report.body.departmentBreakdown[0].department).toBe('Computer Science');
    expect(report.body.departmentBreakdown[0].confirmedHours).toBe(3);
  });
});
