import React, { useState } from 'react';
import { Settings, Save, RefreshCw } from 'lucide-react';
import { updateConfig } from '../services/api';

export default function SettingsView({ telemetry }) {
  const [plcIp, setPlcIp] = useState('192.168.0.1');
  const [simMode, setSimMode] = useState(telemetry?.mode === 'SIMULATED');
  const [msg, setMsg] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await updateConfig(simMode, plcIp);
      setMsg('Configuration updated successfully!');
      setTimeout(() => setMsg(''), 3000);
    } catch (e) {
      setMsg(`Error: ${e.message}`);
    }
  };

  return (
    <div className="scada-card" style={{ padding: '24px', maxWidth: '600px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <Settings size={22} color="var(--color-cyan)" />
        <h3 className="scada-title" style={{ color: '#FFF' }}>PLC SYSTEM & GATEWAY CONFIGURATION</h3>
      </div>

      <form onSubmit={handleSave}>
        <div style={{ marginBottom: '16px' }}>
          <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
            Siemens S7 PLC IP Address
          </label>
          <input
            type="text"
            value={plcIp}
            onChange={(e) => setPlcIp(e.target.value)}
            style={{ width: '100%', padding: '10px', background: '#091322', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#FFF', fontFamily: 'var(--font-mono)' }}
          />
        </div>

        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={simMode}
              onChange={(e) => setSimMode(e.target.checked)}
              style={{ width: '18px', height: '18px', accentColor: 'var(--color-cyan)' }}
            />
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFF' }}>
              Force Simulation Mode (Thermal Physics Engine)
            </span>
          </label>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', marginLeft: '28px' }}>
            When enabled, the backend generates realistic process values without contacting the physical PLC hardware.
          </p>
        </div>

        {msg && <div style={{ marginBottom: '16px', fontSize: '0.8rem', color: 'var(--color-normal)' }}>{msg}</div>}

        <button type="submit" className="btn-scada btn-cyan">
          <Save size={16} /> Save Configuration
        </button>
      </form>
    </div>
  );
}
