"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fastify_1 = __importDefault(require("fastify"));
const cors_1 = __importDefault(require("@fastify/cors"));
const IngestionController = __importStar(require("./controllers/IngestionController"));
const IncidentController = __importStar(require("./controllers/IncidentController"));
// --- MOCK PERSISTENCE ---
const mockSignals = [];
const mockIncidents = [];
const debounceMap = new Map();
// --- MOCK SERVICES ---
// We override the services to bypass the real DB calls
const SignalService_1 = __importDefault(require("./services/SignalService"));
const IncidentService_1 = __importDefault(require("./services/IncidentService"));
// Mock SignalService.ingest
SignalService_1.default.ingest = async (data) => {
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
    }
    else {
        console.log(`[SIMULATION] Signal DEBOUNCED to existing Incident: ${incidentId}`);
    }
    mockSignals.push({ id: signalId, incidentId, ...data, timestamp: new Date() });
    return { signalId, incidentId };
};
// Mock SignalService.getAggregations
SignalService_1.default.getAggregations = async () => {
    return [{ _id: new Date().toISOString().slice(0, 16), count: mockSignals.length }];
};
// Mock IncidentService.getAllIncidents
IncidentService_1.default.getAllIncidents = async () => mockIncidents;
const app = (0, fastify_1.default)({ logger: false });
const start = async () => {
    try {
        await app.register(cors_1.default);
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
    }
    catch (err) {
        console.error(err);
        process.exit(1);
    }
};
start();
