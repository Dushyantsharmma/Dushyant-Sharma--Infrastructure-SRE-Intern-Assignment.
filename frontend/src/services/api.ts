import axios from 'axios';

const API_URL = 'http://localhost:3000/api';

export const api = axios.create({
  baseURL: API_URL,
});

export interface Incident {
  id: string;
  componentId: string;
  severity: 'P0' | 'P1' | 'P2';
  status: 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'CLOSED';
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  closedAt?: string;
  mttrMinutes?: number;
  rca?: RCA;
  signals?: Signal[];
}

export interface RCA {
  startTime: string;
  endTime: string;
  rootCauseCategory: string;
  fixApplied: string;
  preventionSteps: string;
}

export interface Signal {
  id: string;
  componentId: string;
  severity: string;
  payload: any;
  timestamp: string;
}

export const fetchIncidents = () => api.get<Incident[]>('/incidents').then(r => r.data);
export const fetchIncident = (id: string) => api.get<Incident>(`/incidents/${id}`).then(r => r.data);
export const updateIncidentStatus = (id: string, status: string) => api.patch(`/incidents/${id}/status`, { status }).then(r => r.data);
export const submitRca = (id: string, data: RCA) => api.post(`/incidents/${id}/rca`, data).then(r => r.data);
export const fetchMetrics = () => api.get('/metrics').then(r => r.data);
