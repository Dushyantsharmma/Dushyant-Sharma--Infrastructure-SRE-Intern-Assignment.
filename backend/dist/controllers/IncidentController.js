"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.submitRca = exports.updateStatus = exports.getIncident = exports.listIncidents = void 0;
const IncidentService_1 = __importDefault(require("../services/IncidentService"));
const SignalService_1 = __importDefault(require("../services/SignalService"));
const listIncidents = async (request, reply) => {
    const incidents = await IncidentService_1.default.getAllIncidents();
    return reply.send(incidents);
};
exports.listIncidents = listIncidents;
const getIncident = async (request, reply) => {
    const { id } = request.params;
    const incident = await IncidentService_1.default.getIncidentById(id);
    if (!incident)
        return reply.status(404).send({ error: 'Not found' });
    const signals = await SignalService_1.default.getSignalsByIncident(id);
    return reply.send({ ...incident, signals });
};
exports.getIncident = getIncident;
const updateStatus = async (request, reply) => {
    const { id } = request.params;
    const { status } = request.body;
    try {
        const result = await IncidentService_1.default.updateStatus(id, status);
        return reply.send(result);
    }
    catch (error) {
        return reply.status(400).send({ error: error.message });
    }
};
exports.updateStatus = updateStatus;
const submitRca = async (request, reply) => {
    const { id } = request.params;
    const rcaData = request.body;
    try {
        const result = await IncidentService_1.default.submitRca(id, rcaData);
        return reply.send(result);
    }
    catch (error) {
        return reply.status(400).send({ error: error.message });
    }
};
exports.submitRca = submitRca;
