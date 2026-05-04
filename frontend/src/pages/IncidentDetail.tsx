import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchIncident, updateIncidentStatus, submitRca } from '../services/api';
import { ChevronLeft, Database, FileText } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const IncidentDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [incident, setIncident] = useState<any>(null);
  const [rcaForm, setRcaForm] = useState({
    rootCauseCategory: '',
    fixApplied: '',
    preventionSteps: '',
  });

  const loadIncidentData = async () => {
    try {
      const data = await fetchIncident(id!);
      setIncident(data);
    } catch (err) {
      console.error('Failed to load incident:', err);
    }
  };

  useEffect(() => {
    loadIncidentData();
    const interval = setInterval(loadIncidentData, 5000);
    return () => clearInterval(interval);
  }, [id]);

  const handleStatusChange = async (status: string) => {
    try {
      await updateIncidentStatus(id!, status);
      await loadIncidentData();
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const [submitting, setSubmitting] = useState(false);

  const handleRcaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await submitRca(id!, rcaForm as any);
      await loadIncidentData();
    } catch (err) {
      alert('Failed to submit RCA');
    } finally {
      setSubmitting(false);
    }
  };

  if (!incident) return <div className="dashboard-container">Loading Incident Context...</div>;

  const isResolved = incident.status === 'RESOLVED' || incident.status === 'CLOSED';

  return (
    <div className="dashboard-container animate-fade-in">
      <button 
        onClick={() => navigate('/')} 
        className="glass-card" 
        style={{ 
          display: 'inline-flex', 
          alignItems: 'center', 
          gap: '0.5rem', 
          padding: '0.5rem 1rem', 
          marginBottom: '2rem', 
          cursor: 'pointer', 
          fontSize: '0.875rem', 
          fontWeight: 600,
          color: 'var(--accent-secondary)',
          border: '1px solid var(--accent-secondary)',
          background: 'rgba(14, 165, 233, 0.1)'
        }}
      >
        <ChevronLeft size={16} />
        Back to Fleet Overview
      </button>

      <div className="main-grid" style={{ gap: '2rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* INCIDENT HEADER CARD */}
          <div className="glass-card" style={{ borderLeft: `6px solid var(--${incident.severity === 'P0' ? 'danger' : 'warning'})` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                  <span className={`severity-dot dot-${incident.severity}`} style={{ width: '12px', height: '12px' }}></span>
                  <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>{incident.componentId}</h1>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                  Incident ID: {incident.id} • Opened {formatDistanceToNow(new Date(incident.createdAt))} ago
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 600, display: 'block' }}>CURRENT STATE</span>
                <span style={{ color: `var(--${incident.status === 'OPEN' ? 'danger' : incident.status === 'INVESTIGATING' ? 'warning' : 'success'})`, fontWeight: 800, fontSize: '1.5rem' }}>
                  {incident.status}
                </span>
              </div>
            </div>

            <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem' }}>
              {incident.status === 'OPEN' && (
                <button onClick={() => handleStatusChange('INVESTIGATING')} className="incident-item-mini" style={{ background: 'var(--accent-primary)', color: 'white', padding: '0.75rem 1.5rem', cursor: 'pointer', border: 'none' }}>
                  Start Investigation
                </button>
              )}
              {incident.status === 'INVESTIGATING' && (
                <button onClick={() => handleStatusChange('RESOLVED')} className="incident-item-mini" style={{ background: 'var(--success)', color: 'white', padding: '0.75rem 1.5rem', cursor: 'pointer', border: 'none' }}>
                  Mark as Resolved
                </button>
              )}
            </div>
          </div>

          {/* MONGODB SIGNALS CARD */}
          <div className="glass-card">
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Database size={20} color="var(--accent-secondary)" />
              Raw Signals from MongoDB (Lake)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '500px', overflowY: 'auto', paddingRight: '0.5rem' }}>
              {incident.signals?.map((signal: any) => (
                <div key={signal._id} style={{ background: 'rgba(0,0,0,0.2)', padding: '1.25rem', borderRadius: '0.75rem', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    <span>{new Date(signal.timestamp).toLocaleString()}</span>
                    <span>Trace: {signal.payload?.traceId || 'N/A'}</span>
                  </div>
                  <pre style={{ fontSize: '0.85rem', color: '#e2e8f0', overflowX: 'auto' }}>
                    {JSON.stringify(signal.payload, null, 2)}
                  </pre>
                </div>
              ))}
              {!incident.signals?.length && <p style={{ color: 'var(--text-secondary)', padding: '2rem', textAlign: 'center' }}>No telemetry data attached</p>}
            </div>
          </div>
        </div>

        {/* RCA SIDEBAR */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <div className="glass-card">
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <FileText size={20} color="var(--accent-primary)" />
              RCA Execution
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              SRE policy requires a full Root Cause Analysis before an incident can be transitioned to CLOSED.
            </p>

            <form onSubmit={handleRcaSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>ROOT CAUSE</label>
                <textarea 
                  required
                  disabled={!isResolved || incident.status === 'CLOSED'}
                  value={rcaForm.rootCauseCategory}
                  onChange={e => setRcaForm(prev => ({ ...prev, rootCauseCategory: e.target.value }))}
                  placeholder="What broke?" 
                  style={{ width: '100%', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border)', borderRadius: '0.5rem', padding: '0.75rem', color: 'white', minHeight: '80px' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>RESOLUTION</label>
                <textarea 
                  required
                  disabled={!isResolved || incident.status === 'CLOSED'}
                  value={rcaForm.fixApplied}
                  onChange={e => setRcaForm(prev => ({ ...prev, fixApplied: e.target.value }))}
                  placeholder="How did you fix it?" 
                  style={{ width: '100%', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border)', borderRadius: '0.5rem', padding: '0.75rem', color: 'white', minHeight: '80px' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>PREVENTION</label>
                <textarea 
                  required
                  disabled={!isResolved || incident.status === 'CLOSED'}
                  value={rcaForm.preventionSteps}
                  onChange={e => setRcaForm(prev => ({ ...prev, preventionSteps: e.target.value }))}
                  placeholder="How to prevent recurrence?" 
                  style={{ width: '100%', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border)', borderRadius: '0.5rem', padding: '0.75rem', color: 'white', minHeight: '80px' }}
                />
              </div>

              {incident.status !== 'CLOSED' ? (
                <button 
                  type="submit" 
                  disabled={!isResolved}
                  style={{ 
                    padding: '1rem', 
                    borderRadius: '0.75rem', 
                    border: 'none', 
                    background: isResolved ? 'var(--accent-primary)' : 'rgba(255,255,255,0.05)', 
                    color: isResolved ? 'white' : 'var(--text-secondary)',
                    fontWeight: 700,
                    cursor: isResolved ? 'pointer' : 'not-allowed',
                    marginTop: '1rem'
                  }}
                >
                  Submit RCA & Close
                </button>
              ) : (
                <div style={{ background: 'var(--success)', color: 'white', padding: '1rem', borderRadius: '0.75rem', textAlign: 'center', fontWeight: 700 }}>
                  MTTR: {incident.mttrMinutes} minutes
                </div>
              )}
              
              {!isResolved && (
                <p style={{ color: 'var(--danger)', fontSize: '0.75rem', textAlign: 'center', fontWeight: 600 }}>
                  * Resolve the incident first to enable RCA submission.
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IncidentDetail;
