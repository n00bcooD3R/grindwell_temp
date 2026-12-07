import React, { useState, useEffect } from 'react';
import { Edit2, Maximize2, Minimize2, Tv, Flame } from 'lucide-react';

const TV_PROFILES = {
  '16': { pvFont: 'clamp(1.6rem, 2.0vw, 2.2rem)', spFont: '1.4rem', cardPadding: '10px 8px', minHeight: '190px' },
  '32': { pvFont: 'clamp(1.8rem, 2.2vw, 2.6rem)', spFont: '1.6rem', cardPadding: '12px 10px', minHeight: '210px' },
  '43': { pvFont: 'clamp(2.0rem, 2.5vw, 3.0rem)', spFont: '1.8rem', cardPadding: '14px 12px', minHeight: '230px' },
  '50': { pvFont: 'clamp(2.2rem, 2.8vw, 3.3rem)', spFont: '2.0rem', cardPadding: '16px 14px', minHeight: '245px' },
  '55': { pvFont: 'clamp(2.4rem, 3.2vw, 3.8rem)', spFont: '2.2rem', cardPadding: '18px 16px', minHeight: '260px' },
  '65': { pvFont: 'clamp(2.8rem, 3.8vw, 4.4rem)', spFont: '2.5rem', cardPadding: '22px 18px', minHeight: '285px' },
  '75': { pvFont: 'clamp(3.2rem, 4.4vw, 5.0rem)', spFont: '2.8rem', cardPadding: '26px 20px', minHeight: '310px' },
  '85': { pvFont: 'clamp(3.6rem, 5.0vw, 5.8rem)', spFont: '3.2rem', cardPadding: '30px 22px', minHeight: '340px' },
};

