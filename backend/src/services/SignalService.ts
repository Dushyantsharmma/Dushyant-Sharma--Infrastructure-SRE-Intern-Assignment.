import Signal from '../models/Signal';
import { Severity } from '@prisma/client';
import prisma from '../config/db';
import { AlertingContext } from '../patterns/AlertingStrategy';
import Redis from 'ioredis';
import { signalCounter } from '../config/metrics';

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});
const pub = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

import { logger } from '../utils/logger';

class SignalService {
  private throughputCounter: number = 0;

  constructor() {
    setInterval(async () => {
      const metrics = {
        timestamp: new Date().toISOString(),
        count: this.throughputCounter
      };
      
      // Publish to Redis so index.ts can broadcast via WebSocket
      await pub.publish('incident-updates', JSON.stringify({ 
        type: 'METRICS_UPDATE', 
        data: metrics 
      }));

      this.throughputCounter = 0;
    }, 1000);
  }

  async ingest(data: { componentId: string; severity: Severity; payload: any; traceId: string }) {
    this.throughputCounter++;
    
    // PROMETHEUS COUNTER
    signalCounter.inc({ severity: data.severity, componentId: data.componentId });

    // 1. Store      // MONGODB: DATA LAKE STORAGE (Fail-Open Logic)
      try {
        const signal = new Signal({
          componentId: data.componentId,
          severity: data.severity,
          payload: { ...data.payload, traceId: data.traceId },
          timestamp: new Date()
        });
        await signal.save();
      } catch (mongoErr) {
        console.error('⚠️ [CHAOS_WARNING] MongoDB Down: Signal not stored in lake, but continuing to Incident Layer.');
      }

    // 2. ATOMIC DEBOUNCING
    const debounceKey = `debounce:${data.componentId}`;
    let incidentId = await redis.get(debounceKey);

    if (!incidentId) {
      try {
        const existingIncident = await prisma.incident.findFirst({
          where: { componentId: data.componentId, status: 'OPEN' }
        });

        if (existingIncident) {
          incidentId = existingIncident.id;
        } else {
          const newIncident = await prisma.incident.create({
            data: {
              componentId: data.componentId,
              severity: data.severity,
              status: 'OPEN'
            }
          });
          incidentId = newIncident.id;

          const alertContext = new AlertingContext(data.severity);
          await alertContext.execute(data.componentId, `[TRACED: ${data.traceId}] New Incident: ${incidentId}`);
          
          // INVALIDATE CACHE & NOTIFY DASHBOARD (Pub/Sub)
          await redis.del('dashboard:incidents');
          await pub.publish('incident-updates', JSON.stringify({ type: 'NEW_INCIDENT', data: newIncident }));
        }

        if (incidentId) {
          await redis.set(debounceKey, incidentId, 'EX', 10, 'NX');
        }
      } catch (error: any) {
        console.error(`[DB_ERROR] Failed to create incident for ${data.componentId}:`, error.message);
        throw error; // Re-throw so worker knows it failed
      }
    }

    await Signal.findByIdAndUpdate(rawSignal._id, { incidentId });
    return { signalId: rawSignal._id, incidentId, traceId: data.traceId };
  }

  async getCachedIncidents() {
    try {
      const cached = await redis.get('dashboard:incidents');
      if (cached) return JSON.parse(cached);
    } catch (e) {
      console.warn('[CACHE] Redis read error, falling back to DB');
    }

    const incidents = await prisma.incident.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    try {
      await redis.set('dashboard:incidents', JSON.stringify(incidents), 'EX', 10);
    } catch (e) {
      // Ignore write failures
    }
    
    return incidents;
  }

  async getSignalsByIncident(incidentId: string) {
    return await Signal.find({ incidentId }).sort({ timestamp: -1 });
  }

  async getAggregations() {
    return await Signal.aggregate([
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d %H:%M", date: "$timestamp" } }, count: { $sum: 1 } } },
      { $sort: { "_id": 1 } },
      { $limit: 10 }
    ]);
  }
}

export default new SignalService();
