const axios = require('axios');

const API_URL = 'http://localhost:3000/api/ingest';
const API_KEY = 'IMS_SECRET_2026';

const sendSignal = async (component, severity, error) => {
  try {
    await axios.post(API_URL, {
      componentId: component,
      severity: severity,
      payload: { error, latency: Math.floor(Math.random() * 5000) }
    }, { headers: { 'x-api-key': API_KEY } });
    console.log(`✅ Signal sent for ${component}: ${error}`);
  } catch (err) {
    console.error(`❌ Failed for ${component}`);
  }
};

const runSimulation = async () => {
  console.log('🚀 PHASE 1: RDBMS CLUSTER OUTAGE (P0)...');
  for(let i=0; i<15; i++) {
    await sendSignal('RDBMS_MAIN_CLUSTER', 'P0', 'Max connections exceeded - Database dropping queries');
  }

  console.log('\n⏳ Waiting 5 seconds for alert propagation...');
  await new Promise(r => setTimeout(r, 5000));

  console.log('\n🚀 PHASE 2: MCP_GATEWAY CASCADE FAILURE (P1)...');
  for(let i=0; i<10; i++) {
    await sendSignal('MCP_GATEWAY_INDIA', 'P1', 'Service unreachable - Downstream dependency (RDBMS) timed out');
  }

  console.log('\n🚀 PHASE 3: DISTRIBUTED_CACHE_SPIKE (P2)...');
  for(let i=0; i<5; i++) {
    await sendSignal('REDIS_CACHE_01', 'P2', 'Cache eviction spike - Latency > 200ms');
  }

  console.log('\n✨ SIMULATION COMPLETE. Check your Dashboard for the Incident Storm!');
};

runSimulation();