function TvZoneCard({ title, sp, pv, unitKey, zoneIndex, onOpenSetpoint, isFullscreen, tvSize = '55', isConnected = true }) {
  const isOffline = !isConnected || pv === null || pv === undefined;

  let statusClass = 'badge-normal';
  let fillColor = 'var(--color-normal)';
  let glowColor = 'rgba(0, 230, 118, 0.4)';
  let statusText = 'NORMAL';

  if (isOffline) {
    statusClass = 'badge-offline';
    fillColor = '#64748B';
    glowColor = 'none';
    statusText = 'OFFLINE';
  } else if (pv > 130.0) {
    statusClass = 'badge-alarm';
    fillColor = 'var(--color-alarm)';
    glowColor = 'rgba(255, 51, 102, 0.6)';
    statusText = 'HIGH ALARM';
  } else if (pv > 125.0) {
    statusClass = 'badge-warning';
    fillColor = 'var(--color-warning)';
    glowColor = 'rgba(255, 179, 0, 0.5)';
    statusText = 'ELEVATED';
  }

  const profile = TV_PROFILES[tvSize] || TV_PROFILES['55'];
  const fillPct = isOffline ? 0 : Math.min(100, Math.max(0, (pv / 200) * 100));

  return (
    <div className="scada-card" style={{
      width: '100%',
      padding: isFullscreen ? profile.cardPadding : '14px 12px',
      display: 'flex',
      flexDirection: 'column',
      justify: 'space-between',
      boxSizing: 'border-box',
      background: 'linear-gradient(145deg, rgba(18, 31, 53, 0.98) 0%, rgba(9, 17, 31, 0.98) 100%)',
      border: `2px solid ${isOffline ? 'var(--border-color)' : (pv > 130 ? 'var(--color-alarm)' : 'var(--border-color)')}`,
      boxShadow: !isOffline && pv > 130 ? `0 0 30px ${glowColor}` : '0 8px 24px rgba(0,0,0,0.5)',
      borderRadius: '14px',
      overflow: 'hidden'
    }}>
      {/* Zone Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <span style={{
          fontSize: isFullscreen ? '1.25rem' : '1.1rem',
          fontWeight: 800,
          color: 'var(--color-cyan)',
          letterSpacing: '0.05em',
          textTransform: 'uppercase'
        }}>
          {title}
        </span>
      </div>

      {/* Setpoint (SP) Row */}
      <div style={{
        display: 'flex',
        justify: 'space-between',
        alignItems: 'center',
        background: 'rgba(7, 13, 24, 0.6)',
        padding: '7px 10px',
        borderRadius: '8px',
        marginBottom: '8px',
        border: '1px solid rgba(30, 52, 86, 0.5)',
        boxSizing: 'border-box'
      }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.05em' }}>
          SET VALUE (SV)
        </span>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
          <span className="mono-val" style={{ fontSize: isFullscreen ? profile.spFont : '1.8rem', color: isOffline ? '#64748B' : '#FFFFFF', lineHeight: 1, fontWeight: 800 }}>
            {isOffline || sp === null || sp === undefined ? '---' : sp.toFixed(0)}
          </span>
          <span style={{ fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 600 }}>°C</span>
        </div>
      </div>

      {/* Process Value (PV) Box */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        background: 'rgba(7, 13, 24, 0.85)',
        padding: '8px 10px',
        borderRadius: '10px',
        marginBottom: '8px',
        border: `1.5px solid ${fillColor}`,
        boxSizing: 'border-box',
        overflow: 'hidden'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.05em' }}>
            ACTUAL (PV)
          </span>
          <span className={`badge ${statusClass}`} style={{ fontSize: '0.68rem', padding: '2px 7px', letterSpacing: '0.04em' }}>
            {statusText}
          </span>
        </div>
        
        {/* Centered Large Numerical Display */}
        <div style={{
          display: 'flex',
          alignItems: 'baseline',
          justify: 'center',
          gap: '4px',
          width: '100%',
          boxSizing: 'border-box',
          overflow: 'hidden'
        }}>
          <span className="mono-val" style={{
            fontSize: isFullscreen ? profile.pvFont : 'clamp(2.0rem, 2.5vw, 3.0rem)',
            fontWeight: 900,
            color: fillColor,
            lineHeight: 1,
            whiteSpace: 'nowrap',
            textShadow: isOffline ? 'none' : `0 0 18px ${glowColor}`
          }}>
            {isOffline || pv === null || pv === undefined ? '---' : pv.toFixed(1)}
          </span>
          <span style={{
            fontSize: isFullscreen ? 'clamp(1.1rem, 1.4vw, 1.6rem)' : 'clamp(1.0rem, 1.2vw, 1.4rem)',
            color: fillColor,
            fontWeight: 800,
            lineHeight: 1
          }}>
            °C
          </span>
        </div>
      </div>

      {/* Scale Bar */}
      <div style={{ marginBottom: '6px' }}>
        <div className="scale-bar-track" style={{ height: '10px', borderRadius: '5px', background: '#050B14' }}>
          <div className="scale-bar-fill" style={{
            width: `${fillPct}%`,
            backgroundColor: fillColor,
            boxShadow: `0 0 10px ${glowColor}`,
            borderRadius: '4px'
          }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '3px', fontWeight: 600 }}>
          <span>0°C</span>
          <span>100°C</span>
          <span>200°C</span>
        </div>
      </div>

      {/* Bottom Status Pill */}
      <div style={{ textAlign: 'center', width: '100%', marginTop: '3px' }}>
        <span className={`badge ${statusClass}`} style={{
          width: '100%',
          justify: 'center',
          fontSize: '0.85rem',
          padding: '5px 8px',
          letterSpacing: '0.07em',
          fontWeight: 800,
          borderRadius: '6px'
        }}>
          {statusText}
        </span>
      </div>

    </div>
  );
}

function TvLelCard({ title, value, isSpare = false, isFullscreen, tvSize = '55', isConnected = true }) {
  const isOffline = !isConnected || value === null || value === undefined;

  let statusClass = 'badge-normal';
  let fillColor = 'var(--color-normal)';
  let glowColor = 'rgba(0, 230, 118, 0.4)';
  let statusText = 'NORMAL';

  if (isOffline) {
    statusClass = 'badge-offline';
    fillColor = '#64748B';
    glowColor = 'none';
    statusText = 'OFFLINE';
  } else if (isSpare) {
    statusClass = 'badge-normal';
    fillColor = '#64748B';
    glowColor = 'none';
    statusText = 'SPARE';
  } else if (value > 20.0) {
    statusClass = 'badge-alarm';
    fillColor = 'var(--color-alarm)';
    glowColor = 'rgba(255, 51, 102, 0.6)';
    statusText = 'HIGH ALARM';
  } else if (value > 15.0) {
    statusClass = 'badge-warning';
    fillColor = 'var(--color-warning)';
    glowColor = 'rgba(255, 179, 0, 0.5)';
    statusText = 'ELEVATED';
  }

  const fillPct = isOffline ? 0 : Math.min(100, Math.max(0, value || 0));

  return (
    <div className="scada-card" style={{
      width: '100%',
      padding: isFullscreen ? '14px 12px' : '12px 10px',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      boxSizing: 'border-box',
      background: 'linear-gradient(145deg, rgba(30, 20, 35, 0.98) 0%, rgba(13, 22, 39, 0.98) 100%)',
      border: `2px solid ${isOffline || isSpare ? 'var(--border-color)' : (value > 20 ? 'var(--color-alarm)' : (value > 15 ? 'var(--color-warning)' : 'rgba(245, 158, 11, 0.35)'))}`,
      boxShadow: (!isOffline && !isSpare && value > 15) ? `0 0 24px ${glowColor}` : '0 6px 20px rgba(0,0,0,0.5)',
      borderRadius: '12px',
      overflow: 'hidden'
    }}>
      {/* Title Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Flame size={isFullscreen ? 18 : 15} color={isOffline || isSpare ? '#64748B' : 'var(--color-warning)'} />
          <span style={{
            fontSize: isFullscreen ? '1.05rem' : '0.92rem',
            fontWeight: 800,
            color: isOffline ? '#64748B' : (isSpare ? '#94A3B8' : '#FBBF24'),
            letterSpacing: '0.04em',
            textTransform: 'uppercase'
          }}>
            {title}
          </span>
        </div>
        <span className={`badge ${statusClass}`} style={{ fontSize: '0.68rem', padding: '2px 7px' }}>
          {statusText}
        </span>
      </div>

      {/* Numerical Value Box */}
      <div style={{
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'center',
        gap: '6px',
        padding: isFullscreen ? '8px 10px' : '6px 8px',
        background: 'rgba(7, 13, 24, 0.85)',
        borderRadius: '8px',
        marginBottom: '6px',
        border: `1.5px solid ${fillColor}`
      }}>
        <span className="mono-val" style={{
          fontSize: isFullscreen ? 'clamp(2.0rem, 2.6vw, 3.2rem)' : '2.0rem',
          fontWeight: 900,
          color: fillColor,
          lineHeight: 1,
          textShadow: (!isSpare && !isOffline) ? `0 0 16px ${glowColor}` : 'none'
        }}>
          {isOffline || value === null || value === undefined ? '---' : value.toFixed(0)}
        </span>
        <span style={{ fontSize: isFullscreen ? '1.1rem' : '0.95rem', color: fillColor, fontWeight: 800 }}>% LEL</span>
      </div>

      {/* Progress Scale Bar */}
      <div style={{ marginBottom: '6px' }}>
        <div className="scale-bar-track" style={{ height: '8px', borderRadius: '4px', background: '#050B14' }}>
          <div className="scale-bar-fill" style={{
            width: `${fillPct}%`,
            backgroundColor: fillColor,
            boxShadow: (!isOffline && !isSpare) ? `0 0 8px ${glowColor}` : 'none',
            borderRadius: '4px'
          }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '2px', fontWeight: 600 }}>
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>

      {/* Bottom Status Pill */}
      <div style={{ textAlign: 'center', width: '100%' }}>
        <span className={`badge ${statusClass}`} style={{
          width: '100%',
          justifyContent: 'center',
          fontSize: '0.8rem',
          padding: '4px 6px',
          fontWeight: 800,
          borderRadius: '5px'
        }}>
          {statusText}
        </span>
      </div>
    </div>
  );
}

