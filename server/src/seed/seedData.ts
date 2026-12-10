import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { Venue } from '../models/Venue';

export async function seedDatabase(options: { clear?: boolean; silent?: boolean } = {}) {
  const { clear = true, silent = false } = options;

  if (clear) {
    await User.deleteMany({});
    await Venue.deleteMany({});
    if (!silent) console.log('Cleared existing users and venues');
  } else {
    const existingUsers = await User.countDocuments();
    const existingVenues = await Venue.countDocuments();
    if (existingUsers > 0 && existingVenues > 0) {
      return;
    }
  }

  const hash = (pw: string) => bcrypt.hash(pw, 12);
  const PASSWORD = 'Password123!';

  const [
    _admin,
    _organizerCS,
    _organizerEC,
    _hodCS,
    _hodEC,
    _principal,
    inchargeAud,
    inchargeHalls,
  ] = await User.insertMany([
    {
      name: 'Admin User',
      email: 'admin@college.edu',
      passwordHash: await hash(PASSWORD),
      department: '',
      role: 'ADMIN',
    },
    {
      name: 'CS Organizer',
      email: 'organizer.cs@college.edu',
      passwordHash: await hash(PASSWORD),
      department: 'Computer Science',
      role: 'ORGANIZER',
    },
    {
      name: 'EC Organizer',
      email: 'organizer.ec@college.edu',
      passwordHash: await hash(PASSWORD),
      department: 'Electronics',
      role: 'ORGANIZER',
    },
    {
      name: 'HOD Computer Science',
      email: 'hod.cs@college.edu',
      passwordHash: await hash(PASSWORD),
      department: 'Computer Science',
      role: 'HOD',
    },
    {
      name: 'HOD Electronics',
      email: 'hod.ec@college.edu',
      passwordHash: await hash(PASSWORD),
      department: 'Electronics',
      role: 'HOD',
    },
    {
      name: 'Principal',
      email: 'principal@college.edu',
      passwordHash: await hash(PASSWORD),
      department: '',
      role: 'PRINCIPAL',
    },
    {
      name: 'Auditorium Incharge',
      email: 'incharge.aud@college.edu',
      passwordHash: await hash(PASSWORD),
      department: '',
      role: 'VENUE_INCHARGE',
    },
    {
      name: 'Halls Incharge',
      email: 'incharge.halls@college.edu',
      passwordHash: await hash(PASSWORD),
      department: '',
      role: 'VENUE_INCHARGE',
    },
  ]);

  await Venue.insertMany([
    {
      name: 'Main Auditorium',
      location: 'Block A, Ground Floor',
      capacity: 1000,
      facilities: ['Projector', 'Sound System', 'AC', 'Green Room', 'Stage Lighting'],
      operatingHours: { open: '08:00', close: '22:00' },
      inchargeId: inchargeAud._id,
      isActive: true,
    },
    {
      name: 'Seminar Hall 1',
      location: 'Block B, First Floor',
      capacity: 150,
      facilities: ['Projector', 'Sound System', 'AC', 'Whiteboard'],
      operatingHours: { open: '08:00', close: '20:00' },
      inchargeId: inchargeHalls._id,
      isActive: true,
    },
    {
      name: 'Seminar Hall 2',
      location: 'Block B, Second Floor',
      capacity: 100,
      facilities: ['Projector', 'AC', 'Whiteboard'],
      operatingHours: { open: '08:00', close: '20:00' },
      inchargeId: inchargeHalls._id,
      isActive: true,
    },
    {
      name: 'Conference Hall',
      location: 'Admin Block, Third Floor',
      capacity: 50,
      facilities: ['Projector', 'Video Conferencing', 'AC', 'Whiteboard'],
      operatingHours: { open: '09:00', close: '18:00' },
      inchargeId: inchargeHalls._id,
      isActive: true,
    },
  ]);

  if (!silent) {
    console.log('✅ Users and venues seeded');
    console.log('\n📋 Test Logins (password: Password123!):');
    console.table([
      { Role: 'ADMIN', Email: 'admin@college.edu' },
      { Role: 'ORGANIZER (CS)', Email: 'organizer.cs@college.edu' },
      { Role: 'ORGANIZER (EC)', Email: 'organizer.ec@college.edu' },
      { Role: 'HOD (CS)', Email: 'hod.cs@college.edu' },
      { Role: 'HOD (EC)', Email: 'hod.ec@college.edu' },
      { Role: 'PRINCIPAL', Email: 'principal@college.edu' },
      { Role: 'INCHARGE (Aud)', Email: 'incharge.aud@college.edu' },
      { Role: 'INCHARGE (Halls)', Email: 'incharge.halls@college.edu' },
    ]);
  }
}
