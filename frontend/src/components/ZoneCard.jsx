import React from 'react';
import { Edit2 } from 'lucide-react';

export default function ZoneCard({ title, sp, pv, unitKey, zoneIndex, onOpenSetpoint }) {
  let statusClass = 'badge-normal';
  let fillColor = 'var(--color-normal)';
  let statusText = 'NORMAL';

  if (pv > 130.0) {
    statusClass = 'badge-alarm';
    fillColor = 'var(--color-alarm)';
    statusText = 'HIGH ALARM';
  } else if (pv > 125.0) {
    statusClass = 'badge-warning';
    fillColor = 'var(--color-warning)';
    statusText = 'ELEVATED';
  }

  const fillPct = Math.min(100, Math.max(0, (pv / 200) * 100));

  return (
    <div className="scada-card" style={{
      width: '100%',
      minWidth: 0,
      padding: '10px 8px',
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      justify: 'space-between',
      boxSizing: 'border-box'
    }}>
      
      {/* Header Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', overflow: 'hidden' }}>
        <span className="scada-title" style={{ fontSize: '0.7rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</span>
        <button
          onClick={() => onOpenSetpoint(unitKey, zoneIndex, sp, title)}
          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px', flexShrink: 0 }}
          title="Adjust Setpoint"
        >
          <Edit2 size={12} />
        </button>
      </div>

      {/* Setpoint (SP) Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '4px' }}>
        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600 }}>SP (°C)</span>
        <span className="mono-val" style={{ fontSize: '1.05rem', color: '#FFF' }}>{sp?.toFixed(0) || 130}</span>
      </div>

      {/* Process Value (PV) Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '6px' }}>
        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600 }}>PV (°C)</span>
        <span className="mono-val" style={{ fontSize: '1.25rem', color: fillColor, whiteSpace: 'nowrap' }}>{pv?.toFixed(1) || '0.0'}</span>
      </div>

      {/* Progress scale bar */}
      <div className="scale-bar-track" style={{ marginBottom: '4px', height: '6px' }}>
        <div className="scale-bar-fill" style={{ width: `${fillPct}%`, backgroundColor: fillColor }} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.6rem', color: 'var(--text-dark)', marginBottom: '8px' }}>
        <span>0</span>
        <span>200</span>
      </div>

      {/* Status Pill */}
      <div style={{ textAlign: 'center', width: '100%' }}>
        <span className={`badge ${statusClass}`} style={{ width: '100%', justifyContent: 'center', fontSize: '0.6rem', padding: '3px 2px', letterSpacing: '0', whiteSpace: 'nowrap' }}>
          {statusText}
        </span>
      </div>

    </div>
  );
}
