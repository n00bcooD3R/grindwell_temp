import asyncio
import json
import logging
from contextlib import asynccontextmanager
from datetime import datetime, timedelta
from pathlib import Path
from typing import List, Optional

from fastapi import FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from database import init_database, save_telemetry, get_alarms, acknowledge_alarm, fetch_telemetry_logs
from plc_engine import PLCEngine
from simulator import log_alarm
from exporter import generate_excel_report
from updater import check_for_updates, apply_updates
from mailer import (
    get_mail_config,
    get_public_mail_config,
    update_mail_config,
    send_daily_report,
    send_test_email,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("scada_backend")

# Initialize PLC Engine with user configuration (Defaults: SP=VW200, Z1=VW100, Z2=VW110, Z3=VW115, Z4=VW120)
plc = PLCEngine(
    ip="192.168.1.10",
    rack=0,
    slot=1,
    db_number=1,
    sp_offset=200,
    z1_offset=100,
    z2_offset=110,
    z3_offset=115,
    z4_offset=120
)

# WebSocket Connection Manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        dead_sockets = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                dead_sockets.append(connection)
        for s in dead_sockets:
            self.disconnect(s)

manager = ConnectionManager()

latest_state = {}
last_db_save_time = 0.0

async def telemetry_loop():
    global latest_state, last_db_save_time
    while True:
        try:
            # Read telemetry from PLC Engine or Simulator
            state = await asyncio.to_thread(plc.read_telemetry)
            state["use_simulation"] = plc.use_simulation
            
            # Add latest unacknowledged alarms list
            state["active_alarms"] = await asyncio.to_thread(get_alarms, limit=10, active_only=True)
            
            latest_state = state
            
            # Save to Database asynchronously every 5 seconds
            now_time = asyncio.get_event_loop().time()
            if now_time - last_db_save_time >= 5.0:
                await asyncio.to_thread(save_telemetry, state)
                last_db_save_time = now_time
            
            # Broadcast to active WebSockets (1-second update cycle)
            await manager.broadcast(state)

        except Exception as e:
            logger.error(f"Error in telemetry loop: {e}")

        await asyncio.sleep(1.0)  # 1-second update cycle for smooth live HMI response

async def daily_mail_scheduler_loop():
    last_failed_attempt = 0.0
    while True:
        try:
            cfg = await asyncio.to_thread(get_mail_config)
            if cfg.get("enabled"):
                now = datetime.now().astimezone()
                prev_day_str = (now.date() - timedelta(days=1)).isoformat()
                send_time = str(cfg.get("send_time") or "08:00")
                try:
                    hour_str, min_str = send_time.split(":", 1)
                    target_minutes = int(hour_str) * 60 + int(min_str)
                except Exception:
                    target_minutes = 8 * 60

                current_minutes = now.hour * 60 + now.minute
                already_sent = cfg.get("last_auto_sent_for_date") == prev_day_str
                now_mono = asyncio.get_event_loop().time()

                if not already_sent and current_minutes >= target_minutes:
                    if now_mono - last_failed_attempt >= 600.0:
                        try:
                            await asyncio.to_thread(send_daily_report, prev_day_str, None, True)
                            last_failed_attempt = 0.0
                        except Exception as mail_err:
                            logger.error(f"Auto daily report send failed: {mail_err}")
                            last_failed_attempt = now_mono
        except Exception as e:
            logger.error(f"Error in daily mail scheduler loop: {e}")

        await asyncio.sleep(30.0)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_database()
    logger.info("Database initialized.")
    task = asyncio.create_task(telemetry_loop())
    mail_task = asyncio.create_task(daily_mail_scheduler_loop())
    yield
    task.cancel()
    mail_task.cancel()
    for t in (task, mail_task):
        try:
            await t
        except asyncio.CancelledError:
            pass

app = FastAPI(
    title="Industrial SCADA Web PLC Gateway",
    version="2.1.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

FRONTEND_DIST_DIR = Path(__file__).resolve().parent.parent / "frontend" / "dist"

# --- REST Endpoints ---

@app.get("/api/status")
def get_status():
    return {
        "title": "Industrial SCADA Web PLC System",
        "status": "ONLINE",
        "mode": latest_state.get("mode", "UNKNOWN"),
        "endpoints": {
            "live": "/api/live",
            "ws": "/api/ws",
            "setpoint": "/api/setpoint",
            "logs": "/api/logs",
            "alarms": "/api/alarms",
            "export": "/api/export.xlsx",
            "config": "/api/config",
            "mail_config": "/api/mail/config",
            "mail_send_report": "/api/mail/send-report",
            "mail_test": "/api/mail/test",
            "admin_login": "/api/admin/login",
            "admin_test": "/api/admin/test-script"
        }
    }

@app.get("/")
def get_root():
    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.is_file():
        return FileResponse(index_file)
    return get_status()

@app.get("/api/live")
def get_live_data():
    if not latest_state:
        return plc.read_telemetry()
    return latest_state

class SetpointPayload(BaseModel):
    unit: str = Field(..., description="'maker' or 'sizer'")
    zone_index: int = Field(..., ge=0, le=3)
    value: float = Field(..., ge=0.0, le=250.0)

@app.post("/api/setpoint")
def update_setpoint(payload: SetpointPayload):
    try:
        plc.write_setpoint(payload.unit, payload.zone_index, payload.value)
        return {
            "success": True,
            "message": f"Setpoint for {payload.unit.upper()} Zone {payload.zone_index + 1} set to {payload.value}°C",
            "unit": payload.unit,
            "zone_index": payload.zone_index,
            "value": payload.value
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

@app.get("/api/logs")
def query_logs(
    start: Optional[str] = Query(None),
    end: Optional[str] = Query(None),
    interval: Optional[int] = Query(5, ge=5, le=7200)
):
    now = datetime.now().astimezone()
    if not start:
        start_dt = now.replace(hour=0, minute=0, second=0)
        start_iso = start_dt.isoformat()
    else:
        start_iso = start
    
    if not end:
        end_iso = now.isoformat()
    else:
        end_iso = end

    logs = fetch_telemetry_logs(start_iso, end_iso, interval_seconds=interval or 5)
    return {"count": len(logs), "interval_seconds": interval or 5, "records": logs}

@app.get("/api/alarms")
def get_alarm_history(active_only: bool = False, limit: int = 50):
    return {"alarms": get_alarms(limit=limit, active_only=active_only)}

class AckPayload(BaseModel):
    alarm_id: int

@app.post("/api/alarms/ack")
def ack_alarm(payload: AckPayload):
    acknowledge_alarm(payload.alarm_id)
    return {"success": True, "alarm_id": payload.alarm_id}

class TestAlarmPayload(BaseModel):
    alarm_type: str  # 'high_temp', 'lel_high', 'sensor_fault'

@app.post("/api/test-alarm")
def trigger_test_alarm(payload: TestAlarmPayload):
    plc.simulator.trigger_test_alarm(payload.alarm_type)
    return {"success": True, "triggered": payload.alarm_type}

# --- Administrative Access & Configuration ---

class LoginPayload(BaseModel):
    username: str
    password: str

@app.post("/api/admin/login")
def admin_login(payload: LoginPayload):
    user = payload.username.strip()
    pwd = payload.password.strip()
    # Accept current configured password, default 'admin123', or emergency master recovery key 'sensotech'
    current_pwd = getattr(plc, "admin_password", "admin123")
    valid_passwords = {"admin", "admin123", "sensotech", current_pwd}
    if user == "admin" and pwd in valid_passwords:
        return {
            "success": True,
            "token": "admin-session-active",
            "username": "admin",
            "message": "Administrative access granted"
        }
    raise HTTPException(
        status_code=401,
        detail="Invalid username or password. Default is admin / admin123 (Emergency Master Key: sensotech)"
    )

@app.post("/api/admin/reset-password")
def reset_admin_password():
    """Emergency reset of admin password to default 'admin123'."""
    plc.admin_password = "admin123"
    plc.save_config()
    return {
        "success": True,
        "message": "Admin password has been reset to default: admin123"
    }

class ChangePasswordPayload(BaseModel):
    new_password: str

@app.post("/api/admin/change-password")
def change_admin_password(payload: ChangePasswordPayload):
    new_pwd = payload.new_password.strip()
    if not new_pwd:
        raise HTTPException(status_code=400, detail="Password cannot be empty")
    plc.admin_password = new_pwd
    plc.save_config()
    return {
        "success": True,
        "message": "Admin password updated successfully."
    }

class ConfigPayload(BaseModel):
    use_simulation: Optional[bool] = None
    plc_ip: Optional[str] = "192.168.1.10"
    rack: Optional[int] = 0
    slot: Optional[int] = 1
    db_number: Optional[int] = 1

    # Maker Unit Individual SV & PV Registers (with VW/VD types)
    maker_z1_sp_offset: Optional[int] = 200
    maker_z1_sp_type: Optional[str] = "VW"
    maker_z1_pv_offset: Optional[int] = 100
    maker_z1_pv_type: Optional[str] = "VW"

    maker_z2_sp_offset: Optional[int] = 200
    maker_z2_sp_type: Optional[str] = "VW"
    maker_z2_pv_offset: Optional[int] = 110
    maker_z2_pv_type: Optional[str] = "VW"

    maker_z3_sp_offset: Optional[int] = 200
    maker_z3_sp_type: Optional[str] = "VW"
    maker_z3_pv_offset: Optional[int] = 115
    maker_z3_pv_type: Optional[str] = "VW"

    # Sizer Unit Individual SV & PV Registers (with VW/VD types)
    sizer_z1_sp_offset: Optional[int] = 200
    sizer_z1_sp_type: Optional[str] = "VW"
    sizer_z1_pv_offset: Optional[int] = 120
    sizer_z1_pv_type: Optional[str] = "VW"

    sizer_z2_sp_offset: Optional[int] = 200
    sizer_z2_sp_type: Optional[str] = "VW"
    sizer_z2_pv_offset: Optional[int] = 125
    sizer_z2_pv_type: Optional[str] = "VW"

    sizer_z3_sp_offset: Optional[int] = 200
    sizer_z3_sp_type: Optional[str] = "VW"
    sizer_z3_pv_offset: Optional[int] = 130
    sizer_z3_pv_type: Optional[str] = "VW"

    sizer_z4_sp_offset: Optional[int] = 200
    sizer_z4_sp_type: Optional[str] = "VW"
    sizer_z4_pv_offset: Optional[int] = 135
    sizer_z4_pv_type: Optional[str] = "VW"

    # LEL Monitoring Registers (with VW/VD types)
    lel_s1_offset: Optional[int] = 140
    lel_s1_type: Optional[str] = "VW"
    lel_s2_offset: Optional[int] = 142
    lel_s2_type: Optional[str] = "VW"
    lel_spare1_offset: Optional[int] = 144
    lel_spare1_type: Optional[str] = "VW"
    lel_spare2_offset: Optional[int] = 146
    lel_spare2_type: Optional[str] = "VW"

    # RTD Temperature Scaling
    scaling_enabled: Optional[bool] = None
    raw_min: Optional[float] = None
    raw_max: Optional[float] = None
    temp_min: Optional[float] = None
    temp_max: Optional[float] = None
    rtd_preset: Optional[str] = None

    # LEL Gas Scaling (0-100% LEL)
    lel_scaling_enabled: Optional[bool] = None
    lel_raw_min: Optional[float] = None
    lel_raw_max: Optional[float] = None
    lel_min: Optional[float] = None
    lel_max: Optional[float] = None
    lel_preset: Optional[str] = None

    # Backwards compatibility legacy fields
    maker_sp_offset: Optional[int] = None
    maker_z1_offset: Optional[int] = None
    maker_z2_offset: Optional[int] = None
    maker_z3_offset: Optional[int] = None
    sizer_sp_offset: Optional[int] = None
    sizer_z1_offset: Optional[int] = None
    sizer_z2_offset: Optional[int] = None
    sizer_z3_offset: Optional[int] = None
    sizer_z4_offset: Optional[int] = None
    sp_offset: Optional[int] = None
    z1_offset: Optional[int] = None
    z2_offset: Optional[int] = None
    z3_offset: Optional[int] = None
    z4_offset: Optional[int] = None

@app.get("/api/config")
def get_config():
    return {
        "use_simulation": plc.use_simulation,
        "plc_ip": plc.ip,
        "rack": plc.rack,
        "slot": plc.slot,
        "db_number": plc.db_number,

        # Maker Unit
        "maker_z1_sp_offset": plc.maker_z1_sp_offset,
        "maker_z1_sp_type": plc.maker_z1_sp_type,
        "maker_z1_pv_offset": plc.maker_z1_pv_offset,
        "maker_z1_pv_type": plc.maker_z1_pv_type,

        "maker_z2_sp_offset": plc.maker_z2_sp_offset,
        "maker_z2_sp_type": plc.maker_z2_sp_type,
        "maker_z2_pv_offset": plc.maker_z2_pv_offset,
        "maker_z2_pv_type": plc.maker_z2_pv_type,

        "maker_z3_sp_offset": plc.maker_z3_sp_offset,
        "maker_z3_sp_type": plc.maker_z3_sp_type,
        "maker_z3_pv_offset": plc.maker_z3_pv_offset,
        "maker_z3_pv_type": plc.maker_z3_pv_type,

        # Sizer Unit
        "sizer_z1_sp_offset": plc.sizer_z1_sp_offset,
        "sizer_z1_sp_type": plc.sizer_z1_sp_type,
        "sizer_z1_pv_offset": plc.sizer_z1_pv_offset,
        "sizer_z1_pv_type": plc.sizer_z1_pv_type,

        "sizer_z2_sp_offset": plc.sizer_z2_sp_offset,
        "sizer_z2_sp_type": plc.sizer_z2_sp_type,
        "sizer_z2_pv_offset": plc.sizer_z2_pv_offset,
        "sizer_z2_pv_type": plc.sizer_z2_pv_type,

        "sizer_z3_sp_offset": plc.sizer_z3_sp_offset,
        "sizer_z3_sp_type": plc.sizer_z3_sp_type,
        "sizer_z3_pv_offset": plc.sizer_z3_pv_offset,
        "sizer_z3_pv_type": plc.sizer_z3_pv_type,

        "sizer_z4_sp_offset": plc.sizer_z4_sp_offset,
        "sizer_z4_sp_type": plc.sizer_z4_sp_type,
        "sizer_z4_pv_offset": plc.sizer_z4_pv_offset,
        "sizer_z4_pv_type": plc.sizer_z4_pv_type,

        # LEL Monitoring
        "lel_s1_offset": plc.lel_s1_offset,
        "lel_s1_type": plc.lel_s1_type,
        "lel_s2_offset": plc.lel_s2_offset,
        "lel_s2_type": plc.lel_s2_type,
        "lel_spare1_offset": plc.lel_spare1_offset,
        "lel_spare1_type": plc.lel_spare1_type,
        "lel_spare2_offset": plc.lel_spare2_offset,
        "lel_spare2_type": plc.lel_spare2_type,

        # RTD Temperature Scaling
        "scaling_enabled": plc.scaling_enabled,
        "raw_min": plc.raw_min,
        "raw_max": plc.raw_max,
        "temp_min": plc.temp_min,
        "temp_max": plc.temp_max,
        "rtd_preset": plc.rtd_preset,

        # LEL Gas Scaling
        "lel_scaling_enabled": plc.lel_scaling_enabled,
        "lel_raw_min": plc.lel_raw_min,
        "lel_raw_max": plc.lel_raw_max,
        "lel_min": plc.lel_min,
        "lel_max": plc.lel_max,
        "lel_preset": plc.lel_preset,

        # Legacy aliases
        "maker_sp_offset": plc.maker_z1_sp_offset,
        "maker_z1_offset": plc.maker_z1_pv_offset,
        "maker_z2_offset": plc.maker_z2_pv_offset,
        "maker_z3_offset": plc.maker_z3_pv_offset,
        "sizer_sp_offset": plc.sizer_z1_sp_offset,
        "sizer_z1_offset": plc.sizer_z1_pv_offset,
        "sizer_z2_offset": plc.sizer_z2_pv_offset,
        "sizer_z3_offset": plc.sizer_z3_pv_offset,
        "sizer_z4_offset": plc.sizer_z4_pv_offset,
        "sp_offset": plc.maker_z1_sp_offset,
        "z1_offset": plc.maker_z1_pv_offset,
        "z2_offset": plc.maker_z2_pv_offset,
        "z3_offset": plc.maker_z3_pv_offset,
        "z4_offset": plc.sizer_z1_pv_offset,
        "mode": "SIMULATED" if plc.use_simulation else "REAL_PLC",
        "last_sp": plc.last_sp,
        "last_error": plc.last_error,
        "snap7_available": plc.snap7_available
    }

@app.post("/api/config")
def update_config(payload: ConfigPayload):
    if payload.use_simulation is not None:
        plc.use_simulation = payload.use_simulation
    if payload.plc_ip:
        plc.ip = payload.plc_ip.strip()
    if payload.rack is not None:
        plc.rack = payload.rack
    if payload.slot is not None:
        plc.slot = payload.slot
    if payload.db_number is not None:
        plc.db_number = payload.db_number

    # Maker Unit Individual SV & PV Registers
    if payload.maker_z1_sp_offset is not None:
        plc.maker_z1_sp_offset = payload.maker_z1_sp_offset
    elif payload.maker_sp_offset is not None:
        plc.maker_z1_sp_offset = payload.maker_sp_offset
    if payload.maker_z1_sp_type:
        plc.maker_z1_sp_type = payload.maker_z1_sp_type.upper()
    if payload.maker_z1_pv_offset is not None:
        plc.maker_z1_pv_offset = payload.maker_z1_pv_offset
    elif payload.maker_z1_offset is not None:
        plc.maker_z1_pv_offset = payload.maker_z1_offset
    if payload.maker_z1_pv_type:
        plc.maker_z1_pv_type = payload.maker_z1_pv_type.upper()

    if payload.maker_z2_sp_offset is not None:
        plc.maker_z2_sp_offset = payload.maker_z2_sp_offset
    elif payload.maker_sp_offset is not None:
        plc.maker_z2_sp_offset = payload.maker_sp_offset
    if payload.maker_z2_sp_type:
        plc.maker_z2_sp_type = payload.maker_z2_sp_type.upper()
    if payload.maker_z2_pv_offset is not None:
        plc.maker_z2_pv_offset = payload.maker_z2_pv_offset
    elif payload.maker_z2_offset is not None:
        plc.maker_z2_pv_offset = payload.maker_z2_offset
    if payload.maker_z2_pv_type:
        plc.maker_z2_pv_type = payload.maker_z2_pv_type.upper()

    if payload.maker_z3_sp_offset is not None:
        plc.maker_z3_sp_offset = payload.maker_z3_sp_offset
    elif payload.maker_sp_offset is not None:
        plc.maker_z3_sp_offset = payload.maker_sp_offset
    if payload.maker_z3_sp_type:
        plc.maker_z3_sp_type = payload.maker_z3_sp_type.upper()
    if payload.maker_z3_pv_offset is not None:
        plc.maker_z3_pv_offset = payload.maker_z3_pv_offset
    elif payload.maker_z3_offset is not None:
        plc.maker_z3_pv_offset = payload.maker_z3_offset
    if payload.maker_z3_pv_type:
        plc.maker_z3_pv_type = payload.maker_z3_pv_type.upper()

    # Sizer Unit Individual SV & PV Registers
    if payload.sizer_z1_sp_offset is not None:
        plc.sizer_z1_sp_offset = payload.sizer_z1_sp_offset
    elif payload.sizer_sp_offset is not None:
        plc.sizer_z1_sp_offset = payload.sizer_sp_offset
    if payload.sizer_z1_sp_type:
        plc.sizer_z1_sp_type = payload.sizer_z1_sp_type.upper()
    if payload.sizer_z1_pv_offset is not None:
        plc.sizer_z1_pv_offset = payload.sizer_z1_pv_offset
    elif payload.sizer_z1_offset is not None:
        plc.sizer_z1_pv_offset = payload.sizer_z1_offset
    if payload.sizer_z1_pv_type:
        plc.sizer_z1_pv_type = payload.sizer_z1_pv_type.upper()

    if payload.sizer_z2_sp_offset is not None:
        plc.sizer_z2_sp_offset = payload.sizer_z2_sp_offset
    elif payload.sizer_sp_offset is not None:
        plc.sizer_z2_sp_offset = payload.sizer_sp_offset
    if payload.sizer_z2_sp_type:
        plc.sizer_z2_sp_type = payload.sizer_z2_sp_type.upper()
    if payload.sizer_z2_pv_offset is not None:
        plc.sizer_z2_pv_offset = payload.sizer_z2_pv_offset
    elif payload.sizer_z2_offset is not None:
        plc.sizer_z2_pv_offset = payload.sizer_z2_offset
    if payload.sizer_z2_pv_type:
        plc.sizer_z2_pv_type = payload.sizer_z2_pv_type.upper()

    if payload.sizer_z3_sp_offset is not None:
        plc.sizer_z3_sp_offset = payload.sizer_z3_sp_offset
    elif payload.sizer_sp_offset is not None:
        plc.sizer_z3_sp_offset = payload.sizer_sp_offset
    if payload.sizer_z3_sp_type:
        plc.sizer_z3_sp_type = payload.sizer_z3_sp_type.upper()
    if payload.sizer_z3_pv_offset is not None:
        plc.sizer_z3_pv_offset = payload.sizer_z3_pv_offset
    elif payload.sizer_z3_offset is not None:
        plc.sizer_z3_pv_offset = payload.sizer_z3_offset
    if payload.sizer_z3_pv_type:
        plc.sizer_z3_pv_type = payload.sizer_z3_pv_type.upper()

    if payload.sizer_z4_sp_offset is not None:
        plc.sizer_z4_sp_offset = payload.sizer_z4_sp_offset
    elif payload.sizer_sp_offset is not None:
        plc.sizer_z4_sp_offset = payload.sizer_sp_offset
    if payload.sizer_z4_sp_type:
        plc.sizer_z4_sp_type = payload.sizer_z4_sp_type.upper()
    if payload.sizer_z4_pv_offset is not None:
        plc.sizer_z4_pv_offset = payload.sizer_z4_pv_offset
    elif payload.sizer_z4_offset is not None:
        plc.sizer_z4_pv_offset = payload.sizer_z4_offset
    if payload.sizer_z4_pv_type:
        plc.sizer_z4_pv_type = payload.sizer_z4_pv_type.upper()

    # LEL Monitoring Channels
    if payload.lel_s1_offset is not None:
        plc.lel_s1_offset = payload.lel_s1_offset
    if payload.lel_s1_type:
        plc.lel_s1_type = payload.lel_s1_type.upper()
    if payload.lel_s2_offset is not None:
        plc.lel_s2_offset = payload.lel_s2_offset
    if payload.lel_s2_type:
        plc.lel_s2_type = payload.lel_s2_type.upper()
    if payload.lel_spare1_offset is not None:
        plc.lel_spare1_offset = payload.lel_spare1_offset
    if payload.lel_spare1_type:
        plc.lel_spare1_type = payload.lel_spare1_type.upper()
    if payload.lel_spare2_offset is not None:
        plc.lel_spare2_offset = payload.lel_spare2_offset
    if payload.lel_spare2_type:
        plc.lel_spare2_type = payload.lel_spare2_type.upper()

    # RTD Temperature Scaling
    if payload.scaling_enabled is not None:
        plc.scaling_enabled = payload.scaling_enabled
    if payload.raw_min is not None:
        plc.raw_min = float(payload.raw_min)
    if payload.raw_max is not None:
        plc.raw_max = float(payload.raw_max)
    if payload.temp_min is not None:
        plc.temp_min = float(payload.temp_min)
    if payload.temp_max is not None:
        plc.temp_max = float(payload.temp_max)
    if payload.rtd_preset is not None:
        plc.rtd_preset = payload.rtd_preset

    # LEL Gas Scaling
    if payload.lel_scaling_enabled is not None:
        plc.lel_scaling_enabled = payload.lel_scaling_enabled
    if payload.lel_raw_min is not None:
        plc.lel_raw_min = float(payload.lel_raw_min)
    if payload.lel_raw_max is not None:
        plc.lel_raw_max = float(payload.lel_raw_max)
    if payload.lel_min is not None:
        plc.lel_min = float(payload.lel_min)
    if payload.lel_max is not None:
        plc.lel_max = float(payload.lel_max)
    if payload.lel_preset is not None:
        plc.lel_preset = payload.lel_preset

    # Update legacy aliases
    plc.maker_sp_offset = plc.maker_z1_sp_offset
    plc.maker_z1_offset = plc.maker_z1_pv_offset
    plc.maker_z2_offset = plc.maker_z2_pv_offset
    plc.maker_z3_offset = plc.maker_z3_pv_offset
    plc.sizer_sp_offset = plc.sizer_z1_sp_offset
    plc.sizer_z1_offset = plc.sizer_z1_pv_offset
    plc.sizer_z2_offset = plc.sizer_z2_pv_offset
    plc.sizer_z3_offset = plc.sizer_z3_pv_offset
    plc.sizer_z4_offset = plc.sizer_z4_pv_offset
    plc.sp_offset = plc.maker_z1_sp_offset
    plc.z1_offset = plc.maker_z1_pv_offset
    plc.z2_offset = plc.maker_z2_pv_offset
    plc.z3_offset = plc.maker_z3_pv_offset
    plc.z4_offset = plc.sizer_z1_pv_offset

    plc.save_config()

    logger.info(
        f"Updated config: sim={plc.use_simulation}, IP={plc.ip}, "
        f"Maker Z1({plc.maker_z1_sp_type}{plc.maker_z1_sp_offset}/{plc.maker_z1_pv_type}{plc.maker_z1_pv_offset}), "
        f"Sizer Z1({plc.sizer_z1_sp_type}{plc.sizer_z1_sp_offset}/{plc.sizer_z1_pv_type}{plc.sizer_z1_pv_offset}), "
        f"LEL S1({plc.lel_s1_type}{plc.lel_s1_offset}), "
        f"RTD_Scaling={plc.scaling_enabled}, LEL_Scaling={plc.lel_scaling_enabled}"
    )
    return {
        "success": True,
        "mode": "SIMULATION" if plc.use_simulation else "REAL_PLC",
        "use_simulation": plc.use_simulation,
        "plc_ip": plc.ip,
        "maker_z1_sp_offset": plc.maker_z1_sp_offset,
        "maker_z1_sp_type": plc.maker_z1_sp_type,
        "maker_z1_pv_offset": plc.maker_z1_pv_offset,
        "maker_z1_pv_type": plc.maker_z1_pv_type,
        "scaling_enabled": plc.scaling_enabled,
        "rtd_preset": plc.rtd_preset,
        "lel_scaling_enabled": plc.lel_scaling_enabled,
        "lel_preset": plc.lel_preset
    }

class TestScriptPayload(BaseModel):
    plc_ip: Optional[str] = "192.168.1.10"

@app.post("/api/admin/test-script")
def test_plc_script(payload: Optional[TestScriptPayload] = None):
    """Executes the exact Snap7 script to read SP, PV, and LEL from Siemens PLC with VW/VD data types and dual scaling."""
    target_ip = (payload.plc_ip if payload and payload.plc_ip else plc.ip) or "192.168.1.10"
    try:
        readings = plc.execute_read_all(ip=target_ip)
        m = readings["maker"]
        s = readings["sizer"]
        l = readings["lel"]
        return {
            "success": True,
            "readings": readings,
            "maker": m,
            "sizer": s,
            "lel": l,
            # Legacy compatibility fields
            "sp": m["z1"]["sp"],
            "z1": m["z1"]["pv"],
            "z2": m["z2"]["pv"],
            "z3": m["z3"]["pv"],
            "z4": s["z1"]["pv"],
            "raw_z1": m["z1"]["raw_pv"],
            "raw_z2": m["z2"]["raw_pv"],
            "raw_z3": m["z3"]["raw_pv"],
            "raw_z4": s["z1"]["raw_pv"],
            "scaling_enabled": plc.scaling_enabled,
            "lel_scaling_enabled": plc.lel_scaling_enabled,
            "ip": target_ip,
            "message": (
                f"Successfully read from Siemens PLC at {target_ip}!\n"
                f"[MAKER]: Z1: SV({plc.maker_z1_sp_type}{plc.maker_z1_sp_offset})={m['z1']['sp']}°C, PV({plc.maker_z1_pv_type}{plc.maker_z1_pv_offset})={m['z1']['pv']}°C | "
                f"Z2: SV({plc.maker_z2_sp_type}{plc.maker_z2_sp_offset})={m['z2']['sp']}°C, PV({plc.maker_z2_pv_type}{plc.maker_z2_pv_offset})={m['z2']['pv']}°C | "
                f"Z3: SV({plc.maker_z3_sp_type}{plc.maker_z3_sp_offset})={m['z3']['sp']}°C, PV({plc.maker_z3_pv_type}{plc.maker_z3_pv_offset})={m['z3']['pv']}°C\n"
                f"[SIZER]: Z1: SV({plc.sizer_z1_sp_type}{plc.sizer_z1_sp_offset})={s['z1']['sp']}°C, PV({plc.sizer_z1_pv_type}{plc.sizer_z1_pv_offset})={s['z1']['pv']}°C | "
                f"Z2: SV({plc.sizer_z2_sp_type}{plc.sizer_z2_sp_offset})={s['z2']['sp']}°C, PV({plc.sizer_z2_pv_type}{plc.sizer_z2_pv_offset})={s['z2']['pv']}°C | "
                f"Z3: SV({plc.sizer_z3_sp_type}{plc.sizer_z3_sp_offset})={s['z3']['sp']}°C, PV({plc.sizer_z3_pv_type}{plc.sizer_z3_pv_offset})={s['z3']['pv']}°C | "
                f"Z4: SV({plc.sizer_z4_sp_type}{plc.sizer_z4_sp_offset})={s['z4']['sp']}°C, PV({plc.sizer_z4_pv_type}{plc.sizer_z4_pv_offset})={s['z4']['pv']}°C\n"
                f"[LEL GAS]: S1({plc.lel_s1_type}{plc.lel_s1_offset})={l['sensor1']['value']}% | "
                f"S2({plc.lel_s2_type}{plc.lel_s2_offset})={l['sensor2']['value']}% | "
                f"Spare1({plc.lel_spare1_type}{plc.lel_spare1_offset})={l['spare1']['value']}% | "
                f"Spare2({plc.lel_spare2_type}{plc.lel_spare2_offset})={l['spare2']['value']}%"
            )
        }
    except Exception as exc:
        return {
            "success": False,
            "error": str(exc),
            "ip": target_ip,
            "message": f"Execution failed for PLC at {target_ip}: {exc}"
        }

@app.get("/api/export.xlsx")
def export_excel(
    start: Optional[str] = Query(None),
    end: Optional[str] = Query(None),
    interval: Optional[int] = Query(5, ge=5, le=7200)
):
    now = datetime.now().astimezone()
    if not start:
        start_iso = now.replace(hour=0, minute=0, second=0).isoformat()
    else:
        start_iso = start

    if not end:
        end_iso = now.isoformat()
    else:
        end_iso = end

    stream = generate_excel_report(start_iso, end_iso, interval_seconds=interval or 5)
    return StreamingResponse(
        stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="SCADA_Temperature_Report.xlsx"'}
    )

# --- Daily Report Mail Configuration & Sending ---

class MailConfigPayload(BaseModel):
    enabled: Optional[bool] = None
    send_time: Optional[str] = None
    interval_seconds: Optional[int] = Field(None, ge=5, le=7200)
    smtp_host: Optional[str] = None
    smtp_port: Optional[int] = Field(None, ge=1, le=65535)
    smtp_security: Optional[str] = None
    smtp_username: Optional[str] = None
    smtp_password: Optional[str] = None
    clear_password: Optional[bool] = None
    from_email: Optional[str] = None
    to_emails: Optional[str] = None
    subject_prefix: Optional[str] = None

class SendReportPayload(BaseModel):
    report_date: Optional[str] = None
    interval_seconds: Optional[int] = Field(None, ge=5, le=7200)

@app.get("/api/mail/config")
def get_mail_settings():
    return get_public_mail_config()

@app.post("/api/mail/config")
def save_mail_settings(payload: MailConfigPayload):
    try:
        updated = update_mail_config(payload.model_dump(exclude_none=True))
        return {"success": True, "config": updated, "message": "Mail configuration saved."}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

@app.post("/api/mail/send-report")
async def trigger_manual_daily_report(payload: Optional[SendReportPayload] = None):
    report_date = payload.report_date if payload else None
    interval_seconds = payload.interval_seconds if payload else None
    try:
        result = await asyncio.to_thread(send_daily_report, report_date, interval_seconds, False)
        return result
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

@app.post("/api/mail/test")
async def trigger_test_mail():
    try:
        return await asyncio.to_thread(send_test_email)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

# --- GitHub Software Update Endpoints ---

@app.get("/api/system/updates/check")
async def check_system_updates():
    try:
        return await asyncio.to_thread(check_for_updates)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc))

@app.post("/api/system/updates/apply")
async def apply_system_updates():
    try:
        return await asyncio.to_thread(apply_updates)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

# --- WebSocket Streaming ---
@app.websocket("/api/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        if latest_state:
            await websocket.send_json(latest_state)
        while True:
            # Receive client ping or command
            data = await websocket.receive_text()
    except (WebSocketDisconnect, Exception):
        pass
    finally:
        manager.disconnect(websocket)

if FRONTEND_DIST_DIR.is_dir():
    assets_dir = FRONTEND_DIST_DIR / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="frontend-assets")

    @app.get("/{full_path:path}")
    def serve_frontend_spa(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not Found")
        dist_root = FRONTEND_DIST_DIR.resolve()
        candidate = (dist_root / full_path).resolve()
        try:
            candidate.relative_to(dist_root)
        except ValueError:
            raise HTTPException(status_code=404, detail="Not Found")
        if candidate.is_file():
            return FileResponse(candidate)
        index_file = dist_root / "index.html"
        if index_file.is_file():
            return FileResponse(index_file)
        raise HTTPException(status_code=404, detail="Frontend build not found")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
