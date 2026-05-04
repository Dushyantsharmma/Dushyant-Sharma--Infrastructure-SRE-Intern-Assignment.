const axios = require('axios');

const API_URL = 'http://localhost:3000/api/ingest';
const API_KEY = 'IMS_SECRET_2026';
const COMPONENTS = [
  'RDBMS_CLUSTER_MAIN',
  'REDIS_CACHE_01',
  'MCP_GATEWAY_INDIA',
  'ASYNC_QUEUE_WORKER',
  'NOSQL_STORE_ANALYTICS'
];

async function sendSignal(componentId, severity, payload) {
  try {
    await axios.post(API_URL, {
      componentId,
      severity,
      payload
    }, {
      headers: { 'x-api-key': API_KEY }
    });
  } catch (error) {
    const status = error.response ? error.response.status : 'NETWORK_ERROR';
    console.error(`[ERROR ${status}] ${error.message}`);
    if (status === 401) console.error('Hint: The API Key is missing or incorrect.');
    if (status === 'NETWORK_ERROR') console.error('Hint: Is the backend server running on port 3000?');
  }
}

async function simulateFailure(componentId, severity, signalCount) {
  console.log(`\n🚀 Simulating ${severity} failure for ${componentId} (${signalCount} signals)`);
  
  for (let i = 0; i < signalCount; i++) {
    await sendSignal(componentId, severity, {
      error: "Service unreachable",
      node: `worker-${Math.floor(Math.random() * 100)}`,
      latency: Math.floor(Math.random() * 5000)
    });
    
    if (i % 10 === 0) process.stdout.write('.');
    // Small delay to prevent overwhelming the local CPU
    await new Promise(r => setTimeout(r, 10)); 
  }
  console.log('\n✅ Batch complete.');
}

async function run() {
  console.log('--- IMS MOCK DATA GENERATOR ---');
  
  // 1. Simulate RDBMS Outage (P0)
  await simulateFailure(COMPONENTS[0], 'P0', 100);
  
  // 2. Simulate Cache Latency (P2)
  await simulateFailure(COMPONENTS[1], 'P2', 30);

  // 3. Simulate MCP Failure (P1)
  await simulateFailure(COMPONENTS[2], 'P1', 50);

  console.log('\n✨ All simulations triggered.');
}

run();
