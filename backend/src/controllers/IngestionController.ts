import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import SignalService from '../services/SignalService';

const redisConnection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
  connectTimeout: 5000,
  retryStrategy(times) {
    if (times > 3) return null; // Stop retrying after 3 attempts
    return Math.min(times * 100, 2000);
  }
});
const signalQueue = new Queue('signal-ingestion', { connection: redisConnection });

const IngestionSchema = z.object({
  componentId: z.string(),
  severity: z.enum(['P0', 'P1', 'P2']),
  payload: z.any()
});

import { logger } from '../utils/logger';

export const ingestSignal = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    // 1. AUTH LAYER (Security)
    const apiKey = request.headers['x-api-key'];
    if (apiKey !== 'IMS_SECRET_2026') {
      return reply.status(401).send({ error: 'Unauthorized: Invalid API Key' });
    }

    const data = IngestionSchema.parse(request.body);
    const traceId = `trace_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const arrivedAt = Date.now();

    logger.info('Handoff to Queue', { componentId: data.componentId, traceId });

    // ASYNC INGESTION: Push to queue and return immediately
    try {
      await signalQueue.add('process-signal', {
        ...data,
        traceId,
        arrivedAt
      }, {
        attempts: 5,
        backoff: { type: 'exponential', delay: 1000 }
      });
    } catch (redisErr: any) {
      logger.error('Redis Queue Unreachable', { error: redisErr.message, traceId });
      return reply.status(503).send({ error: 'Ingestion pipeline saturated or unreachable. Retry in 10s.' });
    }

    return reply.status(202).send({ 
      status: 'Accepted', 
      traceId,
      message: 'Signal queued for asynchronous processing' 
    });
  } catch (error: any) {
    return reply.status(400).send({ error: error.message });
  }
};
export const getMetrics = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const metrics = await SignalService.getAggregations();
    return reply.send(metrics);
  } catch (error: any) {
    return reply.status(500).send({ error: error.message });
  }
};

