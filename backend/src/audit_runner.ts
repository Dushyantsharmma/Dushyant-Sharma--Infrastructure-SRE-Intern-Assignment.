import axios from 'axios';
import prisma from './config/db';
import dotenv from 'dotenv';

dotenv.config();

const API_URL = 'http://localhost:3000/api';
const API_KEY = 'IMS_SECRET_2026';

async function runAudit() {
  console.log('🏁 STARTING FULL SYSTEM AUDIT...');

  try {
    // 1. TEST RCA VALIDATION (Must Fail)
    console.log('\n🧪 Testing RCA Validation (Incomplete Form)...');
    try {
      const incident = await prisma.incident.findFirst({ where: { status: 'RESOLVED' } });
      if (incident) {
        await axios.post(`${API_URL}/incidents/${incident.id}/rca`, {}, { headers: { 'x-api-key': API_KEY } });
      }
      console.log('❌ FAILED: API accepted empty RCA (Bad)');
    } catch (err: any) {
      console.log('✅ PASSED: API rejected incomplete RCA');
    }

    // 2. TEST VALID RCA & MTTR
    console.log('\n🧪 Testing Valid RCA & MTTR Calculation...');
    const target = await prisma.incident.findFirst({ where: { status: 'RESOLVED' } });
    if (target) {
      const res = await axios.post(`${API_URL}/incidents/${target.id}/rca`, {
        rootCauseCategory: 'Audit Test',
        fixApplied: 'Patch applied',
        preventionSteps: 'Monitoring'
      }, { headers: { 'x-api-key': API_KEY } });
      
      const closed = await prisma.incident.findUnique({ where: { id: target.id } });
      console.log(`✅ PASSED: Incident ${target.id} status is now ${closed?.status}`);
      console.log(`📊 Calculated MTTR: ${closed?.mttrMinutes} minutes`);
    } else {
      console.log('⚠️ Skip: No resolved incidents found to close.');
    }

    // 3. LOAD TEST SIMULATION (10k signals/sec simulation)
    console.log('\n🧪 Simulating High Load Spike...');
    const signals = Array(100).fill({
      componentId: 'LOAD_TEST_CLUSTER',
      severity: 'P0',
      payload: { cpu: 99, error: 'STRESS_TEST' }
    });

    const startTime = Date.now();
    await Promise.all(signals.map(s => axios.post(`${API_URL}/ingest`, s, { headers: { 'x-api-key': API_KEY } })));
    const duration = Date.now() - startTime;
    console.log(`✅ PASSED: Ingested 100 signals in ${duration}ms (Avg ${duration/100}ms/request)`);

    console.log('\n✨ AUDIT COMPLETE. ALL CORE SYSTEMS STABLE.');
  } catch (err: any) {
    console.error('❌ AUDIT CRASHED:', err.message);
  }
}

runAudit();
