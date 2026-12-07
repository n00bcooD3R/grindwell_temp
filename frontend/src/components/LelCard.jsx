import React from 'react';
import { Flame } from 'lucide-react';

export default function LelCard({ title, value, isSpare = false, isConnected = true }) {
  const isOffline = !isConnected || value === null || value === undefined;

  let statusClass = 'badge-normal';
  let fillColor = 'var(--color-normal)';
  let statusText = 'NORMAL';

  if (isOffline) {
    statusClass = 'badge-offline';
    fillColor = '#64748B';
    statusText = 'OFFLINE';
  } else if (isSpare) {
    statusClass = 'badge-normal';
    fillColor = 'var(--text-muted)';
    statusText = 'SPARE';
  } else if (value > 20.0) {
    statusClass = 'badge-alarm';
    fillColor = 'var(--color-alarm)';
    statusText = 'HIGH ALARM';
  } else if (value > 15.0) {
    statusClass = 'badge-warning';
    fillColor = 'var(--color-warning)';
    statusText = 'ELEVATED';
  }

  const fillPct = isOffline ? 0 : Math.min(100, Math.max(0, value || 0));

  return (
    <div className="scada-card" style={{
      width: '100%',
      minWidth: 0,
      padding: '10px 8px',
      background: 'linear-gradient(135deg, rgba(30, 20, 35, 0.95) 0%, rgba(13, 22, 39, 0.95) 100%)',
      border: isOffline ? '1px solid var(--border-color)' : (isSpare ? '1px solid var(--border-color)' : '1px solid rgba(255, 51, 102, 0.2)'),
      display: 'flex',
      flexDirection: 'column',
      justify: 'space-between',
      boxSizing: 'border-box'
    }}>
      
      {/* Card Header Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '8px', overflow: 'hidden' }}>
        <Flame size={12} color={isOffline || isSpare ? '#64748B' : 'var(--color-warning)'} style={{ flexShrink: 0 }} />
        <span className="scada-title" style={{
          color: isOffline ? '#64748B' : (isSpare ? 'var(--text-muted)' : 'var(--color-warning)'),
          fontSize: '0.7rem',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}>
          {title}
        </span>
      </div>

      {/* Sensor Value */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '6px' }}>
        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600 }}>LEL (%)</span>
        <span className="mono-val" style={{ fontSize: '1.3rem', color: fillColor, whiteSpace: 'nowrap' }}>
          {isOffline || value === null || value === undefined ? '---' : value.toFixed(0)}
        </span>
      </div>

      {/* Progress scale */}
      <div className="scale-bar-track" style={{ marginBottom: '4px', height: '6px' }}>
        <div className="scale-bar-fill" style={{ width: `${fillPct}%`, backgroundColor: fillColor }} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.6rem', color: 'var(--text-dark)', marginBottom: '8px' }}>
        <span>0</span>
        <span>100</span>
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
