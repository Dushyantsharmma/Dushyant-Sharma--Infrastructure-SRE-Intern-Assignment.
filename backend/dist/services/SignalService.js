"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Signal_1 = __importDefault(require("../models/Signal"));
const db_1 = __importDefault(require("../config/db"));
const AlertingStrategy_1 = require("../patterns/AlertingStrategy");
async function withRetry(fn, retries = 3, delay = 1000) {
    try {
        return await fn();
    }
    catch (err) {
        if (retries === 0)
            throw err;
        await new Promise(res => setTimeout(res, delay));
        return withRetry(fn, retries - 1, delay * 2);
    }
}
class SignalService {
    constructor() {
        this.debounceMap = new Map(); // componentId -> incidentId
        this.throughputCounter = 0;
        // Print throughput every 5 seconds
        setInterval(() => {
            console.log(`[METRICS] Throughput: ${this.throughputCounter / 5} signals/sec`);
            this.throughputCounter = 0;
        }, 5000);
    }
    async ingest(data) {
        this.throughputCounter++;
        // 1. Store in Data Lake (NoSQL) - Raw Payload with Retry
        const rawSignal = new Signal_1.default({
            componentId: data.componentId,
            severity: data.severity,
            payload: data.payload,
            timestamp: new Date()
        });
        await withRetry(() => rawSignal.save());
        // 2. Debouncing Logic
        let incidentId = this.debounceMap.get(data.componentId);
        if (!incidentId) {
            // Check if there's an existing OPEN incident for this component in Postgres
            // (This handles persistence across restarts/scaling better than just in-memory)
            const existingIncident = await db_1.default.incident.findFirst({
                where: {
                    componentId: data.componentId,
                    status: 'OPEN'
                }
            });
            if (existingIncident) {
                incidentId = existingIncident.id;
            }
            else {
                // Create new Work Item (Transactional)
                const newIncident = await db_1.default.incident.create({
                    data: {
                        componentId: data.componentId,
                        severity: data.severity,
                        status: 'OPEN'
                    }
                });
                incidentId = newIncident.id;
                // Trigger Alert Strategy
                const alertContext = new AlertingStrategy_1.AlertingContext(data.severity);
                await alertContext.execute(data.componentId, `New Incident Created: ${incidentId}`);
            }
            // Add to debounce map for the 10s window
            if (incidentId) {
                this.debounceMap.set(data.componentId, incidentId);
            }
            setTimeout(() => {
                this.debounceMap.delete(data.componentId);
            }, 10000); // 10s window
        }
        // 3. Link Signal to Work Item in NoSQL
        await Signal_1.default.findByIdAndUpdate(rawSignal._id, { incidentId });
        return { signalId: rawSignal._id, incidentId };
    }
    async getSignalsByIncident(incidentId) {
        return await Signal_1.default.find({ incidentId });
    }
    async getAggregations() {
        // Timeseries aggregation
        return await Signal_1.default.aggregate([
            {
                $group: {
                    _id: {
                        $dateToString: { format: "%Y-%m-%d %H:%M", date: "$timestamp" }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { "_id": 1 } },
            { $limit: 10 }
        ]);
    }
}
exports.default = new SignalService();
