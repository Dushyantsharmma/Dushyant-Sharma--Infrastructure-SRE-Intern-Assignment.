import React, { useEffect, useState, useMemo } from 'react';
import { fetchIncidents, fetchMetrics } from '../services/api';
import type { Incident } from '../services/api';
import { Activity, AlertTriangle, Clock, ChevronRight, BarChart3, ShieldCheck, ShieldAlert, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { io } from 'socket.io-client';

const Dashboard: React.FC = () => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [metrics, setMetrics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSeverity, setFilterSeverity] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [incidentData, metricData] = await Promise.all([
        fetchIncidents(),
        fetchMetrics()
      ]);
      setIncidents(incidentData);
      setMetrics(metricData.map((m: any) => ({
        time: m._id.split(' ')[1],
        signals: m.count
      })));
    } catch (err) {
      console.error('Data sync failed:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const socket = io('http://localhost:3000');
    socket.on('incident-update', (update) => {
      if (update.type === 'NEW_INCIDENT') {
        setIncidents(prev => [update.data, ...prev]);
      } else if (update.type === 'METRICS_UPDATE') {
        setMetrics(prev => {
          const newData = [...prev, { 
            time: update.data.timestamp.substring(11, 16), 
            signals: update.data.count 
          }].slice(-20);
          return newData;
        });
      } else {
        setIncidents(prev => prev.map(inc => inc.id === update.data.id ? update.data : inc));
      }
    });
    return () => { socket.disconnect(); };
  }, []);

  const filteredIncidents = useMemo(() => {
    const sevOrder: Record<string, number> = { P0: 0, P1: 1, P2: 2 };
    
    return incidents
      .filter(inc => {
        const matchesSearch = inc.componentId.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesSeverity = filterSeverity ? inc.severity === filterSeverity : true;
        return matchesSearch && matchesSeverity;
      })
      .sort((a, b) => {
        // First sort by severity
        const sevDiff = sevOrder[a.severity] - sevOrder[b.severity];
        if (sevDiff !== 0) return sevDiff;
        // Then by time
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [incidents, searchQuery, filterSeverity]);

  const stats = {
    open: incidents.filter(i => i.status === 'OPEN').length,
    investigating: incidents.filter(i => i.status === 'INVESTIGATING').length,
    p0: incidents.filter(i => i.severity === 'P0' && i.status !== 'CLOSED').length,
    avgMttr: incidents.filter(i => i.mttrMinutes).reduce((acc, curr) => acc + (curr.mttrMinutes || 0), 0) / (incidents.filter(i => i.mttrMinutes).length || 1),
  };

  const isHealthy = stats.p0 === 0;

  if (loading) return <div className="dashboard-container">Loading SRE Dashboard...</div>;

  return (
    <div className="dashboard-container animate-fade-in">
      <header style={{ marginBottom: '2.5rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: 'clamp(1.5rem, 5vw, 2.5rem)', fontWeight: 800 }}>System Integrity</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Monitoring Global Telemetry • Real-time Sync Active</p>
        </div>
        <div className={`glass-card ${isHealthy ? 'status-healthy' : 'status-degraded'}`} style={{ padding: '0.75rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {isHealthy ? <ShieldCheck size={20} color="var(--success)" /> : <ShieldAlert size={20} color="var(--danger)" />}
          <span style={{ fontWeight: 700, fontSize: '0.875rem' }}>{isHealthy ? 'SYSTEM OPERATIONAL' : 'SYSTEM DEGRADED'}</span>
        </div>
      </header>

      <div className="stats-grid">
        <div className="glass-card stat-card" style={{ borderLeft: '4px solid var(--danger)' }}>
          <div className="stat-header"><span>Critical P0s</span><AlertTriangle color="var(--danger)" size={18} /></div>
          <h2 className="stat-value">{stats.p0}</h2>
        </div>
        <div className="glass-card stat-card" style={{ borderLeft: '4px solid var(--warning)' }}>
          <div className="stat-header"><span>In Progress</span><Clock color="var(--warning)" size={18} /></div>
          <h2 className="stat-value">{stats.investigating}</h2>
        </div>
        <div className="glass-card stat-card" style={{ borderLeft: '4px solid var(--success)' }}>
          <div className="stat-header"><span>Avg. MTTR</span><Activity color="var(--success)" size={18} /></div>
          <h2 className="stat-value">{Math.round(stats.avgMttr)}<span style={{ fontSize: '1rem' }}>m</span></h2>
        </div>
        <div className="glass-card stat-card" style={{ borderLeft: '4px solid var(--accent-secondary)' }}>
          <div className="stat-header"><span>Throughput</span><BarChart3 color="var(--accent-secondary)" size={18} /></div>
          <h2 className="stat-value">Live</h2>
        </div>
      </div>

      <div className="main-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* SEARCH & FILTER BAR */}
          <div className="glass-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', padding: '1rem 1.5rem' }}>
            <div style={{ flex: 1, position: 'relative', minWidth: '200px' }}>
              <Search style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} size={18} />
              <input 
                type="text" 
                placeholder="Search components..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: '0.75rem', padding: '0.75rem 1rem 0.75rem 3rem', color: 'white', outline: 'none' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {['P0', 'P1', 'P2'].map(sev => (
                <button 
                  key={sev}
                  onClick={() => setFilterSeverity(filterSeverity === sev ? null : sev)}
                  style={{ 
                    padding: '0.5rem 1rem', 
                    borderRadius: '0.5rem', 
                    border: '1px solid var(--border)', 
                    background: filterSeverity === sev ? 'var(--accent-primary)' : 'rgba(255,255,255,0.03)',
                    color: filterSeverity === sev ? 'white' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    fontSize: '0.75rem',
                    fontWeight: 700
                  }}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>

          <div className="glass-card">
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Activity size={20} color="var(--accent-secondary)" />
              Real-time Ingestion Stream
            </h3>
            <div style={{ width: '100%', height: '350px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics}>
                  <defs>
                    <linearGradient id="colorSignals" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.3}/><stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                  <XAxis dataKey="time" stroke="var(--text-secondary)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-secondary)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: '#0d1117', border: '1px solid var(--border)', borderRadius: '12px' }} />
                  <Area type="monotone" dataKey="signals" stroke="var(--accent-primary)" strokeWidth={3} fillOpacity={1} fill="url(#colorSignals)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="glass-card">
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Activity size={20} color="var(--accent-primary)" />
            Recent Incidents ({filteredIncidents.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', overflowY: 'auto', maxHeight: '600px' }}>
            {filteredIncidents.slice(0, 20).map(incident => (
              <Link to={`/incident/${incident.id}`} key={incident.id} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div className="incident-item-mini">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div className={`severity-dot dot-${incident.severity}`}></div>
                    <div>
                      <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{incident.componentId}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{incident.status} • {formatDistanceToNow(new Date(incident.createdAt))} ago</p>
                    </div>
                  </div>
                  <ChevronRight size={16} color="var(--text-secondary)" />
                </div>
              </Link>
            ))}
            {filteredIncidents.length === 0 && <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>No matching incidents</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
