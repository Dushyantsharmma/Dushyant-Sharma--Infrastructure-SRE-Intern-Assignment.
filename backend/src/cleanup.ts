import prisma from './config/db';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

async function cleanup() {
  console.log('🧹 SRE Maintenance: Cleaning up system data...');
  
  try {
    // 1. Clear PostgreSQL (Prisma)
    console.log('⏳ Clearing Postgres incidents & RCAs...');
    await prisma.rca.deleteMany({});
    await prisma.incident.deleteMany({});
    console.log('✅ Postgres Cleaned');

    // 2. Clear MongoDB
    console.log('⏳ Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI!);
    await mongoose.connection.db?.collection('signals').deleteMany({});
    console.log('✅ MongoDB Cleaned');

    console.log('✨ SYSTEM RESET COMPLETE. Ready for Demo!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Cleanup Failed:', err);
    process.exit(1);
  }
}

cleanup();
