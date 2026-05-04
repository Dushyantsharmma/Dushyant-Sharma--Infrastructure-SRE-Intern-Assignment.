import { FastifyRequest, FastifyReply } from 'fastify';
import IncidentService from '../services/IncidentService';
import SignalService from '../services/SignalService';
import { Status } from '@prisma/client';

export const listIncidents = async (request: FastifyRequest, reply: FastifyReply) => {
  const incidents = await SignalService.getCachedIncidents();
  return reply.send(incidents);
};

export const getIncident = async (request: FastifyRequest, reply: FastifyReply) => {
  const { id } = request.params as { id: string };
  try {
    const incident = await IncidentService.getIncidentById(id);
    if (!incident) return reply.status(404).send({ error: 'Incident Not Found in Postgres' });
    
    const signals = await SignalService.getSignalsByIncident(id);
    return reply.send({ ...incident, signals });
  } catch (error: any) {
    console.error(`[DETAIL_FETCH_ERROR] Failed for ID ${id}:`, error.message);
    return reply.status(500).send({ error: `Backend Error: ${error.message}` });
  }
};

export const updateStatus = async (request: FastifyRequest, reply: FastifyReply) => {
  const { id } = request.params as { id: string };
  const { status } = request.body as { status: Status };
  
  try {
    const result = await IncidentService.updateStatus(id, status);
    return reply.send(result);
  } catch (error: any) {
    return reply.status(400).send({ error: error.message });
  }
};

export const submitRca = async (request: FastifyRequest, reply: FastifyReply) => {
  const { id } = request.params as { id: string };
  const rcaData = request.body as any;
  
  try {
    const result = await IncidentService.submitRca(id, rcaData);
    return reply.send(result);
  } catch (error: any) {
    return reply.status(400).send({ error: error.message });
  }
};
