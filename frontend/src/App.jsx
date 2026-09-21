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

import { fetchLiveData, connectWebSocket, getAlarms } from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [telemetry, setTelemetry] = useState(null);
  const [history, setHistory] = useState([]);
  const [activeAlarms, setActiveAlarms] = useState([]);
  const [setpointTarget, setSetpointTarget] = useState(null);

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
    zone1: { sp: 130, pv: 125 },
    zone2: { sp: 130, pv: 125 },
    zone3: { sp: 130, pv: 125 },
  };

  const sizer = telemetry?.sizer || {
    zone1: { sp: 130, pv: 125 },
    zone2: { sp: 130, pv: 125 },
    zone3: { sp: 130, pv: 125 },
    zone4: { sp: 130, pv: 125 },
  };

  const lel = telemetry?.lel || {
    sensor1: 8,
    sensor2: 10,
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
      
      {/* Top SCADA Header */}
      <Header telemetry={telemetry} />

      {/* Main Body Layout */}
      <div style={{ display: 'flex', flex: 1, gap: '16px', padding: '0 16px 16px 16px', width: '100%', boxSizing: 'border-box' }}>
        
        {/* Left Sidebar */}
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} activeAlarmCount={activeAlarms.length} />

        {/* Dynamic Main View */}
        <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {activeTab === 'home' && (
            <>
              {/* TOP SECTION: Grid of 12 columns (Maker: 4, Sizer: 5, LEL: 3) */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
                gap: '12px',
                width: '100%'
              }}>
                
                {/* MAKER BLOCK (Spans 4 cols) */}
                <div className="scada-card" style={{ gridColumn: 'span 4', borderLeft: '4px solid #2563EB', padding: '12px' }}>
                  <div className="scada-title" style={{ color: '#60A5FA', marginBottom: '10px' }}>MAKER TEMPERATURE</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
                    <ZoneCard title="Zone - 1" sp={maker.zone1.sp} pv={maker.zone1.pv} unitKey="maker" zoneIndex={0} onOpenSetpoint={handleOpenSetpoint} />
                    <ZoneCard title="Zone - 2" sp={maker.zone2.sp} pv={maker.zone2.pv} unitKey="maker" zoneIndex={1} onOpenSetpoint={handleOpenSetpoint} />
                    <ZoneCard title="Zone - 3" sp={maker.zone3.sp} pv={maker.zone3.pv} unitKey="maker" zoneIndex={2} onOpenSetpoint={handleOpenSetpoint} />
                  </div>
                </div>

                {/* SIZER BLOCK (Spans 5 cols) */}
                <div className="scada-card" style={{ gridColumn: 'span 5', borderLeft: '4px solid #0D9488', padding: '12px' }}>
                  <div className="scada-title" style={{ color: '#2DD4BF', marginBottom: '10px' }}>SIZER TEMPERATURE</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px' }}>
                    <ZoneCard title="Zone - 1" sp={sizer.zone1.sp} pv={sizer.zone1.pv} unitKey="sizer" zoneIndex={0} onOpenSetpoint={handleOpenSetpoint} />
                    <ZoneCard title="Zone - 2" sp={sizer.zone2.sp} pv={sizer.zone2.pv} unitKey="sizer" zoneIndex={1} onOpenSetpoint={handleOpenSetpoint} />
                    <ZoneCard title="Zone - 3" sp={sizer.zone3.sp} pv={sizer.zone3.pv} unitKey="sizer" zoneIndex={2} onOpenSetpoint={handleOpenSetpoint} />
                    <ZoneCard title="Zone - 4" sp={sizer.zone4.sp} pv={sizer.zone4.pv} unitKey="sizer" zoneIndex={3} onOpenSetpoint={handleOpenSetpoint} />
                  </div>
                </div>

                {/* LEL MONITORING BLOCK (Spans 3 cols) */}
                <div className="scada-card" style={{ gridColumn: 'span 3', borderLeft: '4px solid #F59E0B', padding: '12px' }}>
                  <div className="scada-title" style={{ color: '#FBBF24', marginBottom: '10px' }}>LEL MONITORING</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px' }}>
                    <LelCard title="LEL Sensor - 1" value={lel.sensor1} />
                    <LelCard title="LEL Sensor - 2" value={lel.sensor2} />
                  </div>
                </div>

              </div>

              {/* MIDDLE SECTION: Live Real-time Trend Charts */}
              <TrendChart history={history} />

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
                  <ZoneCard title="Zone - 1" sp={maker.zone1.sp} pv={maker.zone1.pv} unitKey="maker" zoneIndex={0} onOpenSetpoint={handleOpenSetpoint} />
                  <ZoneCard title="Zone - 2" sp={maker.zone2.sp} pv={maker.zone2.pv} unitKey="maker" zoneIndex={1} onOpenSetpoint={handleOpenSetpoint} />
                  <ZoneCard title="Zone - 3" sp={maker.zone3.sp} pv={maker.zone3.pv} unitKey="maker" zoneIndex={2} onOpenSetpoint={handleOpenSetpoint} />
                </div>
              </div>
              <div className="scada-card">
                <h2 className="scada-title" style={{ marginBottom: '16px' }}>SIZER UNIT THERMAL ZONES</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '12px' }}>
                  <ZoneCard title="Zone - 1" sp={sizer.zone1.sp} pv={sizer.zone1.pv} unitKey="sizer" zoneIndex={0} onOpenSetpoint={handleOpenSetpoint} />
                  <ZoneCard title="Zone - 2" sp={sizer.zone2.sp} pv={sizer.zone2.pv} unitKey="sizer" zoneIndex={1} onOpenSetpoint={handleOpenSetpoint} />
                  <ZoneCard title="Zone - 3" sp={sizer.zone3.sp} pv={sizer.zone3.pv} unitKey="sizer" zoneIndex={2} onOpenSetpoint={handleOpenSetpoint} />
                  <ZoneCard title="Zone - 4" sp={sizer.zone4.sp} pv={sizer.zone4.pv} unitKey="sizer" zoneIndex={3} onOpenSetpoint={handleOpenSetpoint} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'flow' && <ProcessFlow maker={maker} sizer={sizer} />}
          {activeTab === 'trends' && <TrendChart history={history} />}
          {activeTab === 'alarms' && <AlarmTable alarms={activeAlarms} />}
          {activeTab === 'reports' && <ExportModal />}
          {activeTab === 'settings' && <SettingsView telemetry={telemetry} />}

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
