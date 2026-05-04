import { Status, Severity } from '@prisma/client';
import prisma from '../config/db';
import { IncidentContext } from '../patterns/IncidentState';
import { differenceInMinutes } from 'date-fns';

import Redis from 'ioredis';

const pub = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

class IncidentService {
  async getAllIncidents() {
    return await prisma.incident.findMany({
      orderBy: { createdAt: 'desc' },
      include: { rca: true }
    });
  }

  async getIncidentById(id: string) {
    return await prisma.incident.findUnique({
      where: { id },
      include: { rca: true }
    });
  }

  async updateStatus(id: string, targetStatus: Status) {
    const incident = await prisma.incident.findUnique({
      where: { id },
      include: { rca: true }
    });

    if (!incident) throw new Error('Incident not found');

    // State Pattern Validation
    const context = new IncidentContext(incident.status);
    await context.transitionTo(targetStatus);

    // Mandatory RCA check for CLOSED state
    if (targetStatus === Status.CLOSED) {
      if (!incident.rca) {
        throw new Error('Root Cause Analysis (RCA) is mandatory before closing an incident');
      }
      
      // Calculate MTTR
      const mttr = differenceInMinutes(
        new Date(incident.rca.endTime),
        new Date(incident.createdAt)
      );

      const updated = await prisma.incident.update({
        where: { id },
        data: { 
          status: targetStatus,
          closedAt: new Date(),
          mttrMinutes: mttr
        }
      });
      await pub.publish('incident-updates', JSON.stringify({ type: 'STATUS_CHANGED', data: updated }));
      return updated;
    }

    const updated = await prisma.incident.update({
      where: { id },
      data: { status: targetStatus }
    });
    await pub.publish('incident-updates', JSON.stringify({ type: 'STATUS_CHANGED', data: updated }));
    return updated;
  }

  async submitRca(id: string, rcaData: any) {
    // Transactional creation of RCA
    return await prisma.$transaction(async (tx: any) => {
      const incident = await tx.incident.findUnique({ where: { id } });
      if (!incident) throw new Error('Incident not found');

      // STRICT SRE VALIDATION: No empty RCAs allowed
      if (!rcaData.rootCauseCategory?.trim() || !rcaData.fixApplied?.trim() || !rcaData.preventionSteps?.trim()) {
        throw new Error('RCA Submission Failed: All fields (Root Cause, Resolution, Prevention) are mandatory.');
      }

      // Ensure mandatory dates are present for Prisma
      const finalRcaData = {
        rootCauseCategory: rcaData.rootCauseCategory,
        fixApplied: rcaData.fixApplied,
        preventionSteps: rcaData.preventionSteps,
        startTime: rcaData.startTime ? new Date(rcaData.startTime) : new Date(incident.createdAt),
        endTime: rcaData.endTime ? new Date(rcaData.endTime) : new Date(),
      };

      const rca = await tx.rca.upsert({
        where: { incidentId: id },
        update: finalRcaData,
        create: {
          ...finalRcaData,
          incidentId: id
        }
      });

      // Automatically move to CLOSED upon RCA submission
      await tx.incident.update({
        where: { id },
        data: { 
          status: Status.CLOSED,
          closedAt: new Date()
        }
      });

      const updatedIncident = await tx.incident.findUnique({ where: { id }, include: { rca: true } });
      await pub.publish('incident-updates', JSON.stringify({ type: 'RCA_SUBMITTED', data: updatedIncident }));

      return rca;
    });
  }
}

export default new IncidentService();
