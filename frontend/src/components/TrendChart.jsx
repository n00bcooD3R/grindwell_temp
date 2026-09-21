import React, { useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine } from 'recharts';

export default function TrendChart({ history, title = "TEMPERATURE TREND ANALYSIS", spReference = 130 }) {
  const [selectedLines, setSelectedLines] = useState({
    maker_pv1: true,
    maker_pv2: true,
    maker_pv3: true,
    sizer_pv1: true,
    sizer_pv2: true,
    sizer_pv3: true,
    sizer_pv4: true,
  });

  const toggleLine = (key) => {
    setSelectedLines(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const chartData = history.map(item => ({
    time: item.timestamp ? item.timestamp.split('T')[1]?.substring(0, 8) || item.timestamp : '',
    Maker_Z1: item.maker_pv1 ?? item.maker?.zone1?.pv,
    Maker_Z2: item.maker_pv2 ?? item.maker?.zone2?.pv,
    Maker_Z3: item.maker_pv3 ?? item.maker?.zone3?.pv,
    Sizer_Z1: item.sizer_pv1 ?? item.sizer?.zone1?.pv,
    Sizer_Z2: item.sizer_pv2 ?? item.sizer?.zone2?.pv,
    Sizer_Z3: item.sizer_pv3 ?? item.sizer?.zone3?.pv,
    Sizer_Z4: item.sizer_pv4 ?? item.sizer?.zone4?.pv,
  }));

  return (
    <div className="scada-card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
        <h3 className="scada-title">{title}</h3>
        
        {/* Line filter toggles */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { key: 'maker_pv1', label: 'M-Z1', color: '#EF4444' },
            { key: 'maker_pv2', label: 'M-Z2', color: '#3B82F6' },
            { key: 'maker_pv3', label: 'M-Z3', color: '#10B981' },
            { key: 'sizer_pv1', label: 'S-Z1', color: '#F59E0B' },
            { key: 'sizer_pv2', label: 'S-Z2', color: '#8B5CF6' },
            { key: 'sizer_pv3', label: 'S-Z3', color: '#EC4899' },
            { key: 'sizer_pv4', label: 'S-Z4', color: '#06B6D4' },
          ].map(btn => (
            <button
              key={btn.key}
              onClick={() => toggleLine(btn.key)}
              style={{
                background: selectedLines[btn.key] ? btn.color : '#091322',
                color: '#FFF',
                border: `1px solid ${btn.color}`,
                borderRadius: '4px',
                padding: '3px 8px',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                opacity: selectedLines[btn.key] ? 1 : 0.4
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ width: '100%', height: '320px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
            <XAxis dataKey="time" stroke="#64748B" tick={{ fontSize: 11 }} />
            <YAxis domain={[80, 180]} stroke="#64748B" tick={{ fontSize: 11 }} unit="°C" />
            <Tooltip
              contentStyle={{ background: '#0F172A', borderColor: '#334155', borderRadius: '8px', color: '#F8FAFC' }}
              itemStyle={{ fontSize: 12 }}
            />
            <Legend wrapperStyle={{ paddingTop: 10 }} />
            
            {/* Target SP Line */}
            <ReferenceLine y={spReference} stroke="#FFB300" strokeDasharray="5 5" label={{ value: `SP: ${spReference}°C`, fill: '#FFB300', fontSize: 12, position: 'right' }} />

            {selectedLines.maker_pv1 && <Line type="monotone" dataKey="Maker_Z1" stroke="#EF4444" dot={false} strokeWidth={2} isAnimationActive={false} />}
            {selectedLines.maker_pv2 && <Line type="monotone" dataKey="Maker_Z2" stroke="#3B82F6" dot={false} strokeWidth={2} isAnimationActive={false} />}
            {selectedLines.maker_pv3 && <Line type="monotone" dataKey="Maker_Z3" stroke="#10B981" dot={false} strokeWidth={2} isAnimationActive={false} />}
            {selectedLines.sizer_pv1 && <Line type="monotone" dataKey="Sizer_Z1" stroke="#F59E0B" dot={false} strokeWidth={2} isAnimationActive={false} />}
            {selectedLines.sizer_pv2 && <Line type="monotone" dataKey="Sizer_Z2" stroke="#8B5CF6" dot={false} strokeWidth={2} isAnimationActive={false} />}
            {selectedLines.sizer_pv3 && <Line type="monotone" dataKey="Sizer_Z3" stroke="#EC4899" dot={false} strokeWidth={2} isAnimationActive={false} />}
            {selectedLines.sizer_pv4 && <Line type="monotone" dataKey="Sizer_Z4" stroke="#06B6D4" dot={false} strokeWidth={2} isAnimationActive={false} />}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
