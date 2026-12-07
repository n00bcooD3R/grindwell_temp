import React, { useState } from 'react';
import { FileSpreadsheet, Download, Clock } from 'lucide-react';

export default function ExportModal() {
  const now = new Date();
  const todayStr = now.toISOString().substring(0, 10);
  const [start, setStart] = useState(`${todayStr}T00:00`);
  const [end, setEnd] = useState(`${todayStr}T23:59`);
  const [interval, setInterval] = useState('5'); // Default: 5 seconds

  const handleDownload = () => {
    const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
    const url = `${protocol}//${window.location.host}/api/export.xlsx?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}&interval=${interval}`;
    window.open(url, '_blank');
  };

  return (
    <div className="scada-card" style={{ padding: '24px', maxWidth: '600px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <div style={{ background: 'rgba(0, 230, 118, 0.15)', padding: '10px', borderRadius: '8px', border: '1px solid var(--color-normal)' }}>
          <FileSpreadsheet size={24} color="var(--color-normal)" />
        </div>
        <div>
          <h3 className="scada-title" style={{ color: '#FFF' }}>EXCEL TELEMETRY REPORT EXPORTER</h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Generate formatted Excel spreadsheet containing process logs, trends, and alarm records.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
        <div>
          <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
            Start Time
          </label>
          <input
            type="datetime-local"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            style={{ width: '100%', padding: '10px', background: '#091322', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#FFF' }}
          />
        </div>
        <div>
          <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
            End Time
          </label>
          <input
            type="datetime-local"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            style={{ width: '100%', padding: '10px', background: '#091322', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#FFF' }}
          />
        </div>
      </div>

      {/* Sampling Interval Selector */}
      <div style={{ marginBottom: '24px' }}>
        <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', fontWeight: 600 }}>
          <Clock size={14} color="var(--color-cyan)" />
          Report Sampling Interval (Min: 5 sec | Max: 2 hr)
        </label>
        <select
          value={interval}
          onChange={(e) => setInterval(e.target.value)}
          style={{
            width: '100%',
            padding: '10px 12px',
            background: '#091322',
            border: '1px solid var(--border-color)',
            borderRadius: '6px',
            color: '#FFF',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          <option value="5">Every 5 Seconds (Minimum)</option>
          <option value="10">Every 10 Seconds</option>
          <option value="30">Every 30 Seconds</option>
          <option value="60">Every 1 Minute</option>
          <option value="300">Every 5 Minutes</option>
          <option value="900">Every 15 Minutes</option>
          <option value="1800">Every 30 Minutes</option>
          <option value="3600">Every 1 Hour</option>
          <option value="7200">Every 2 Hours (Maximum)</option>
        </select>
        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
          Select how frequently temperature telemetry data points are sampled in the exported Excel spreadsheet.
        </p>
      </div>

      <button className="btn-scada btn-cyan" onClick={handleDownload} style={{ width: '100%', justifyContent: 'center', padding: '12px', borderRadius: '8px', fontWeight: 700 }}>
        <Download size={18} /> Export Process Data (.xlsx)
      </button>
    </div>
  );
}
