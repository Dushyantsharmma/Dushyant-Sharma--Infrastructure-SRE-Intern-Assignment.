"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMetrics = exports.ingestSignal = void 0;
const SignalService_1 = __importDefault(require("../services/SignalService"));
const zod_1 = require("zod");
const IngestionSchema = zod_1.z.object({
    componentId: zod_1.z.string(),
    severity: zod_1.z.enum(['P0', 'P1', 'P2']),
    payload: zod_1.z.any()
});
const ingestSignal = async (request, reply) => {
    try {
        const data = IngestionSchema.parse(request.body);
        const result = await SignalService_1.default.ingest(data);
        return reply.status(201).send(result);
    }
    catch (error) {
        return reply.status(400).send({ error: error.message });
    }
};
exports.ingestSignal = ingestSignal;
const getMetrics = async (request, reply) => {
    const aggregations = await SignalService_1.default.getAggregations();
    return reply.send(aggregations);
};
exports.getMetrics = getMetrics;
