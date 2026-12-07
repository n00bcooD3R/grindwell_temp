import React, { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import { setSetpoint } from '../services/api';

export default function SetpointModal({ isOpen, onClose, target }) {
  const [val, setVal] = useState(130);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (target) {
      setVal(target.sp || 130);
      setErr('');
    }
  }, [target]);

  if (!isOpen || !target) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErr('');
    try {
      await setSetpoint(target.unitKey, target.zoneIndex, val);
      setLoading(false);
      onClose();
    } catch (e) {
      setErr(e.message);
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(5, 10, 18, 0.8)', backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <div className="scada-card" style={{ width: '360px', padding: '24px', border: '1px solid var(--color-cyan)', boxShadow: '0 0 30px rgba(0,242,254,0.2)' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 className="scada-title" style={{ color: '#FFF' }}>ADJUST SET VALUE (SV)</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ fontSize: '0.85rem', color: 'var(--color-cyan)', fontWeight: 700, marginBottom: '16px' }}>
          Target: {target.title} ({target.unitKey.toUpperCase()} DB1)
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>
              Set Value (SV) Temperature (°C) [Range: 0 - 200°C]
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              max="200"
              value={val}
              onChange={(e) => setVal(parseFloat(e.target.value))}
              className="mono-val"
              style={{
                width: '100%', padding: '10px 14px', background: '#091322',
                border: '1px solid var(--border-color)', borderRadius: '6px',
                color: '#FFF', fontSize: '1.4rem'
              }}
              required
            />
            <input
              type="range"
              min="80"
              max="180"
              value={val}
              onChange={(e) => setVal(parseFloat(e.target.value))}
              style={{ width: '100%', marginTop: '12px', accentColor: 'var(--color-cyan)' }}
            />
          </div>

          {err && (
            <div style={{ color: 'var(--color-alarm)', fontSize: '0.75rem', marginBottom: '12px' }}>
              {err}
            </div>
          )}

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button type="button" className="btn-scada" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-scada btn-cyan" disabled={loading}>
              <Check size={16} /> {loading ? 'Writing to PLC...' : 'Apply Set Value (SV)'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
