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
    with get_connection() as con:
        con.execute("""
            INSERT INTO telemetry_logs (
                timestamp,
                maker_sp1, maker_pv1, maker_sp2, maker_pv2, maker_sp3, maker_pv3,
                sizer_sp1, sizer_pv1, sizer_sp2, sizer_pv2, sizer_sp3, sizer_pv3, sizer_sp4, sizer_pv4,
                lel_sensor1, lel_sensor2, line_speed, ambient_temp, status_summary
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data["timestamp"],
            data["maker"]["zone1"]["sp"], data["maker"]["zone1"]["pv"],
            data["maker"]["zone2"]["sp"], data["maker"]["zone2"]["pv"],
            data["maker"]["zone3"]["sp"], data["maker"]["zone3"]["pv"],
            data["sizer"]["zone1"]["sp"], data["sizer"]["zone1"]["pv"],
            data["sizer"]["zone2"]["sp"], data["sizer"]["zone2"]["pv"],
            data["sizer"]["zone3"]["sp"], data["sizer"]["zone3"]["pv"],
            data["sizer"]["zone4"]["sp"], data["sizer"]["zone4"]["pv"],
            data["lel"]["sensor1"], data["lel"]["sensor2"],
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

def get_alarms(limit: int = 50, active_only: bool = False):
    with get_connection() as con:
        if active_only:
            rows = con.execute("""
                SELECT * FROM alarms WHERE acknowledged = 0 ORDER BY id DESC LIMIT ?
            """, (limit,)).fetchall()
        else:
            rows = con.execute("""
                SELECT * FROM alarms ORDER BY id DESC LIMIT ?
            """, (limit,)).fetchall()
        return [dict(r) for r in rows]

def fetch_telemetry_logs(start_iso: str, end_iso: str):
    with get_connection() as con:
        rows = con.execute("""
            SELECT * FROM telemetry_logs 
            WHERE timestamp >= ? AND timestamp <= ? 
            ORDER BY timestamp ASC
        """, (start_iso, end_iso)).fetchall()
        return [dict(r) for r in rows]
