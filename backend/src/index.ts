import fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import mongoose from 'mongoose';
import * as IngestionController from './controllers/IngestionController';
import * as IncidentController from './controllers/IncidentController';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import { register } from './config/metrics';
import Redis from 'ioredis';

dotenv.config();

const app = fastify({ logger: false });

const start = async () => {
  try {
    console.log('⏳ 1. Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI!);
    console.log('✅ 1. Connected to MongoDB');

    await app.register(cors, {
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
    });
    console.log('✅ 2. CORS Registered');
    
    await app.register(rateLimit, { max: 1000, timeWindow: '1 minute' });
    console.log('✅ 3. Rate Limit Registered');

    // ROUTES
    app.post('/api/ingest', IngestionController.ingestSignal);
    app.get('/api/metrics', IngestionController.getMetrics);
    
    app.get('/metrics', async (req, reply) => {
      reply.header('Content-Type', register.contentType);
      return register.metrics();
    });

    app.get('/api/incidents', IncidentController.listIncidents);
    app.get('/api/incidents/:id', IncidentController.getIncident);
    app.patch('/api/incidents/:id/status', IncidentController.updateStatus);
    app.post('/api/incidents/:id/rca', IncidentController.submitRca);

    app.get('/health', async () => ({ status: 'ok', timestamp: new Date() }));

    const port = Number(process.env.PORT) || 3000;
    console.log(`⏳ 4. Attempting to listen on port ${port}...`);
    await app.listen({ port, host: '0.0.0.0' });
    console.log(`✅ 5. Fastify listening on port ${port}`);

    // SOCKET.IO SETUP
    const io = new Server(app.server, {
      cors: { origin: '*' }
    });

    (app as any).io = io;

    // REDIS PUB/SUB BRIDGE
    const sub = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
    sub.subscribe('incident-updates');
    sub.on('message', (channel, message) => {
      const update = JSON.parse(message);
      io.emit('incident-update', update);
      console.log(`📡 WebSocket Broadcast: ${update.type}`);
    });

    io.on('connection', (socket) => {
      console.log('🔌 New dashboard client connected');
    });

    console.log(`🚀 IMS SYSTEM ONLINE: http://localhost:${port}`);
  } catch (err) {
    console.error('❌ CRITICAL STARTUP ERROR:', err);
    process.exit(1);
  }
};

start();
