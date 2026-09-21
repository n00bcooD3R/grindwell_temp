import React, { useState } from 'react';
import { FileSpreadsheet, Download } from 'lucide-react';

export default function ExportModal() {
  const now = new Date();
  const todayStr = now.toISOString().substring(0, 10);
  const [start, setStart] = useState(`${todayStr}T00:00`);
  const [end, setEnd] = useState(`${todayStr}T23:59`);

  const handleDownload = () => {
    const url = `http://localhost:8000/api/export.xlsx?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="scada-card" style={{ padding: '24px', maxWidth: '600px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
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

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
        <div>
          <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Start Time</label>
          <input
            type="datetime-local"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            style={{ width: '100%', padding: '10px', background: '#091322', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#FFF' }}
          />
        </div>
        <div>
          <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>End Time</label>
          <input
            type="datetime-local"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            style={{ width: '100%', padding: '10px', background: '#091322', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#FFF' }}
          />
        </div>
      </div>

      <button className="btn-scada btn-cyan" onClick={handleDownload} style={{ width: '100%', justifyContent: 'center', padding: '12px' }}>
        <Download size={18} /> Export Process Data (.xlsx)
      </button>
    </div>
  );
}