export default function TvView({ telemetry, maker, sizer, lel, onOpenSetpoint, isFullscreen: isFsProp, tvSize = '55' }) {
  const [isFullscreen, setIsFullscreen] = useState(isFsProp || false);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());

  const lelData = lel || telemetry?.lel || {
    sensor1: null,
    sensor2: null,
    spare1: null,
    spare2: null,
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setIsFullscreen(isFsProp || !!document.fullscreenElement);
  }, [isFsProp]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().then(() => setIsFullscreen(false));
      }
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: isFullscreen ? '16px' : '20px',
      width: '100%',
      boxSizing: 'border-box',
      padding: isFullscreen ? '0px' : '4px'
    }}>
      
      {/* Floating Exit Fullscreen Control (Only shown in Fullscreen mode) */}
      {isFullscreen && (
        <div style={{
          position: 'fixed',
          top: '16px',
          right: '24px',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          background: 'rgba(7, 13, 24, 0.9)',
          backdropFilter: 'blur(10px)',
          padding: '8px 16px',
          borderRadius: '10px',
          border: '1px solid var(--border-color)',
          boxShadow: '0 4px 20px rgba(0,0,0,0.6)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              backgroundColor: 'var(--color-normal)',
              boxShadow: '0 0 10px var(--color-normal)',
              display: 'inline-block'
            }} />
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-normal)' }}>LIVE TV ({tvSize}")</span>
            <span style={{ color: 'var(--border-color)', margin: '0 4px' }}>|</span>
            <span className="mono-val" style={{ fontSize: '1rem', color: '#FFF', fontWeight: 700 }}>{currentTime}</span>
          </div>

          <button
            onClick={toggleFullscreen}
            className="btn-scada btn-cyan"
            style={{
              padding: '6px 14px',
              fontSize: '0.85rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              borderRadius: '6px'
            }}
          >
            <Minimize2 size={16} /> Exit Fullscreen
          </button>
        </div>
      )}

      {/* TV View Header Banner - ONLY shown when NOT in Fullscreen */}
      {!isFullscreen && (
        <div className="scada-card" style={{
          display: 'flex',
          justify: 'space-between',
          alignItems: 'center',
          padding: '16px 24px',
          background: 'linear-gradient(90deg, rgba(13,22,39,0.98) 0%, rgba(30,52,86,0.6) 50%, rgba(13,22,39,0.98) 100%)',
          borderLeft: '6px solid var(--color-cyan)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{
              background: 'rgba(0, 242, 254, 0.15)',
              padding: '10px',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justify: 'center',
              border: '1px solid rgba(0, 242, 254, 0.3)'
            }}>
              <Tv size={28} color="var(--color-cyan)" />
            </div>
            <div>
              <h1 style={{
                fontSize: '1.5rem',
                fontWeight: 800,
                color: '#FFF',
                letterSpacing: '0.05em',
                margin: 0,
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
              }}>
                INDUSTRIAL TV TEMPERATURE MONITOR ({tvSize}" PROFILE)
              </h1>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
                Enlarged Process & Setpoint Telemetry for Long-Distance Visual Monitoring
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            {/* Live indicator & Clock */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#070D18', padding: '8px 16px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <span style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                backgroundColor: 'var(--color-normal)',
                boxShadow: '0 0 10px var(--color-normal)',
                display: 'inline-block'
              }} />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-normal)' }}>LIVE</span>
              <span style={{ color: 'var(--border-color)', margin: '0 4px' }}>|</span>
              <span className="mono-val" style={{ fontSize: '1.1rem', color: '#FFF', fontWeight: 700 }}>{currentTime}</span>
            </div>

            {/* Fullscreen Button */}
            <button
              onClick={toggleFullscreen}
              className="btn-scada btn-cyan"
              style={{
                padding: '10px 18px',
                fontSize: '0.9rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                borderRadius: '8px'
              }}
            >
              <Maximize2 size={18} /> TV Fullscreen
            </button>
          </div>
        </div>
      )}

      {/* MAKER UNIT SECTION */}
      <div className="scada-card" style={{ padding: isFullscreen ? '20px' : '18px', borderLeft: '6px solid #2563EB' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justify: 'space-between',
          marginBottom: '14px',
          borderBottom: '1px solid rgba(30, 52, 86, 0.6)',
          paddingBottom: '8px'
        }}>
          <h2 style={{
            fontSize: isFullscreen ? '1.3rem' : '1.15rem',
            fontWeight: 800,
            color: '#60A5FA',
            letterSpacing: '0.08em',
            margin: 0
          }}>
            MAKER UNIT THERMAL ZONES
          </h2>
          <span style={{
            background: 'rgba(37, 99, 235, 0.2)',
            color: '#60A5FA',
            padding: '3px 10px',
            borderRadius: '12px',
            fontSize: '0.8rem',
            fontWeight: 700,
            border: '1px solid rgba(37, 99, 235, 0.4)'
          }}>
            3 ZONES ACTIVE
          </span>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: isFullscreen ? '18px' : '14px'
        }}>
          <TvZoneCard title="Zone - 1" sp={maker?.zone1?.sp} pv={maker?.zone1?.pv} unitKey="maker" zoneIndex={0} onOpenSetpoint={onOpenSetpoint} isFullscreen={isFullscreen} tvSize={tvSize} isConnected={telemetry?.connected} />
          <TvZoneCard title="Zone - 2" sp={maker?.zone2?.sp} pv={maker?.zone2?.pv} unitKey="maker" zoneIndex={1} onOpenSetpoint={onOpenSetpoint} isFullscreen={isFullscreen} tvSize={tvSize} isConnected={telemetry?.connected} />
          <TvZoneCard title="Zone - 3" sp={maker?.zone3?.sp} pv={maker?.zone3?.pv} unitKey="maker" zoneIndex={2} onOpenSetpoint={onOpenSetpoint} isFullscreen={isFullscreen} tvSize={tvSize} isConnected={telemetry?.connected} />
        </div>
      </div>

      {/* SIZER UNIT SECTION */}
      <div className="scada-card" style={{ padding: isFullscreen ? '20px' : '18px', borderLeft: '6px solid #0D9488' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justify: 'space-between',
          marginBottom: '14px',
          borderBottom: '1px solid rgba(30, 52, 86, 0.6)',
          paddingBottom: '8px'
        }}>
          <h2 style={{
            fontSize: isFullscreen ? '1.3rem' : '1.15rem',
            fontWeight: 800,
            color: '#2DD4BF',
            letterSpacing: '0.08em',
            margin: 0
          }}>
            SIZER UNIT THERMAL ZONES
          </h2>
          <span style={{
            background: 'rgba(13, 148, 136, 0.2)',
            color: '#2DD4BF',
            padding: '3px 10px',
            borderRadius: '12px',
            fontSize: '0.8rem',
            fontWeight: 700,
            border: '1px solid rgba(13, 148, 136, 0.4)'
          }}>
            4 ZONES ACTIVE
          </span>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: isFullscreen ? '18px' : '14px'
        }}>
          <TvZoneCard title="Zone - 1" sp={sizer?.zone1?.sp} pv={sizer?.zone1?.pv} unitKey="sizer" zoneIndex={0} onOpenSetpoint={onOpenSetpoint} isFullscreen={isFullscreen} tvSize={tvSize} isConnected={telemetry?.connected} />
          <TvZoneCard title="Zone - 2" sp={sizer?.zone2?.sp} pv={sizer?.zone2?.pv} unitKey="sizer" zoneIndex={1} onOpenSetpoint={onOpenSetpoint} isFullscreen={isFullscreen} tvSize={tvSize} isConnected={telemetry?.connected} />
          <TvZoneCard title="Zone - 3" sp={sizer?.zone3?.sp} pv={sizer?.zone3?.pv} unitKey="sizer" zoneIndex={2} onOpenSetpoint={onOpenSetpoint} isFullscreen={isFullscreen} tvSize={tvSize} isConnected={telemetry?.connected} />
          <TvZoneCard title="Zone - 4" sp={sizer?.zone4?.sp} pv={sizer?.zone4?.pv} unitKey="sizer" zoneIndex={3} onOpenSetpoint={onOpenSetpoint} isFullscreen={isFullscreen} tvSize={tvSize} isConnected={telemetry?.connected} />
        </div>
      </div>

      {/* LEL MONITORING & GAS SAFETY SECTION */}
      <div className="scada-card" style={{ padding: isFullscreen ? '20px' : '18px', borderLeft: '6px solid #F59E0B' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '14px',
          borderBottom: '1px solid rgba(245, 158, 11, 0.4)',
          paddingBottom: '8px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Flame size={isFullscreen ? 24 : 20} color="#FBBF24" />
            <h2 style={{
              fontSize: isFullscreen ? '1.3rem' : '1.15rem',
              fontWeight: 800,
              color: '#FBBF24',
              letterSpacing: '0.08em',
              margin: 0
            }}>
              LEL MONITORING & SAFETY (GAS DETECTION)
            </h2>
          </div>
          <span style={{
            background: 'rgba(245, 158, 11, 0.2)',
            color: '#FBBF24',
            padding: '3px 10px',
            borderRadius: '12px',
            fontSize: '0.8rem',
            fontWeight: 700,
            border: '1px solid rgba(245, 158, 11, 0.4)'
          }}>
            4 SENSORS ACTIVE
          </span>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: isFullscreen ? '18px' : '14px'
        }}>
          <TvLelCard title="LEL Sensor - 1" value={lelData.sensor1} isFullscreen={isFullscreen} tvSize={tvSize} isConnected={telemetry?.connected} />
          <TvLelCard title="LEL Sensor - 2" value={lelData.sensor2} isFullscreen={isFullscreen} tvSize={tvSize} isConnected={telemetry?.connected} />
          <TvLelCard title="Spare - 1" value={lelData.spare1} isSpare={true} isFullscreen={isFullscreen} tvSize={tvSize} isConnected={telemetry?.connected} />
          <TvLelCard title="Spare - 2" value={lelData.spare2} isSpare={true} isFullscreen={isFullscreen} tvSize={tvSize} isConnected={telemetry?.connected} />
        </div>
      </div>

    </div>
  );
}
