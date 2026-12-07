import sqlite3
import json
from pathlib import Path
from datetime import datetime

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "scada_logs.db"

def get_connection():
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    return con

def init_database():
    with get_connection() as con:
        # Telemetry logs table
        con.execute("""
            CREATE TABLE IF NOT EXISTS telemetry_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                maker_sp1 REAL NOT NULL,
                maker_pv1 REAL NOT NULL,
                maker_sp2 REAL NOT NULL,
                maker_pv2 REAL NOT NULL,
                maker_sp3 REAL NOT NULL,
                maker_pv3 REAL NOT NULL,
                sizer_sp1 REAL NOT NULL,
                sizer_pv1 REAL NOT NULL,
                sizer_sp2 REAL NOT NULL,
                sizer_pv2 REAL NOT NULL,
                sizer_sp3 REAL NOT NULL,
                sizer_pv3 REAL NOT NULL,
                sizer_sp4 REAL NOT NULL,
                sizer_pv4 REAL NOT NULL,
                lel_sensor1 REAL NOT NULL,
                lel_sensor2 REAL NOT NULL,
                line_speed REAL NOT NULL DEFAULT 25.0,
                ambient_temp REAL NOT NULL DEFAULT 32.0,
                status_summary TEXT NOT NULL DEFAULT 'NORMAL'
            )
        """)
        
        # Alarms table
        con.execute("""
            CREATE TABLE IF NOT EXISTS alarms (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                tag TEXT NOT NULL,
                severity TEXT NOT NULL, -- CRITICAL, WARNING, INFO
                message TEXT NOT NULL,
                value REAL,
                acknowledged INTEGER NOT NULL DEFAULT 0,
                ack_timestamp TEXT
            )
        """)

        # Setpoints audit table
        con.execute("""
            CREATE TABLE IF NOT EXISTS setpoint_audit (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                target_unit TEXT NOT NULL, -- maker_1, sizer_2, etc.
                old_value REAL,
                new_value REAL NOT NULL,
                operator TEXT DEFAULT 'SYSTEM'
            )
        """)
        con.commit()

def save_telemetry(data: dict):
    maker = data.get("maker", {})
    sizer = data.get("sizer", {})
    lel = data.get("lel", {})

    def _val(unit_dict, zone_key, val_key, default=0.0):
        val = unit_dict.get(zone_key, {}).get(val_key)
        return float(val) if val is not None else default

    with get_connection() as con:
        con.execute("""
            INSERT INTO telemetry_logs (
                timestamp,
                maker_sp1, maker_pv1, maker_sp2, maker_pv2, maker_sp3, maker_pv3,
                sizer_sp1, sizer_pv1, sizer_sp2, sizer_pv2, sizer_sp3, sizer_pv3, sizer_sp4, sizer_pv4,
                lel_sensor1, lel_sensor2, line_speed, ambient_temp, status_summary
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data.get("timestamp", datetime.now().astimezone().isoformat()),
            _val(maker, "zone1", "sp"), _val(maker, "zone1", "pv"),
            _val(maker, "zone2", "sp"), _val(maker, "zone2", "pv"),
            _val(maker, "zone3", "sp"), _val(maker, "zone3", "pv"),
            _val(sizer, "zone1", "sp"), _val(sizer, "zone1", "pv"),
            _val(sizer, "zone2", "sp"), _val(sizer, "zone2", "pv"),
            _val(sizer, "zone3", "sp"), _val(sizer, "zone3", "pv"),
            _val(sizer, "zone4", "sp"), _val(sizer, "zone4", "pv"),
            float(lel.get("sensor1", 8.0) or 8.0), float(lel.get("sensor2", 10.0) or 10.0),
            data.get("line_speed", 25.0), data.get("ambient_temp", 32.0),
            data.get("status_summary", "NORMAL")
        ))
        con.commit()

def log_alarm(tag: str, severity: str, message: str, value: float = None):
    with get_connection() as con:
        # Check if identical active (unacknowledged) alarm exists within last 10 seconds to prevent log spam
        existing = con.execute("""
            SELECT id FROM alarms 
            WHERE tag = ? AND message = ? AND acknowledged = 0 
            ORDER BY id DESC LIMIT 1
        """, (tag, message)).fetchone()
        
        if not existing:
            con.execute("""
                INSERT INTO alarms (timestamp, tag, severity, message, value, acknowledged)
                VALUES (?, ?, ?, ?, ?, 0)
            """, (datetime.now().astimezone().isoformat(timespec="seconds"), tag, severity, message, value))
            con.commit()

def acknowledge_alarm(alarm_id: int):
    with get_connection() as con:
        con.execute("""
            UPDATE alarms 
            SET acknowledged = 1, ack_timestamp = ?
            WHERE id = ?
        """, (datetime.now().astimezone().isoformat(timespec="seconds"), alarm_id))
        con.commit()

def get_alarms(limit: int = 50, active_only: bool = False, start_iso: str = None, end_iso: str = None):
    with get_connection() as con:
        conditions = []
        params = []
        if active_only:
            conditions.append("acknowledged = 0")
        if start_iso:
            conditions.append("timestamp >= ?")
            params.append(start_iso)
        if end_iso:
            conditions.append("timestamp <= ?")
            params.append(end_iso)

        where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""
        params.append(limit)
        rows = con.execute(
            f"SELECT * FROM alarms {where_clause} ORDER BY id DESC LIMIT ?",
            tuple(params)
        ).fetchall()
        return [dict(r) for r in rows]

def fetch_telemetry_logs(start_iso: str, end_iso: str, interval_seconds: int = 5):
    with get_connection() as con:
        rows = con.execute("""
            SELECT * FROM telemetry_logs 
            WHERE timestamp >= ? AND timestamp <= ? 
            ORDER BY timestamp ASC
        """, (start_iso, end_iso)).fetchall()
        
        all_logs = [dict(r) for r in rows]
        if not all_logs or interval_seconds <= 5:
            return all_logs

        filtered = []
        last_dt = None

        for log in all_logs:
            try:
                dt = datetime.fromisoformat(log["timestamp"])
                if last_dt is None or (dt - last_dt).total_seconds() >= interval_seconds - 0.5:
                    filtered.append(log)
                    last_dt = dt
            except Exception:
                filtered.append(log)

        return filtered
