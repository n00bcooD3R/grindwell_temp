import React from 'react';
import { Disc, ArrowRight } from 'lucide-react';

export default function ProcessFlow({ maker, sizer }) {
  const getZoneColor = (pv) => {
    if (pv === null || pv === undefined) return '#64748B';
    if (pv > 130.0) return 'var(--color-alarm)';
    if (pv > 125.0) return 'var(--color-warning)';
    return 'var(--color-normal)';
  };

  return (
    <div className="scada-card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 className="scada-title">PROCESS FLOW OVERVIEW (HMI SYNOPTIC DIAGRAM)</h3>
        <span style={{ fontSize: '0.75rem', color: 'var(--color-cyan)', fontWeight: 600 }}>
          LINE SPEED: 25.0 m/min
        </span>
      </div>

      {/* Synoptic Layout Container */}
      <div style={{
        background: '#070F1C',
        border: '1px solid #1A2E4B',
        borderRadius: '10px',
        padding: '24px 16px',
        display: 'flex',
        alignItems: 'center',
        justify: 'space-around',
        flexWrap: 'wrap',
        gap: '12px',
        position: 'relative',
        overflow: 'hidden'
      }}>
        
        {/* Animated Process Moving Web Line Background */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50px',
          right: '50px',
          height: '4px',
          background: 'repeating-linear-gradient(90deg, #00F2FE 0, #00F2FE 15px, transparent 15px, transparent 30px)',
          backgroundSize: '60px 100%',
          animation: 'move-web 2s linear infinite',
          zIndex: 1,
          opacity: 0.6
        }} />

        <style>{`
          @keyframes move-web {
            0% { background-position: 0 0; }
            100% { background-position: 60px 0; }
          }
          @keyframes spin-roller {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}</style>

        {/* Unwinder Roller */}
        <div style={{ textAlign: 'center', zIndex: 2 }}>
          <div style={{ animation: 'spin-roller 4s linear infinite', display: 'inline-block' }}>
            <Disc size={44} color="#64748B" strokeWidth={1.5} />
          </div>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, marginTop: '4px', color: 'var(--text-muted)' }}>Unwinder</div>
        </div>

        <ArrowRight size={20} color="var(--color-cyan)" style={{ zIndex: 2 }} />

        {/* MAKER BLOCK */}
        <div style={{
          background: 'linear-gradient(180deg, #11223A 0%, #0A1627 100%)',
          border: '2px solid #2563EB',
          borderRadius: '8px',
          padding: '12px 16px',
          textAlign: 'center',
          zIndex: 2,
          minWidth: '220px'
        }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#60A5FA', marginBottom: '10px', textTransform: 'uppercase' }}>
            Maker Unit
          </div>
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
            {[
              { id: 'Z1', pv: maker?.zone1?.pv },
              { id: 'Z2', pv: maker?.zone2?.pv },
              { id: 'Z3', pv: maker?.zone3?.pv },
            ].map((z) => (
              <div key={z.id} style={{
                background: '#060D17',
                border: `1px solid ${getZoneColor(z.pv)}`,
                borderRadius: '6px',
                padding: '6px 8px',
                minWidth: '55px',
                boxShadow: `0 0 8px ${getZoneColor(z.pv)}40`
              }}>
                <div style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)' }}>{z.id}</div>
                <div className="mono-val" style={{ fontSize: '0.85rem', color: getZoneColor(z.pv) }}>
                  {z.pv !== null && z.pv !== undefined ? `${z.pv.toFixed(0)}°C` : '---'}
                </div>
              </div>
            ))}
          </div>
        </div>

        <ArrowRight size={20} color="var(--color-cyan)" style={{ zIndex: 2 }} />

        {/* SIZER BLOCK */}
        <div style={{
          background: 'linear-gradient(180deg, #0F2D3A 0%, #071924 100%)',
          border: '2px solid #0D9488',
          borderRadius: '8px',
          padding: '12px 16px',
          textAlign: 'center',
          zIndex: 2,
          minWidth: '280px'
        }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#2DD4BF', marginBottom: '10px', textTransform: 'uppercase' }}>
            Sizer Unit
          </div>
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
            {[
              { id: 'Z1', pv: sizer?.zone1?.pv },
              { id: 'Z2', pv: sizer?.zone2?.pv },
              { id: 'Z3', pv: sizer?.zone3?.pv },
              { id: 'Z4', pv: sizer?.zone4?.pv },
            ].map((z) => (
              <div key={z.id} style={{
                background: '#060D17',
                border: `1px solid ${getZoneColor(z.pv)}`,
                borderRadius: '6px',
                padding: '6px 8px',
                minWidth: '55px',
                boxShadow: `0 0 8px ${getZoneColor(z.pv)}40`
              }}>
                <div style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)' }}>{z.id}</div>
                <div className="mono-val" style={{ fontSize: '0.85rem', color: getZoneColor(z.pv) }}>
                  {z.pv !== null && z.pv !== undefined ? `${z.pv.toFixed(0)}°C` : '---'}
                </div>
              </div>
            ))}
          </div>
        </div>

        <ArrowRight size={20} color="var(--color-cyan)" style={{ zIndex: 2 }} />

        {/* Winder Roller */}
        <div style={{ textAlign: 'center', zIndex: 2 }}>
          <div style={{ animation: 'spin-roller 4s linear infinite', display: 'inline-block' }}>
            <Disc size={44} color="#64748B" strokeWidth={1.5} />
          </div>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, marginTop: '4px', color: 'var(--text-muted)' }}>Winder</div>
        </div>

      </div>
    </div>
  );
}
