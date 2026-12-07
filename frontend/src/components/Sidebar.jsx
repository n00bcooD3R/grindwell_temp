import React from 'react';
import { Home, Thermometer, LineChart, Bell, FileSpreadsheet, Settings, Workflow, Tv } from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, activeAlarmCount }) {
  const menuItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'process', label: 'Temperature', icon: Thermometer },
    { id: 'flow', label: 'Process Flow', icon: Workflow },
    { id: 'trends', label: 'Trends', icon: LineChart },
    { id: 'alarms', label: 'Alarms', icon: Bell, badge: activeAlarmCount },
    { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'tv', label: 'Tv', icon: Tv },
  ];

  return (
    <aside className="scada-card" style={{ width: '220px', minWidth: '220px', padding: '16px 10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ padding: '8px 12px', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.1em' }}>
        NAVIGATION
      </div>
      
      {menuItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justify: 'space-between',
              width: '100%',
              padding: '12px 14px',
              borderRadius: '8px',
              border: isActive ? '1px solid var(--color-cyan)' : '1px solid transparent',
              background: isActive ? 'linear-gradient(90deg, rgba(0,242,254,0.15) 0%, rgba(13,22,39,0.5) 100%)' : 'transparent',
              color: isActive ? '#FFF' : 'var(--text-muted)',
              fontWeight: isActive ? 700 : 500,
              fontSize: '0.85rem',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Icon size={18} color={isActive ? 'var(--color-cyan)' : 'var(--text-muted)'} />
              <span>{item.label}</span>
            </div>

            {item.badge > 0 && (
              <span style={{
                background: 'var(--color-alarm)',
                color: '#FFF',
                fontSize: '0.7rem',
                fontWeight: 800,
                padding: '2px 7px',
                borderRadius: '10px',
                boxShadow: '0 0 8px var(--color-alarm-glow)'
              }}>
                {item.badge}
              </span>
            )}
          </button>
        );
      })}

      <div style={{ marginTop: 'auto', padding: '12px', borderTop: '1px solid var(--border-color)', fontSize: '0.7rem', color: 'var(--text-dark)', textAlign: 'center' }}>
        SCADA HMI v2.0.4<br />
        <span style={{ color: 'var(--text-muted)' }}>Siemens S7-1200 / 1500</span>
      </div>
    </aside>
  );
}
