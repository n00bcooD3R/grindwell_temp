import asyncio
import json
import logging
from contextlib import asynccontextmanager
from datetime import datetime
from typing import List, Optional

from fastapi import FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from database import init_database, save_telemetry, get_alarms, acknowledge_alarm, fetch_telemetry_logs
from plc_engine import PLCEngine
from simulator import log_alarm
from exporter import generate_excel_report

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("scada_backend")

# Initialize PLC Engine (Defaults to auto-simulator fallback)
plc = PLCEngine(ip="192.168.0.1", db_number=1)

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

async def telemetry_loop():
    global latest_state
    while True:
        try:
            # Read telemetry from PLC Engine or Simulator
            state = await asyncio.to_thread(plc.read_telemetry)
            
            # Add latest unacknowledged alarms list
            state["active_alarms"] = await asyncio.to_thread(get_alarms, limit=10, active_only=True)
            
            latest_state = state
            
            # Save to Database asynchronously
            await asyncio.to_thread(save_telemetry, state)
            
            # Broadcast to active WebSockets
            await manager.broadcast(state)

        except Exception as e:
            logger.error(f"Error in telemetry loop: {e}")

        await asyncio.sleep(1.0)  # 1-second update cycle for smooth HMI response

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_database()
    logger.info("Database initialized.")
    task = asyncio.create_task(telemetry_loop())
    yield
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        pass

app = FastAPI(
    title="Industrial SCADA Web PLC Gateway",
    version="2.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- REST Endpoints ---

@app.get("/")
def get_root():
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
            "export": "/api/export.xlsx"
        }
    }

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
    end: Optional[str] = Query(None)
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

    logs = fetch_telemetry_logs(start_iso, end_iso)
    return {"count": len(logs), "records": logs}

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

class ConfigPayload(BaseModel):
    use_simulation: bool
    plc_ip: Optional[str] = "192.168.0.1"

@app.post("/api/config")
def update_config(payload: ConfigPayload):
    plc.use_simulation = payload.use_simulation
    if payload.plc_ip:
        plc.ip = payload.plc_ip
    return {
        "success": True,
        "mode": "SIMULATION" if plc.use_simulation else "REAL_PLC",
        "plc_ip": plc.ip
    }

@app.get("/api/export.xlsx")
def export_excel(
    start: Optional[str] = Query(None),
    end: Optional[str] = Query(None)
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

    stream = generate_excel_report(start_iso, end_iso)
    return StreamingResponse(
        stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="SCADA_Temperature_Report.xlsx"'}
    )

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
    except WebSocketDisconnect:
        manager.disconnect(websocket)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
