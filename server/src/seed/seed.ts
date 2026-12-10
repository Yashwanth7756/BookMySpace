import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { seedDatabase } from './seedData';

dotenv.config();

const MONGO_URI =
  process.env.MONGO_URI ||
  'mongodb://127.0.0.1:27017/bookmyspace?replicaSet=rs0&directConnection=true';

async function seed() {
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  console.log('Connected to MongoDB');

  await seedDatabase({ clear: true, silent: false });

  await mongoose.disconnect();
  console.log('\n✅ Seed complete!');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
