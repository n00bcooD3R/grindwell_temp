const BASE_URL = 'http://localhost:8000/api';
const WS_URL = 'ws://localhost:8000/api/ws';

export async function fetchLiveData() {
  const res = await fetch(`${BASE_URL}/live`);
  if (!res.ok) throw new Error('Failed to fetch live data');
  return res.json();
}

export async function setSetpoint(unit, zone_index, value) {
  const res = await fetch(`${BASE_URL}/setpoint`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ unit, zone_index: Number(zone_index), value: Number(value) })
  });
  if (!res.ok) throw new Error('Failed to set setpoint');
  return res.json();
}

export async function triggerTestAlarm(alarm_type) {
  const res = await fetch(`${BASE_URL}/test-alarm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ alarm_type })
  });
  return res.json();
}

export async function getAlarms(limit = 50, active_only = false) {
  const res = await fetch(`${BASE_URL}/alarms?limit=${limit}&active_only=${active_only}`);
  return res.json();
}

export async function ackAlarm(alarm_id) {
  const res = await fetch(`${BASE_URL}/alarms/ack`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ alarm_id })
  });
  return res.json();
}

export async function fetchLogs(start, end) {
  let url = `${BASE_URL}/logs`;
  if (start && end) url += `?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
  const res = await fetch(url);
  return res.json();
}

export async function updateConfig(use_simulation, plc_ip) {
  const res = await fetch(`${BASE_URL}/config`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ use_simulation, plc_ip })
  });
  return res.json();
}

export function connectWebSocket(onData, onError) {
  let socket = new WebSocket(WS_URL);

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onData(data);
    } catch (e) {
      console.error('WS Parse Error:', e);
    }
  };

  socket.onerror = (err) => {
    if (onError) onError(err);
  };

  socket.onclose = () => {
    // Auto reconnect after 2s
    setTimeout(() => {
      connectWebSocket(onData, onError);
    }, 2000);
  };

  return socket;
}
