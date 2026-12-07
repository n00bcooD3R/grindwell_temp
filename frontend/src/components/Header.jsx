import React, { useState, useEffect } from 'react';
import { ShieldCheck, AlertTriangle, Cpu, Radio, Zap } from 'lucide-react';
import { triggerTestAlarm } from '../services/api';

export default function Header({ telemetry }) {
  const [timeStr, setTimeStr] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      const d = new Date();
      setTimeStr(d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' + d.toLocaleTimeString('en-GB'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const status = telemetry?.status_summary || 'NORMAL';
  const mode = telemetry?.mode || 'REAL_PLC';
  const isConnected = telemetry?.connected ?? true;

  const handleTestAlarm = async (type) => {
    try {
      await triggerTestAlarm(type);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <header className="scada-card" style={{ borderRadius: '0 0 12px 12px', padding: '12px 24px', marginBottom: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        
        {/* Company Logo & Brand Name */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          
          {/* STDA Logo Frame */}
          <div style={{
            background: '#FFFFFF',
            padding: '4px 10px',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justify: 'center',
            boxShadow: '0 0 12px rgba(255, 255, 255, 0.2)',
            height: '46px'
          }}>
            <img
              src="/stda_logo.png"
              alt="M/s Sensotech Design and Automation"
              style={{ height: '38px', width: 'auto', objectFit: 'contain' }}
            />
          </div>

          <div>
            <h1 style={{
              fontSize: '1.25rem',
              fontWeight: 800,
              letterSpacing: '0.03em',
              background: 'linear-gradient(90deg, #FFFFFF 0%, #38BDF8 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              M/s Sensotech Design and Automation
            </h1>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Temperature monitor and Control System
            </p>
          </div>
        </div>

        {/* Status Indicators & Clock */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          
          {/* System Mode Pill */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#091426', padding: '6px 12px', borderRadius: '8px', border: '1px solid #1E3456' }}>
            <Cpu size={16} color="var(--color-cyan)" />
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              MODE: <span style={{
                color: mode === 'REAL_PLC' ? '#10B981' : (mode === 'PLC_DISCONNECTED' ? 'var(--color-warning)' : '#38BDF8'),
                fontWeight: 800
              }}>
                {mode === 'REAL_PLC' ? 'REAL PLC (LIVE)' : (mode === 'PLC_DISCONNECTED' ? 'REAL PLC (OFFLINE)' : 'SIMULATION')}
              </span>
            </span>
          </div>

          {/* Connection Indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#091426', padding: '6px 12px', borderRadius: '8px', border: '1px solid #1E3456' }}>
            <Radio size={16} color={isConnected ? 'var(--color-normal)' : 'var(--color-alarm)'} />
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              PLC: <span style={{ color: isConnected ? 'var(--color-normal)' : 'var(--color-alarm)' }}>
                {isConnected ? 'CONNECTED' : 'DISCONNECTED'}
              </span>
            </span>
          </div>

          {/* Overall Process Status Badge */}
          <div className={`badge ${!isConnected ? 'badge-alarm' : (status === 'ALARM' ? 'badge-alarm' : status === 'WARNING' ? 'badge-warning' : 'badge-normal')}`}>
            {!isConnected ? <AlertTriangle size={14} /> : (status === 'ALARM' ? <AlertTriangle size={14} /> : <ShieldCheck size={14} />)}
            {!isConnected ? 'PLC OFFLINE / COMM LOSS' : (status === 'ALARM' ? 'SYSTEM ALARM ACTIVE' : status === 'WARNING' ? 'SYSTEM WARNING' : 'SYSTEM RUNNING')}
          </div>

          {/* Clock */}
          <div className="mono-val" style={{ fontSize: '0.9rem', color: 'var(--color-cyan)', background: '#070D18', padding: '6px 14px', borderRadius: '8px', border: '1px solid #1E3456' }}>
            {timeStr || '17 Sep 2026 14:28:36'}
          </div>

          {/* Quick Simulation Trigger Actions */}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn-scada" onClick={() => handleTestAlarm('high_temp')} title="Simulate High Temp Alarm">
              <Zap size={14} color="var(--color-warning)" /> Test Temp Alarm
            </button>
            <button className="btn-scada" onClick={() => handleTestAlarm('lel_high')} title="Simulate LEL Gas Alarm">
              <AlertTriangle size={14} color="var(--color-alarm)" /> Test LEL Alarm
            </button>
          </div>

        </div>

      </div>
    </header>
  );
}
