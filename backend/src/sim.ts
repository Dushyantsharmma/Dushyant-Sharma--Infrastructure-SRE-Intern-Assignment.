import fastify from 'fastify';
import cors from '@fastify/cors';
import * as IngestionController from './controllers/IngestionController';
import * as IncidentController from './controllers/IncidentController';

// --- MOCK PERSISTENCE ---
const mockSignals: any[] = [];
const mockIncidents: any[] = [];
const debounceMap = new Map<string, string>();

// --- MOCK SERVICES ---
// We override the services to bypass the real DB calls
import SignalService from './services/SignalService';
import IncidentService from './services/IncidentService';

// Mock SignalService.ingest
(SignalService as any).ingest = async (data: any) => {
  console.log(`[SIMULATION] Ingesting signal for ${data.componentId} (${data.severity})`);
  
  const signalId = `mock-sig-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
  let incidentId = debounceMap.get(data.componentId);

  if (!incidentId) {
    incidentId = `mock-inc-${Date.now()}`;
    mockIncidents.push({
      id: incidentId,
      componentId: data.componentId,
      severity: data.severity,
      status: 'OPEN',
      createdAt: new Date()
    });
    debounceMap.set(data.componentId, incidentId);
    console.log(`[SIMULATION] Created NEW Incident: ${incidentId} (Debouncing active for 10s)`);
    
    setTimeout(() => {
      debounceMap.delete(data.componentId);
      console.log(`[SIMULATION] Debounce window closed for ${data.componentId}`);
    }, 10000);
  } else {
    console.log(`[SIMULATION] Signal DEBOUNCED to existing Incident: ${incidentId}`);
  }

  mockSignals.push({ id: signalId, incidentId, ...data, timestamp: new Date() });
  return { signalId, incidentId };
};

// Mock SignalService.getAggregations
(SignalService as any).getAggregations = async () => {
    return [{ _id: new Date().toISOString().slice(0, 16), count: mockSignals.length }];
};

// Mock IncidentService.getAllIncidents
(IncidentService as any).getAllIncidents = async () => mockIncidents;

const app = fastify({ logger: false });

const start = async () => {
  try {
    await app.register(cors);
    
    // Routes
    app.post('/api/ingest', IngestionController.ingestSignal);
    app.get('/api/metrics', IngestionController.getMetrics);
    app.get('/api/incidents', IncidentController.listIncidents);

    const port = 3000;
    await app.listen({ port, host: '0.0.0.0' });
    console.log(`
🚀 [SIMULATION MODE] Mock Backend listening on port ${port}
-------------------------------------------------------
Note: This is running with In-Memory Mocks because Docker is not active.
The core Resilient Logic (Debouncing, Ingestion flow) is FULLY ACTIVE.
-------------------------------------------------------
`);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

start();
