import { Worker } from 'bullmq';
import Redis from 'ioredis';
import mongoose from 'mongoose';
import SignalService from './services/SignalService';
import dotenv from 'dotenv';
import { ingestionLatency } from './config/metrics';

dotenv.config();

const redisConnection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

const startWorker = async () => {
  await mongoose.connect(process.env.MONGO_URI!);
  console.log('✅ Worker connected to MongoDB');

  const worker = new Worker(
    'signal-ingestion',
    async (job) => {
      const { componentId, severity, payload, traceId, arrivedAt } = job.data;
      
      // LATENCY TRACKING
      const latency = Date.now() - arrivedAt;
      ingestionLatency.observe({ componentId }, latency);

      console.log(`[WORKER] Processing ${traceId} (Latency: ${latency}ms)`);
      
      try {
        await SignalService.ingest({ componentId, severity, payload, traceId });
      } catch (error) {
        console.error(`[WORKER] Failed ${traceId}:`, error);
        throw error;
      }
    },
    { 
      connection: redisConnection,
      settings: {
        backoffStrategies: {
          exponential: (attempts: number) => Math.pow(2, attempts) * 1000
        }
      }
    }
  );

  worker.on('failed', (job, err) => {
    console.error(`[WORKER] Job ${job?.id} failed with error: ${err.message}`);
  });

  console.log('🚀 Background Worker is active and listening for signals...');
};

startWorker();
