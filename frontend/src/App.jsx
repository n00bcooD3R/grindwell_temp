import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import ZoneCard from './components/ZoneCard';
import LelCard from './components/LelCard';
import ProcessFlow from './components/ProcessFlow';
import TrendChart from './components/TrendChart';
import AlarmTable from './components/AlarmTable';
import SetpointModal from './components/SetpointModal';
import ExportModal from './components/ExportModal';
import SettingsView from './components/SettingsView';
import TvView from './components/TvView';

import { fetchLiveData, connectWebSocket, getAlarms } from './services/api';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('SCADA UI Error caught by boundary:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="scada-card" style={{ padding: '24px', borderLeft: '4px solid var(--color-alarm)', margin: '16px' }}>
          <h3 style={{ color: 'var(--color-alarm)', margin: '0 0 10px 0' }}>Display Error Encountered</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: '0 0 16px 0' }}>
            An unexpected error occurred in this view: <strong style={{ color: '#FFF' }}>{this.state.error?.message || 'Unknown error'}</strong>
          </p>
          <button
            onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload(); }}
            className="btn-scada btn-cyan"
            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
          >
            Reload SCADA Dashboard
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [telemetry, setTelemetry] = useState(null);
  const [history, setHistory] = useState([]);
  const [activeAlarms, setActiveAlarms] = useState([]);
  const [setpointTarget, setSetpointTarget] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tvSize, setTvSize] = useState(() => localStorage.getItem('scada_tv_size') || '55');

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    fetchLiveData().then(data => {
      setTelemetry(data);
      setHistory(prev => [...prev, data].slice(-40));
    }).catch(console.error);

    const socket = connectWebSocket(
      (data) => {
        setTelemetry(data);
        setHistory(prev => [...prev.slice(-40), data]);
        if (data.active_alarms) {
          setActiveAlarms(data.active_alarms);
        }
      },
      (err) => console.error('WS Error:', err)
    );

    return () => socket.close();
  }, []);

  const handleOpenSetpoint = (unitKey, zoneIndex, sp, title) => {
    setSetpointTarget({ unitKey, zoneIndex, sp, title });
  };

  const maker = telemetry?.maker || {
    zone1: { sp: null, pv: null },
    zone2: { sp: null, pv: null },
    zone3: { sp: null, pv: null },
  };

  const sizer = telemetry?.sizer || {
    zone1: { sp: null, pv: null },
    zone2: { sp: null, pv: null },
    zone3: { sp: null, pv: null },
    zone4: { sp: null, pv: null },
  };

  const lel = telemetry?.lel || {
    sensor1: null,
    sensor2: null,
    spare1: null,
    spare2: null,
  };

  const isTvFullscreen = isFullscreen && activeTab === 'tv';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
      
      {/* Top SCADA Header */}
      {!isTvFullscreen && <Header telemetry={telemetry} />}

      {/* Main Body Layout */}
      <div style={{
        display: 'flex',
        flex: 1,
        gap: isTvFullscreen ? '0' : '16px',
        padding: isTvFullscreen ? '12px' : '0 16px 16px 16px',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        
        {/* Left Sidebar */}
        {!isTvFullscreen && <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} activeAlarmCount={activeAlarms.length} />}

        {/* Dynamic Main View */}
        <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <ErrorBoundary>
            {activeTab === 'home' && (
            <>
              {/* TOP & MIDDLE SECTION: Grid of 12 columns */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
                gap: '12px',
                width: '100%'
              }}>
                
                {/* LEFT 9 COLUMNS CONTAINER: MAKER, SIZER & TREND CHART */}
                <div style={{ gridColumn: 'span 9', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  
                  {/* MAKER (4 cols) & SIZER (5 cols) ROW */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(9, minmax(0, 1fr))', gap: '12px', width: '100%' }}>
                    
                    {/* MAKER BLOCK (Spans 4 cols) */}
                    <div className="scada-card" style={{ gridColumn: 'span 4', borderLeft: '4px solid #2563EB', padding: '12px' }}>
                      <div className="scada-title" style={{ color: '#60A5FA', marginBottom: '10px' }}>MAKER TEMPERATURE</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
                        <ZoneCard title="Zone - 1" sp={maker.zone1?.sp} pv={maker.zone1?.pv} unitKey="maker" zoneIndex={0} onOpenSetpoint={handleOpenSetpoint} isConnected={telemetry?.connected} />
                        <ZoneCard title="Zone - 2" sp={maker.zone2?.sp} pv={maker.zone2?.pv} unitKey="maker" zoneIndex={1} onOpenSetpoint={handleOpenSetpoint} isConnected={telemetry?.connected} />
                        <ZoneCard title="Zone - 3" sp={maker.zone3?.sp} pv={maker.zone3?.pv} unitKey="maker" zoneIndex={2} onOpenSetpoint={handleOpenSetpoint} isConnected={telemetry?.connected} />
                      </div>
                    </div>

                    {/* SIZER BLOCK (Spans 5 cols) */}
                    <div className="scada-card" style={{ gridColumn: 'span 5', borderLeft: '4px solid #0D9488', padding: '12px' }}>
                      <div className="scada-title" style={{ color: '#2DD4BF', marginBottom: '10px' }}>SIZER TEMPERATURE</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px' }}>
                        <ZoneCard title="Zone - 1" sp={sizer.zone1?.sp} pv={sizer.zone1?.pv} unitKey="sizer" zoneIndex={0} onOpenSetpoint={handleOpenSetpoint} isConnected={telemetry?.connected} />
                        <ZoneCard title="Zone - 2" sp={sizer.zone2?.sp} pv={sizer.zone2?.pv} unitKey="sizer" zoneIndex={1} onOpenSetpoint={handleOpenSetpoint} isConnected={telemetry?.connected} />
                        <ZoneCard title="Zone - 3" sp={sizer.zone3?.sp} pv={sizer.zone3?.pv} unitKey="sizer" zoneIndex={2} onOpenSetpoint={handleOpenSetpoint} isConnected={telemetry?.connected} />
                        <ZoneCard title="Zone - 4" sp={sizer.zone4?.sp} pv={sizer.zone4?.pv} unitKey="sizer" zoneIndex={3} onOpenSetpoint={handleOpenSetpoint} isConnected={telemetry?.connected} />
                      </div>
                    </div>

                  </div>

                  {/* TREND CHART - 9 Columns Wide (Ends EXACTLY at Sizer right border!) */}
                  <TrendChart history={history} />

                </div>

                {/* RIGHT 3 COLUMNS CONTAINER: EXTENDED LEL MONITORING */}
                <div className="scada-card" style={{
                  gridColumn: 'span 3',
                  borderLeft: '4px solid #F59E0B',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  justify: 'space-between'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <div className="scada-title" style={{ color: '#FBBF24' }}>LEL MONITORING</div>
                    <span style={{
                      background: 'rgba(245, 158, 11, 0.2)',
                      color: '#FBBF24',
                      padding: '2px 8px',
                      borderRadius: '10px',
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      border: '1px solid rgba(245, 158, 11, 0.4)'
                    }}>
                      4 SENSORS
                    </span>
                  </div>

                  {/* 4 Cards Grid inside LEL Block */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: '10px',
                    flex: 1
                  }}>
                    <LelCard title="LEL Sensor - 1" value={lel.sensor1} isConnected={telemetry?.connected} />
                    <LelCard title="LEL Sensor - 2" value={lel.sensor2} isConnected={telemetry?.connected} />
                    <LelCard title="Spare - 1" value={lel.spare1} isSpare={true} isConnected={telemetry?.connected} />
                    <LelCard title="Spare - 2" value={lel.spare2} isSpare={true} isConnected={telemetry?.connected} />
                  </div>
                </div>

              </div>

              {/* BOTTOM SECTION: Synoptic Flow Diagram & Active Alarms */}
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }}>
                <ProcessFlow maker={maker} sizer={sizer} />
                <AlarmTable alarms={activeAlarms} />
              </div>
            </>
          )}

          {activeTab === 'process' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="scada-card">
                <h2 className="scada-title" style={{ marginBottom: '16px' }}>MAKER UNIT THERMAL ZONES</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '12px' }}>
                  <ZoneCard title="Zone - 1" sp={maker.zone1?.sp} pv={maker.zone1?.pv} unitKey="maker" zoneIndex={0} onOpenSetpoint={handleOpenSetpoint} isConnected={telemetry?.connected} />
                  <ZoneCard title="Zone - 2" sp={maker.zone2?.sp} pv={maker.zone2?.pv} unitKey="maker" zoneIndex={1} onOpenSetpoint={handleOpenSetpoint} isConnected={telemetry?.connected} />
                  <ZoneCard title="Zone - 3" sp={maker.zone3?.sp} pv={maker.zone3?.pv} unitKey="maker" zoneIndex={2} onOpenSetpoint={handleOpenSetpoint} isConnected={telemetry?.connected} />
                </div>
              </div>
              <div className="scada-card">
                <h2 className="scada-title" style={{ marginBottom: '16px' }}>SIZER UNIT THERMAL ZONES</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '12px' }}>
                  <ZoneCard title="Zone - 1" sp={sizer.zone1?.sp} pv={sizer.zone1?.pv} unitKey="sizer" zoneIndex={0} onOpenSetpoint={handleOpenSetpoint} isConnected={telemetry?.connected} />
                  <ZoneCard title="Zone - 2" sp={sizer.zone2?.sp} pv={sizer.zone2?.pv} unitKey="sizer" zoneIndex={1} onOpenSetpoint={handleOpenSetpoint} isConnected={telemetry?.connected} />
                  <ZoneCard title="Zone - 3" sp={sizer.zone3?.sp} pv={sizer.zone3?.pv} unitKey="sizer" zoneIndex={2} onOpenSetpoint={handleOpenSetpoint} isConnected={telemetry?.connected} />
                  <ZoneCard title="Zone - 4" sp={sizer.zone4?.sp} pv={sizer.zone4?.pv} unitKey="sizer" zoneIndex={3} onOpenSetpoint={handleOpenSetpoint} isConnected={telemetry?.connected} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'flow' && <ProcessFlow maker={maker} sizer={sizer} />}
          {activeTab === 'trends' && <TrendChart history={history} />}
          {activeTab === 'alarms' && <AlarmTable alarms={activeAlarms} />}
          {activeTab === 'reports' && <ExportModal />}
          {activeTab === 'settings' && <SettingsView telemetry={telemetry} tvSize={tvSize} setTvSize={setTvSize} />}
          {activeTab === 'tv' && (
            <TvView
              telemetry={telemetry}
              maker={maker}
              sizer={sizer}
              lel={lel}
              onOpenSetpoint={handleOpenSetpoint}
              isFullscreen={isTvFullscreen}
              tvSize={tvSize}
            />
          )}
          </ErrorBoundary>
        </main>
      </div>

      {/* Setpoint Modal */}
      <SetpointModal
        isOpen={!!setpointTarget}
        onClose={() => setSetpointTarget(null)}
        target={setpointTarget}
      />

    </div>
  );
}
