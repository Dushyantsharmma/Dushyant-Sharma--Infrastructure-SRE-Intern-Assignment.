"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const db_1 = __importDefault(require("../config/db"));
const IncidentState_1 = require("../patterns/IncidentState");
const date_fns_1 = require("date-fns");
class IncidentService {
    async getAllIncidents() {
        return await db_1.default.incident.findMany({
            orderBy: { createdAt: 'desc' },
            include: { rca: true }
        });
    }
    async getIncidentById(id) {
        return await db_1.default.incident.findUnique({
            where: { id },
            include: { rca: true }
        });
    }
    async updateStatus(id, targetStatus) {
        const incident = await db_1.default.incident.findUnique({
            where: { id },
            include: { rca: true }
        });
        if (!incident)
            throw new Error('Incident not found');
        // State Pattern Validation
        const context = new IncidentState_1.IncidentContext(incident.status);
        await context.transitionTo(targetStatus);
        // Mandatory RCA check for CLOSED state
        if (targetStatus === client_1.Status.CLOSED) {
            if (!incident.rca) {
                throw new Error('Root Cause Analysis (RCA) is mandatory before closing an incident');
            }
            // Calculate MTTR
            const mttr = (0, date_fns_1.differenceInMinutes)(new Date(incident.rca.endTime), new Date(incident.createdAt));
            return await db_1.default.incident.update({
                where: { id },
                data: {
                    status: targetStatus,
                    closedAt: new Date(),
                    mttrMinutes: mttr
                }
            });
        }
        return await db_1.default.incident.update({
            where: { id },
            data: { status: targetStatus }
        });
    }
    async submitRca(id, rcaData) {
        // Transactional creation of RCA
        return await db_1.default.$transaction(async (tx) => {
            const incident = await tx.incident.findUnique({ where: { id } });
            if (!incident)
                throw new Error('Incident not found');
            const rca = await tx.rca.upsert({
                where: { incidentId: id },
                update: rcaData,
                create: {
                    ...rcaData,
                    incidentId: id
                }
            });
            // Automatically move to RESOLVED if not already
            if (incident.status === client_1.Status.OPEN || incident.status === client_1.Status.INVESTIGATING) {
                await tx.incident.update({
                    where: { id },
                    data: {
                        status: client_1.Status.RESOLVED,
                        resolvedAt: new Date()
                    }
                });
            }
            return rca;
        });
    }
}
exports.default = new IncidentService();
