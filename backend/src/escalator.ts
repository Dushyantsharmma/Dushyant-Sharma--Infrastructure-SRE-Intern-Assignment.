import prisma from './config/db';
import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

const pub = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

async function escalate() {
  console.log('🤖 Escalator Bot: Patrolling for SLA violations...');
  
  try {
    // Find P1 incidents that have been OPEN for more than 5 minutes
    const SLA_LIMIT = new Date(Date.now() - 5 * 60 * 1000);

    const candidates = await prisma.incident.findMany({
      where: {
        severity: 'P1',
        status: 'OPEN',
        createdAt: { lt: SLA_LIMIT }
      }
    });

    for (const incident of candidates) {
      console.log(`⚠️ SLA VIOLATION: Escalating ${incident.componentId} to P0!`);
      
      const updated = await prisma.incident.update({
        where: { id: incident.id },
        data: { severity: 'P0' }
      });

      // Notify Dashboard in Real-time
      await pub.publish('incident-updates', JSON.stringify({ 
        type: 'STATUS_CHANGED', 
        data: updated 
      }));
    }
  } catch (err) {
    console.error('❌ Escalator Error:', err);
  }
}

// Run every 60 seconds
console.log('🚀 Escalator Bot Active');
setInterval(escalate, 60000);
escalate();
