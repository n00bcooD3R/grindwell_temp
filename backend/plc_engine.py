import struct
import logging
from datetime import datetime
from simulator import SCADASimulator
from database import log_alarm

logger = logging.getLogger(__name__)

class PLCEngine:
    def __init__(self, ip: str = "192.168.0.1", rack: int = 0, slot: int = 1, db_number: int = 1):
        self.ip = ip
        self.rack = rack
        self.slot = slot
        self.db_number = db_number
        self.use_simulation = True  # Default to auto simulator, can switch if hardware connects
        self.simulator = SCADASimulator()
        self.snap7_available = False
        self.client = None

        try:
            import snap7
            self.client = snap7.Client()
            self.snap7_available = True
        except Exception as e:
            logger.warning(f"snap7 library not loaded or native library missing: {e}. Running in simulation mode.")

    def read_telemetry(self) -> dict:
        if self.use_simulation or not self.snap7_available:
            self.simulator.update_physics()
            return self.simulator.get_state()

        # Try to read real PLC DB block
        try:
            if not self.client.get_connected():
                self.client.connect(self.ip, self.rack, self.slot)
            
            # Read 36 bytes: Maker Z1-3 SP/PV, Sizer Z1-4 SP/PV, LEL 1-2
            # Siemens REAL = 4 bytes big endian float
            raw = self.client.db_read(self.db_number, 0, 36)
            
            floats = [struct.unpack(">f", raw[i:i+4])[0] for i in range(0, 36, 4)]
            
            timestamp = datetime.now().astimezone().isoformat(timespec="seconds")
            
            return {
                "timestamp": timestamp,
                "connected": True,
                "mode": "REAL_PLC",
                "status_summary": "NORMAL",
                "line_speed": 25.0,
                "ambient_temp": 32.0,
                "product_name": "Non-Woven / Abrasive Line",
                "operator_name": "Operator 01",
                "maker": {
                    "zone1": {"sp": round(floats[0], 1), "pv": round(floats[1], 1), "name": "Zone - 1"},
                    "zone2": {"sp": round(floats[2], 1), "pv": round(floats[3], 1), "name": "Zone - 2"},
                    "zone3": {"sp": round(floats[4], 1), "pv": round(floats[5], 1), "name": "Zone - 3"},
                },
                "sizer": {
                    "zone1": {"sp": round(floats[6], 1), "pv": round(floats[7], 1), "name": "Zone - 1"},
                    "zone2": {"sp": round(floats[8], 1), "pv": round(floats[9], 1), "name": "Zone - 2"},
                    "zone3": {"sp": round(floats[10], 1), "pv": round(floats[11], 1), "name": "Zone - 3"},
                    "zone4": {"sp": round(floats[12], 1), "pv": round(floats[13], 1), "name": "Zone - 4"},
                },
                "lel": {
                    "sensor1": round(floats[14], 1),
                    "sensor2": round(floats[15], 1),
                }
            }
        except Exception as exc:
            logger.warning(f"PLC read failed ({exc}), falling back to simulator state.")
            log_alarm("PLC Driver", "WARNING", f"PLC Read Error: {exc}. Switching to simulation fallback.")
            self.simulator.update_physics()
            state = self.simulator.get_state()
            state["connected"] = False
            state["mode"] = "SIMULATION_FALLBACK"
            return state

    def write_setpoint(self, group: str, zone_index: int, value: float):
        # Update internal simulator state first
        self.simulator.set_sp(group, zone_index, value)

        if not self.use_simulation and self.snap7_available:
            try:
                if not self.client.get_connected():
                    self.client.connect(self.ip, self.rack, self.slot)
                
                # Offset mapping in DB
                # Maker Z1..3 SPs at offsets 0, 8, 16
                # Sizer Z1..4 SPs at offsets 24, 32, 40, 48
                if group == "maker":
                    offset = zone_index * 8
                else:
                    offset = 24 + (zone_index * 8)

                data = bytearray(struct.pack(">f", float(value)))
                self.client.db_write(self.db_number, offset, data)
            except Exception as e:
                logger.error(f"Failed to write setpoint to real PLC: {e}")
                raise RuntimeError(f"PLC Write Error: {e}")
