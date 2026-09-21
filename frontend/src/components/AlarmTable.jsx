import React from 'react';
import { AlertTriangle, CheckCircle, Bell } from 'lucide-react';
import { ackAlarm } from '../services/api';

export default function AlarmTable({ alarms = [], onRefresh }) {
  const handleAck = async (id) => {
    try {
      await ackAlarm(id);
      if (onRefresh) onRefresh();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="scada-card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 className="scada-title">
          <Bell size={16} color="var(--color-alarm)" /> ALARM EVENT LOG & ACKNOWLEDGMENT
        </h3>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          Showing {alarms.length} recent events
        </span>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', textAlign: 'left' }}>
              <th style={{ padding: '10px' }}>ID</th>
              <th style={{ padding: '10px' }}>Timestamp</th>
              <th style={{ padding: '10px' }}>Tag</th>
              <th style={{ padding: '10px' }}>Severity</th>
              <th style={{ padding: '10px' }}>Description</th>
              <th style={{ padding: '10px' }}>Value</th>
              <th style={{ padding: '10px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {alarms.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '20px', textAlign: 'center', color: 'var(--text-dark)' }}>
                  No active or historical alarms logged.
                </td>
              </tr>
            ) : (
              alarms.map((alarm) => {
                const isCrit = alarm.severity === 'CRITICAL';
                const isWarn = alarm.severity === 'WARNING';
                return (
                  <tr key={alarm.id} style={{ borderBottom: '1px solid #16243B', background: alarm.acknowledged ? 'transparent' : isCrit ? 'rgba(255,51,102,0.08)' : 'rgba(255,179,0,0.05)' }}>
                    <td className="mono-val" style={{ padding: '10px', color: 'var(--text-muted)' }}>#{alarm.id}</td>
                    <td style={{ padding: '10px', color: '#FFF' }}>{alarm.timestamp?.replace('T', ' ').substring(0, 19)}</td>
                    <td style={{ padding: '10px', fontWeight: 700, color: 'var(--color-cyan)' }}>{alarm.tag}</td>
                    <td style={{ padding: '10px' }}>
                      <span className={`badge ${isCrit ? 'badge-alarm' : isWarn ? 'badge-warning' : 'badge-normal'}`}>
                        {alarm.severity}
                      </span>
                    </td>
                    <td style={{ padding: '10px', color: '#F1F5F9' }}>{alarm.message}</td>
                    <td className="mono-val" style={{ padding: '10px', color: isCrit ? 'var(--color-alarm)' : 'var(--color-warning)' }}>
                      {alarm.value !== null ? alarm.value : '-'}
                    </td>
                    <td style={{ padding: '10px' }}>
                      {alarm.acknowledged ? (
                        <span style={{ fontSize: '0.75rem', color: 'var(--color-normal)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <CheckCircle size={14} /> ACK
                        </span>
                      ) : (
                        <button className="btn-scada btn-cyan" onClick={() => handleAck(alarm.id)} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>
                          Acknowledge
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
