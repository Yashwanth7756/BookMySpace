import mongoose from 'mongoose';
import { env } from './env';
import { seedDatabase } from '../seed/seedData';

let memoryReplSet: { stop: () => Promise<unknown> } | null = null;

export async function connectDB(): Promise<void> {
  try {
    await mongoose.connect(env.MONGO_URI, { serverSelectionTimeoutMS: 3000 });
    console.log('✅ MongoDB connected (replica set ready for transactions)');
  } catch (err) {
    if (env.NODE_ENV === 'development') {
      console.warn(
        '⚠️ Could not reach MongoDB at MONGO_URI; starting in-memory MongoMemoryReplSet for local development...'
      );
      try {
        const { MongoMemoryReplSet } = await import('mongodb-memory-server');
        const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
        memoryReplSet = replSet;
        await mongoose.connect(replSet.getUri());
        await seedDatabase({ clear: false, silent: false });
        console.log('✅ In-memory MongoMemoryReplSet connected & seeded (data resets on restart)');
        return;
      } catch (memErr) {
        console.error('❌ Failed to start in-memory MongoDB fallback:', memErr);
        process.exit(1);
      }
    }
    console.error('❌ MongoDB connection failed:', err);
    process.exit(1);
  }
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
  if (memoryReplSet) {
    await memoryReplSet.stop();
    memoryReplSet = null;
  }
}
