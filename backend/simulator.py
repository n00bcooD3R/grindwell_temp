import random
import math
from datetime import datetime
from database import log_alarm

class SCADASimulator:
    def __init__(self):
        # Initial Setpoints (°C)
        self.maker_sp = [130.0, 130.0, 130.0]
        self.sizer_sp = [130.0, 130.0, 130.0, 130.0]
        
        # Initial Process Values (°C)
        self.maker_pv = [125.4, 125.1, 124.8]
        self.sizer_pv = [125.2, 125.0, 125.5, 124.9]
        
        # LEL Gas Sensors (% LEL)
        self.lel_sensors = [8.0, 10.0]
        
        # Process Params
        self.line_speed = 25.0  # m/min
        self.ambient_temp = 32.0  # °C
        self.product_name = "Non-Woven / Abrasive Line"
        self.operator_name = "Operator 01"
        
        # Thermal inertia gain (how fast PV moves to SP per second)
        self.thermal_rate = 0.12
        
    def set_sp(self, group: str, zone_index: int, value: float):
        if group == "maker" and 0 <= zone_index < len(self.maker_sp):
            self.maker_sp[zone_index] = float(value)
        elif group == "sizer" and 0 <= zone_index < len(self.sizer_sp):
            self.sizer_sp[zone_index] = float(value)

    def update_physics(self):
        # Update Maker zones
        for i in range(len(self.maker_pv)):
            target = self.maker_sp[i]
            current = self.maker_pv[i]
            # Thermal diff + noise
            delta = (target - current) * self.thermal_rate + random.uniform(-0.15, 0.15)
            self.maker_pv[i] = round(max(20.0, min(250.0, current + delta)), 1)
            
            # Check alarms for Maker
            self._evaluate_temp_alarm(f"Maker Zone-{i+1}", self.maker_sp[i], self.maker_pv[i])

        # Update Sizer zones
        for i in range(len(self.sizer_pv)):
            target = self.sizer_sp[i]
            current = self.sizer_pv[i]
            delta = (target - current) * self.thermal_rate + random.uniform(-0.15, 0.15)
            self.sizer_pv[i] = round(max(20.0, min(250.0, current + delta)), 1)
            
            # Check alarms for Sizer
            self._evaluate_temp_alarm(f"Sizer Zone-{i+1}", self.sizer_sp[i], self.sizer_pv[i])

        # Update LEL Sensors
        for i in range(len(self.lel_sensors)):
            # Slight drift
            drift = random.uniform(-0.4, 0.4)
            val = round(max(0.0, min(100.0, self.lel_sensors[i] + drift)), 1)
            self.lel_sensors[i] = val
            
            if val > 20.0:
                log_alarm(f"LEL Sensor-{i+1}", "CRITICAL", f"High Explosive Gas Level ({val}% LEL)", val)
            elif val > 15.0:
                log_alarm(f"LEL Sensor-{i+1}", "WARNING", f"Elevated Gas Concentration ({val}% LEL)", val)

        # Line speed slight variation
        self.line_speed = round(max(0.0, 25.0 + random.uniform(-0.3, 0.3)), 1)

    def _evaluate_temp_alarm(self, zone_name: str, sp: float, pv: float):
        if pv > 135.0:
            log_alarm(zone_name, "CRITICAL", f"High Temperature Alarm: {pv}°C (SP: {sp}°C)", pv)
        elif pv > 130.5:
            log_alarm(zone_name, "WARNING", f"Temperature Warning High: {pv}°C", pv)
        elif pv < 100.0:
            log_alarm(zone_name, "WARNING", f"Temperature Low: {pv}°C", pv)

    def trigger_test_alarm(self, alarm_type: str):
        if alarm_type == "high_temp":
            self.maker_pv[1] = 136.5
            log_alarm("Maker Zone-2", "CRITICAL", "High Temperature Alarm: 136.5°C", 136.5)
        elif alarm_type == "lel_high":
            self.lel_sensors[1] = 28.0
            log_alarm("LEL Sensor-2", "CRITICAL", "High Explosive Gas Level (28% LEL)", 28.0)
        elif alarm_type == "sensor_fault":
            log_alarm("PLC Comm", "CRITICAL", "PLC Communication Failure / Sensor Fault")

    def get_state(self) -> dict:
        timestamp = datetime.now().astimezone().isoformat(timespec="seconds")
        
        # Overall status calculation
        all_pvs = self.maker_pv + self.sizer_pv
        max_pv = max(all_pvs)
        max_lel = max(self.lel_sensors)
        
        if max_pv > 135.0 or max_lel > 20.0:
            status_summary = "ALARM"
        elif max_pv > 130.0 or max_lel > 15.0:
            status_summary = "WARNING"
        else:
            status_summary = "NORMAL"

        return {
            "timestamp": timestamp,
            "connected": True,
            "mode": "SIMULATED",
            "status_summary": status_summary,
            "line_speed": self.line_speed,
            "ambient_temp": self.ambient_temp,
            "product_name": self.product_name,
            "operator_name": self.operator_name,
            "maker": {
                "zone1": {"sp": self.maker_sp[0], "pv": self.maker_pv[0], "name": "Zone - 1"},
                "zone2": {"sp": self.maker_sp[1], "pv": self.maker_pv[1], "name": "Zone - 2"},
                "zone3": {"sp": self.maker_sp[2], "pv": self.maker_pv[2], "name": "Zone - 3"},
            },
            "sizer": {
                "zone1": {"sp": self.sizer_sp[0], "pv": self.sizer_pv[0], "name": "Zone - 1"},
                "zone2": {"sp": self.sizer_sp[1], "pv": self.sizer_pv[1], "name": "Zone - 2"},
                "zone3": {"sp": self.sizer_sp[2], "pv": self.sizer_pv[2], "name": "Zone - 3"},
                "zone4": {"sp": self.sizer_sp[3], "pv": self.sizer_pv[3], "name": "Zone - 4"},
            },
            "lel": {
                "sensor1": self.lel_sensors[0],
                "sensor2": self.lel_sensors[1],
                "spare1": 0.0,
                "spare2": 0.0,
            }
        }
