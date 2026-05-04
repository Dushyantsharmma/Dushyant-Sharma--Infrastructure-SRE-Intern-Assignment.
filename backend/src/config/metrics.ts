import { Registry, collectDefaultMetrics, Counter, Histogram } from 'prom-client';

export const register = new Registry();
collectDefaultMetrics({ register });

export const signalCounter = new Counter({
  name: 'ims_signals_total',
  help: 'Total number of signals ingested',
  labelNames: ['severity', 'componentId'],
});

export const ingestionLatency = new Histogram({
  name: 'ims_ingestion_latency_ms',
  help: 'Time taken to process a signal from API to DB',
  labelNames: ['componentId'],
  buckets: [10, 50, 100, 200, 500, 1000],
});

register.registerMetric(signalCounter);
register.registerMetric(ingestionLatency);
