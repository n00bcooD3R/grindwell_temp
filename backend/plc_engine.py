import os
import json
import math
import struct
import logging
from datetime import datetime
from simulator import SCADASimulator
from database import log_alarm

logger = logging.getLogger(__name__)

class PLCEngine:
    def __init__(
        self,
        ip: str = "192.168.1.10",
        rack: int = 0,
        slot: int = 1,
        db_number: int = 1,
        **kwargs
    ):
        self.ip = ip
        self.rack = rack
        self.slot = slot
        self.db_number = db_number

        # --- MAKER UNIT (3 ZONES) INDIVIDUAL SV & PV REGISTERS ---
        self.maker_z1_sp_offset = int(kwargs.get("maker_z1_sp_offset", kwargs.get("maker_sp_offset", 200)))
        self.maker_z1_sp_type = str(kwargs.get("maker_z1_sp_type", "VW")).upper()
        self.maker_z1_pv_offset = int(kwargs.get("maker_z1_pv_offset", kwargs.get("maker_z1_offset", 100)))
        self.maker_z1_pv_type = str(kwargs.get("maker_z1_pv_type", "VW")).upper()

        self.maker_z2_sp_offset = int(kwargs.get("maker_z2_sp_offset", kwargs.get("maker_sp_offset", 200)))
        self.maker_z2_sp_type = str(kwargs.get("maker_z2_sp_type", "VW")).upper()
        self.maker_z2_pv_offset = int(kwargs.get("maker_z2_pv_offset", kwargs.get("maker_z2_offset", 110)))
        self.maker_z2_pv_type = str(kwargs.get("maker_z2_pv_type", "VW")).upper()

        self.maker_z3_sp_offset = int(kwargs.get("maker_z3_sp_offset", kwargs.get("maker_sp_offset", 200)))
        self.maker_z3_sp_type = str(kwargs.get("maker_z3_sp_type", "VW")).upper()
        self.maker_z3_pv_offset = int(kwargs.get("maker_z3_pv_offset", kwargs.get("maker_z3_offset", 115)))
        self.maker_z3_pv_type = str(kwargs.get("maker_z3_pv_type", "VW")).upper()

        # --- SIZER UNIT (4 ZONES) INDIVIDUAL SV & PV REGISTERS ---
        self.sizer_z1_sp_offset = int(kwargs.get("sizer_z1_sp_offset", kwargs.get("sizer_sp_offset", 200)))
        self.sizer_z1_sp_type = str(kwargs.get("sizer_z1_sp_type", "VW")).upper()
        self.sizer_z1_pv_offset = int(kwargs.get("sizer_z1_pv_offset", kwargs.get("sizer_z1_offset", 120)))
        self.sizer_z1_pv_type = str(kwargs.get("sizer_z1_pv_type", "VW")).upper()

        self.sizer_z2_sp_offset = int(kwargs.get("sizer_z2_sp_offset", kwargs.get("sizer_sp_offset", 200)))
        self.sizer_z2_sp_type = str(kwargs.get("sizer_z2_sp_type", "VW")).upper()
        self.sizer_z2_pv_offset = int(kwargs.get("sizer_z2_pv_offset", kwargs.get("sizer_z2_offset", 125)))
        self.sizer_z2_pv_type = str(kwargs.get("sizer_z2_pv_type", "VW")).upper()

        self.sizer_z3_sp_offset = int(kwargs.get("sizer_z3_sp_offset", kwargs.get("sizer_sp_offset", 200)))
        self.sizer_z3_sp_type = str(kwargs.get("sizer_z3_sp_type", "VW")).upper()
        self.sizer_z3_pv_offset = int(kwargs.get("sizer_z3_pv_offset", kwargs.get("sizer_z3_offset", 130)))
        self.sizer_z3_pv_type = str(kwargs.get("sizer_z3_pv_type", "VW")).upper()

        self.sizer_z4_sp_offset = int(kwargs.get("sizer_z4_sp_offset", kwargs.get("sizer_sp_offset", 200)))
        self.sizer_z4_sp_type = str(kwargs.get("sizer_z4_sp_type", "VW")).upper()
        self.sizer_z4_pv_offset = int(kwargs.get("sizer_z4_pv_offset", kwargs.get("sizer_z4_offset", 135)))
        self.sizer_z4_pv_type = str(kwargs.get("sizer_z4_pv_type", "VW")).upper()

        # --- LEL MONITORING (GAS DETECTION - 4 CHANNELS) ---
        self.lel_s1_offset = int(kwargs.get("lel_s1_offset", 140))
        self.lel_s1_type = str(kwargs.get("lel_s1_type", "VW")).upper()
        self.lel_s2_offset = int(kwargs.get("lel_s2_offset", 142))
        self.lel_s2_type = str(kwargs.get("lel_s2_type", "VW")).upper()
        self.lel_spare1_offset = int(kwargs.get("lel_spare1_offset", 144))
        self.lel_spare1_type = str(kwargs.get("lel_spare1_type", "VW")).upper()
        self.lel_spare2_offset = int(kwargs.get("lel_spare2_offset", 146))
        self.lel_spare2_type = str(kwargs.get("lel_spare2_type", "VW")).upper()

        # --- RTD TEMPERATURE 4-20mA SCALING PARAMETERS ---
        self.scaling_enabled = bool(kwargs.get("scaling_enabled", True))
        self.raw_min = float(kwargs.get("raw_min", 5530.0))
        self.raw_max = float(kwargs.get("raw_max", 27648.0))
        self.temp_min = float(kwargs.get("temp_min", 0.0))
        self.temp_max = float(kwargs.get("temp_max", 200.0))
        self.rtd_preset = str(kwargs.get("rtd_preset", "siemens_4_20_200"))

        # --- LEL GAS SENSOR 4-20mA SCALING PARAMETERS (0-100% LEL) ---
        self.lel_scaling_enabled = bool(kwargs.get("lel_scaling_enabled", True))
        self.lel_raw_min = float(kwargs.get("lel_raw_min", 5530.0))
        self.lel_raw_max = float(kwargs.get("lel_raw_max", 27648.0))
        self.lel_min = float(kwargs.get("lel_min", 0.0))
        self.lel_max = float(kwargs.get("lel_max", 100.0))
        self.lel_preset = str(kwargs.get("lel_preset", "siemens_4_20_100"))

        # Aliases for backwards compatibility
        self.maker_sp_offset = self.maker_z1_sp_offset
        self.maker_z1_offset = self.maker_z1_pv_offset
        self.maker_z2_offset = self.maker_z2_pv_offset
        self.maker_z3_offset = self.maker_z3_pv_offset
        self.sizer_sp_offset = self.sizer_z1_sp_offset
        self.sizer_z1_offset = self.sizer_z1_pv_offset
        self.sizer_z2_offset = self.sizer_z2_pv_offset
        self.sizer_z3_offset = self.sizer_z3_pv_offset
        self.sizer_z4_offset = self.sizer_z4_pv_offset
        self.sp_offset = self.maker_z1_sp_offset
        self.z1_offset = self.maker_z1_pv_offset
        self.z2_offset = self.maker_z2_pv_offset
        self.z3_offset = self.maker_z3_pv_offset
        self.z4_offset = self.sizer_z1_pv_offset

        self.use_simulation = False
        self.admin_password = "admin123"
        self.simulator = SCADASimulator()
        self.snap7_available = False
        self.client = None

        # Cached last readings
        self.last_sp = None
        self.last_pv_z1 = None
        self.last_pv_z2 = None
        self.last_pv_z3 = None
        self.last_pv_z4 = None
        self.last_error = ""

        # Persistent config file path
        self.config_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "config.json")
        self.load_config()

        try:
            import snap7
            from snap7.util import get_int, get_real, get_dint
            from snap7.type import Area
            self.snap7 = snap7
            self.get_int = get_int
            self.get_real = get_real
            self.get_dint = get_dint
            self.Area = Area
            self.client = snap7.Client()
            self.snap7_available = True
            logger.info("Snap7 library loaded successfully with VW (INT) and VD (REAL) support.")
        except Exception as e:
            logger.warning(f"snap7 library not loaded: {e}. Defaulting to simulation mode.")

    def load_config(self):
        """Loads persistent configuration from config.json if available."""
        try:
            if os.path.exists(self.config_path):
                with open(self.config_path, "r", encoding="utf-8") as f:
                    d = json.load(f)
                self.ip = d.get("plc_ip", self.ip)
                self.rack = int(d.get("rack", self.rack))
                self.slot = int(d.get("slot", self.slot))
                self.db_number = int(d.get("db_number", self.db_number))

                # Maker Unit
                self.maker_z1_sp_offset = int(d.get("maker_z1_sp_offset", d.get("maker_sp_offset", d.get("sp_offset", 200))))
                self.maker_z1_sp_type = str(d.get("maker_z1_sp_type", "VW")).upper()
                self.maker_z1_pv_offset = int(d.get("maker_z1_pv_offset", d.get("maker_z1_offset", d.get("z1_offset", 100))))
                self.maker_z1_pv_type = str(d.get("maker_z1_pv_type", "VW")).upper()

                self.maker_z2_sp_offset = int(d.get("maker_z2_sp_offset", d.get("maker_sp_offset", d.get("sp_offset", 200))))
                self.maker_z2_sp_type = str(d.get("maker_z2_sp_type", "VW")).upper()
                self.maker_z2_pv_offset = int(d.get("maker_z2_pv_offset", d.get("maker_z2_offset", d.get("z2_offset", 110))))
                self.maker_z2_pv_type = str(d.get("maker_z2_pv_type", "VW")).upper()

                self.maker_z3_sp_offset = int(d.get("maker_z3_sp_offset", d.get("maker_sp_offset", d.get("sp_offset", 200))))
                self.maker_z3_sp_type = str(d.get("maker_z3_sp_type", "VW")).upper()
                self.maker_z3_pv_offset = int(d.get("maker_z3_pv_offset", d.get("maker_z3_offset", d.get("z3_offset", 115))))
                self.maker_z3_pv_type = str(d.get("maker_z3_pv_type", "VW")).upper()

                # Sizer Unit
                self.sizer_z1_sp_offset = int(d.get("sizer_z1_sp_offset", d.get("sizer_sp_offset", d.get("sp_offset", 200))))
                self.sizer_z1_sp_type = str(d.get("sizer_z1_sp_type", "VW")).upper()
                self.sizer_z1_pv_offset = int(d.get("sizer_z1_pv_offset", d.get("sizer_z1_offset", d.get("z4_offset", 120))))
                self.sizer_z1_pv_type = str(d.get("sizer_z1_pv_type", "VW")).upper()

                self.sizer_z2_sp_offset = int(d.get("sizer_z2_sp_offset", d.get("sizer_sp_offset", d.get("sp_offset", 200))))
                self.sizer_z2_sp_type = str(d.get("sizer_z2_sp_type", "VW")).upper()
                self.sizer_z2_pv_offset = int(d.get("sizer_z2_pv_offset", d.get("sizer_z2_offset", 125)))
                self.sizer_z2_pv_type = str(d.get("sizer_z2_pv_type", "VW")).upper()

                self.sizer_z3_sp_offset = int(d.get("sizer_z3_sp_offset", d.get("sizer_sp_offset", d.get("sp_offset", 200))))
                self.sizer_z3_sp_type = str(d.get("sizer_z3_sp_type", "VW")).upper()
                self.sizer_z3_pv_offset = int(d.get("sizer_z3_pv_offset", d.get("sizer_z3_offset", 130)))
                self.sizer_z3_pv_type = str(d.get("sizer_z3_pv_type", "VW")).upper()

                self.sizer_z4_sp_offset = int(d.get("sizer_z4_sp_offset", d.get("sizer_sp_offset", d.get("sp_offset", 200))))
                self.sizer_z4_sp_type = str(d.get("sizer_z4_sp_type", "VW")).upper()
                self.sizer_z4_pv_offset = int(d.get("sizer_z4_pv_offset", d.get("sizer_z4_offset", 135)))
                self.sizer_z4_pv_type = str(d.get("sizer_z4_pv_type", "VW")).upper()

                # LEL Monitoring Channels
                self.lel_s1_offset = int(d.get("lel_s1_offset", 140))
                self.lel_s1_type = str(d.get("lel_s1_type", "VW")).upper()
                self.lel_s2_offset = int(d.get("lel_s2_offset", 142))
                self.lel_s2_type = str(d.get("lel_s2_type", "VW")).upper()
                self.lel_spare1_offset = int(d.get("lel_spare1_offset", 144))
                self.lel_spare1_type = str(d.get("lel_spare1_type", "VW")).upper()
                self.lel_spare2_offset = int(d.get("lel_spare2_offset", 146))
                self.lel_spare2_type = str(d.get("lel_spare2_type", "VW")).upper()

                # RTD Temperature Scaling
                self.scaling_enabled = bool(d.get("scaling_enabled", self.scaling_enabled))
                self.raw_min = float(d.get("raw_min", self.raw_min))
                self.raw_max = float(d.get("raw_max", self.raw_max))
                self.temp_min = float(d.get("temp_min", self.temp_min))
                self.temp_max = float(d.get("temp_max", self.temp_max))
                self.rtd_preset = str(d.get("rtd_preset", getattr(self, "rtd_preset", "siemens_4_20_200")))

                # LEL Gas Scaling
                self.lel_scaling_enabled = bool(d.get("lel_scaling_enabled", self.lel_scaling_enabled))
                self.lel_raw_min = float(d.get("lel_raw_min", self.lel_raw_min))
                self.lel_raw_max = float(d.get("lel_raw_max", self.lel_raw_max))
                self.lel_min = float(d.get("lel_min", self.lel_min))
                self.lel_max = float(d.get("lel_max", self.lel_max))
                self.lel_preset = str(d.get("lel_preset", getattr(self, "lel_preset", "siemens_4_20_100")))

                # Aliases
                self.maker_sp_offset = self.maker_z1_sp_offset
                self.maker_z1_offset = self.maker_z1_pv_offset
                self.maker_z2_offset = self.maker_z2_pv_offset
                self.maker_z3_offset = self.maker_z3_pv_offset
                self.sizer_sp_offset = self.sizer_z1_sp_offset
                self.sizer_z1_offset = self.sizer_z1_pv_offset
                self.sizer_z2_offset = self.sizer_z2_pv_offset
                self.sizer_z3_offset = self.sizer_z3_pv_offset
                self.sizer_z4_offset = self.sizer_z4_pv_offset
                self.sp_offset = self.maker_z1_sp_offset
                self.z1_offset = self.maker_z1_pv_offset
                self.z2_offset = self.maker_z2_pv_offset
                self.z3_offset = self.maker_z3_pv_offset
                self.z4_offset = self.sizer_z1_pv_offset

                self.use_simulation = bool(d.get("use_simulation", self.use_simulation))
                self.admin_password = str(d.get("admin_password", self.admin_password))
                logger.info(f"Loaded persistent configuration from {self.config_path}")
        except Exception as e:
            logger.warning(f"Failed to load config from {self.config_path}: {e}")

    def save_config(self):
        """Saves current configuration to config.json."""
        try:
            cfg = {
                "plc_ip": self.ip,
                "rack": self.rack,
                "slot": self.slot,
                "db_number": self.db_number,

                # Maker Unit
                "maker_z1_sp_offset": self.maker_z1_sp_offset,
                "maker_z1_sp_type": self.maker_z1_sp_type,
                "maker_z1_pv_offset": self.maker_z1_pv_offset,
                "maker_z1_pv_type": self.maker_z1_pv_type,

                "maker_z2_sp_offset": self.maker_z2_sp_offset,
                "maker_z2_sp_type": self.maker_z2_sp_type,
                "maker_z2_pv_offset": self.maker_z2_pv_offset,
                "maker_z2_pv_type": self.maker_z2_pv_type,

                "maker_z3_sp_offset": self.maker_z3_sp_offset,
                "maker_z3_sp_type": self.maker_z3_sp_type,
                "maker_z3_pv_offset": self.maker_z3_pv_offset,
                "maker_z3_pv_type": self.maker_z3_pv_type,

                # Sizer Unit
                "sizer_z1_sp_offset": self.sizer_z1_sp_offset,
                "sizer_z1_sp_type": self.sizer_z1_sp_type,
                "sizer_z1_pv_offset": self.sizer_z1_pv_offset,
                "sizer_z1_pv_type": self.sizer_z1_pv_type,

                "sizer_z2_sp_offset": self.sizer_z2_sp_offset,
                "sizer_z2_sp_type": self.sizer_z2_sp_type,
                "sizer_z2_pv_offset": self.sizer_z2_pv_offset,
                "sizer_z2_pv_type": self.sizer_z2_pv_type,

                "sizer_z3_sp_offset": self.sizer_z3_sp_offset,
                "sizer_z3_sp_type": self.sizer_z3_sp_type,
                "sizer_z3_pv_offset": self.sizer_z3_pv_offset,
                "sizer_z3_pv_type": self.sizer_z3_pv_type,

                "sizer_z4_sp_offset": self.sizer_z4_sp_offset,
                "sizer_z4_sp_type": self.sizer_z4_sp_type,
                "sizer_z4_pv_offset": self.sizer_z4_pv_offset,
                "sizer_z4_pv_type": self.sizer_z4_pv_type,

                # LEL Monitoring
                "lel_s1_offset": self.lel_s1_offset,
                "lel_s1_type": self.lel_s1_type,
                "lel_s2_offset": self.lel_s2_offset,
                "lel_s2_type": self.lel_s2_type,
                "lel_spare1_offset": self.lel_spare1_offset,
                "lel_spare1_type": self.lel_spare1_type,
                "lel_spare2_offset": self.lel_spare2_offset,
                "lel_spare2_type": self.lel_spare2_type,

                # RTD Temperature Scaling
                "scaling_enabled": self.scaling_enabled,
                "raw_min": self.raw_min,
                "raw_max": self.raw_max,
                "temp_min": self.temp_min,
                "temp_max": self.temp_max,
                "rtd_preset": self.rtd_preset,

                # LEL Gas Scaling
                "lel_scaling_enabled": self.lel_scaling_enabled,
                "lel_raw_min": self.lel_raw_min,
                "lel_raw_max": self.lel_raw_max,
                "lel_min": self.lel_min,
                "lel_max": self.lel_max,
                "lel_preset": self.lel_preset,

                # Backwards compatible fields
                "maker_sp_offset": self.maker_z1_sp_offset,
                "maker_z1_offset": self.maker_z1_pv_offset,
                "maker_z2_offset": self.maker_z2_pv_offset,
                "maker_z3_offset": self.maker_z3_pv_offset,
                "sizer_sp_offset": self.sizer_z1_sp_offset,
                "sizer_z1_offset": self.sizer_z1_pv_offset,
                "sizer_z2_offset": self.sizer_z2_pv_offset,
                "sizer_z3_offset": self.sizer_z3_pv_offset,
                "sizer_z4_offset": self.sizer_z4_pv_offset,
                "sp_offset": self.maker_z1_sp_offset,
                "z1_offset": self.maker_z1_pv_offset,
                "z2_offset": self.maker_z2_pv_offset,
                "z3_offset": self.maker_z3_pv_offset,
                "z4_offset": self.sizer_z1_pv_offset,

                "use_simulation": self.use_simulation,
                "admin_password": self.admin_password
            }
            with open(self.config_path, "w", encoding="utf-8") as f:
                json.dump(cfg, f, indent=2)
            logger.info(f"Saved configuration to {self.config_path}")
        except Exception as e:
            logger.error(f"Failed to save config to {self.config_path}: {e}")

    def read_register(self, offset: int, reg_type: str = "VW") -> float:
        """
        Reads a single register from Siemens DB:
        - VW: 16-bit signed integer (2 bytes)
        - VD: 32-bit floating point REAL (4 bytes)
        """
        if not self.client:
            raise RuntimeError("Snap7 client not initialized")
        
        reg_type = (reg_type or "VW").upper().strip()
        if reg_type == "VD":
            buf = self.client.read_area(self.Area.DB, self.db_number, int(offset), 4)
            val = self.get_real(buf, 0)
            if math.isnan(val) or math.isinf(val):
                val = float(self.get_dint(buf, 0))
            return round(val, 1)
        else:
            buf = self.client.read_area(self.Area.DB, self.db_number, int(offset), 2)
            return float(self.get_int(buf, 0))

    def scale_pv(self, raw_value: float, reg_type: str = "VW") -> float:
        """
        Scales raw RTD analog input to °C.
        If scaling_enabled is False, returns raw_value directly.
        Formula:
            Temp = TempMin + ((Raw - RawMin) * (TempMax - TempMin)) / (RawMax - RawMin)
        """
        if not self.scaling_enabled:
            return round(float(raw_value), 1)

        span_raw = self.raw_max - self.raw_min
        if abs(span_raw) < 1e-6:
            return round(float(self.temp_min), 1)

        scaled = self.temp_min + ((float(raw_value) - self.raw_min) * (self.temp_max - self.temp_min)) / span_raw
        return round(float(scaled), 1)

    def scale_lel(self, raw_value: float, reg_type: str = "VW") -> float:
        """
        Scales raw 4-20mA gas detector analog input to 0-100% LEL.
        If lel_scaling_enabled is False, returns raw_value directly.
        Formula:
            % LEL = LEL_Min + ((Raw - Raw_Min) * (LEL_Max - LEL_Min)) / (Raw_Max - Raw_Min)
        """
        if not self.lel_scaling_enabled:
            return round(float(raw_value), 0)

        span_raw = self.lel_raw_max - self.lel_raw_min
        if abs(span_raw) < 1e-6:
            return round(float(self.lel_min), 0)

        scaled = self.lel_min + ((float(raw_value) - self.lel_raw_min) * (self.lel_max - self.lel_min)) / span_raw
        scaled = max(self.lel_min, min(self.lel_max, scaled))
        return round(float(scaled), 0)

    def execute_read_all(self, ip: str = None) -> dict:
        """
        Executes read for:
          Maker Unit: Z1 (SV & PV), Z2 (SV & PV), Z3 (SV & PV)
          Sizer Unit: Z1 (SV & PV), Z2 (SV & PV), Z3 (SV & PV), Z4 (SV & PV)
          LEL Unit: Sensor 1, Sensor 2, Spare 1, Spare 2
        Supports individual VW (16-bit INT) and VD (32-bit REAL) for every register.
        """
        target_ip = ip or self.ip
        if not self.snap7_available:
            raise RuntimeError("snap7 library is not loaded on this server.")

        client = self.client
        if client is None:
            client = self.snap7.Client()
            self.client = client

        try:
            if not client.get_connected():
                logger.info(f"Connecting to PLC at {target_ip} (rack={self.rack}, slot={self.slot})...")
                client.connect(target_ip, self.rack, self.slot)

            # --- Read Maker Unit (3 Zones: Individual SV & PV) ---
            m_z1_sp = self.read_register(self.maker_z1_sp_offset, self.maker_z1_sp_type)
            m_z1_pv_raw = self.read_register(self.maker_z1_pv_offset, self.maker_z1_pv_type)
            m_z1_pv = self.scale_pv(m_z1_pv_raw, self.maker_z1_pv_type)

            m_z2_sp = self.read_register(self.maker_z2_sp_offset, self.maker_z2_sp_type)
            m_z2_pv_raw = self.read_register(self.maker_z2_pv_offset, self.maker_z2_pv_type)
            m_z2_pv = self.scale_pv(m_z2_pv_raw, self.maker_z2_pv_type)

            m_z3_sp = self.read_register(self.maker_z3_sp_offset, self.maker_z3_sp_type)
            m_z3_pv_raw = self.read_register(self.maker_z3_pv_offset, self.maker_z3_pv_type)
            m_z3_pv = self.scale_pv(m_z3_pv_raw, self.maker_z3_pv_type)

            # --- Read Sizer Unit (4 Zones: Individual SV & PV) ---
            s_z1_sp = self.read_register(self.sizer_z1_sp_offset, self.sizer_z1_sp_type)
            s_z1_pv_raw = self.read_register(self.sizer_z1_pv_offset, self.sizer_z1_pv_type)
            s_z1_pv = self.scale_pv(s_z1_pv_raw, self.sizer_z1_pv_type)

            s_z2_sp = self.read_register(self.sizer_z2_sp_offset, self.sizer_z2_sp_type)
            s_z2_pv_raw = self.read_register(self.sizer_z2_pv_offset, self.sizer_z2_pv_type)
            s_z2_pv = self.scale_pv(s_z2_pv_raw, self.sizer_z2_pv_type)

            s_z3_sp = self.read_register(self.sizer_z3_sp_offset, self.sizer_z3_sp_type)
            s_z3_pv_raw = self.read_register(self.sizer_z3_pv_offset, self.sizer_z3_pv_type)
            s_z3_pv = self.scale_pv(s_z3_pv_raw, self.sizer_z3_pv_type)

            s_z4_sp = self.read_register(self.sizer_z4_sp_offset, self.sizer_z4_sp_type)
            s_z4_pv_raw = self.read_register(self.sizer_z4_pv_offset, self.sizer_z4_pv_type)
            s_z4_pv = self.scale_pv(s_z4_pv_raw, self.sizer_z4_pv_type)

            # --- Read LEL Monitoring (4 Channels) ---
            lel_s1_raw = self.read_register(self.lel_s1_offset, self.lel_s1_type)
            lel_s1 = self.scale_lel(lel_s1_raw, self.lel_s1_type)

            lel_s2_raw = self.read_register(self.lel_s2_offset, self.lel_s2_type)
            lel_s2 = self.scale_lel(lel_s2_raw, self.lel_s2_type)

            lel_sp1_raw = self.read_register(self.lel_spare1_offset, self.lel_spare1_type)
            lel_sp1 = self.scale_lel(lel_sp1_raw, self.lel_spare1_type)

            lel_sp2_raw = self.read_register(self.lel_spare2_offset, self.lel_spare2_type)
            lel_sp2 = self.scale_lel(lel_sp2_raw, self.lel_spare2_type)

            self.last_sp = m_z1_sp
            self.last_pv_z1 = m_z1_pv
            self.last_pv_z2 = m_z2_pv
            self.last_pv_z3 = m_z3_pv
            self.last_pv_z4 = s_z1_pv
            self.last_error = ""

            return {
                "maker": {
                    "z1": {"sp": m_z1_sp, "pv": m_z1_pv, "raw_pv": m_z1_pv_raw, "sp_type": self.maker_z1_sp_type, "pv_type": self.maker_z1_pv_type},
                    "z2": {"sp": m_z2_sp, "pv": m_z2_pv, "raw_pv": m_z2_pv_raw, "sp_type": self.maker_z2_sp_type, "pv_type": self.maker_z2_pv_type},
                    "z3": {"sp": m_z3_sp, "pv": m_z3_pv, "raw_pv": m_z3_pv_raw, "sp_type": self.maker_z3_sp_type, "pv_type": self.maker_z3_pv_type},
                },
                "sizer": {
                    "z1": {"sp": s_z1_sp, "pv": s_z1_pv, "raw_pv": s_z1_pv_raw, "sp_type": self.sizer_z1_sp_type, "pv_type": self.sizer_z1_pv_type},
                    "z2": {"sp": s_z2_sp, "pv": s_z2_pv, "raw_pv": s_z2_pv_raw, "sp_type": self.sizer_z2_sp_type, "pv_type": self.sizer_z2_pv_type},
                    "z3": {"sp": s_z3_sp, "pv": s_z3_pv, "raw_pv": s_z3_pv_raw, "sp_type": self.sizer_z3_sp_type, "pv_type": self.sizer_z3_pv_type},
                    "z4": {"sp": s_z4_sp, "pv": s_z4_pv, "raw_pv": s_z4_pv_raw, "sp_type": self.sizer_z4_sp_type, "pv_type": self.sizer_z4_pv_type},
                },
                "lel": {
                    "sensor1": {"value": lel_s1, "raw": lel_s1_raw, "type": self.lel_s1_type},
                    "sensor2": {"value": lel_s2, "raw": lel_s2_raw, "type": self.lel_s2_type},
                    "spare1": {"value": lel_sp1, "raw": lel_sp1_raw, "type": self.lel_spare1_type},
                    "spare2": {"value": lel_sp2, "raw": lel_sp2_raw, "type": self.lel_spare2_type},
                },
                # Flat keys for legacy diagnostics
                "maker_sp": m_z1_sp,
                "sizer_sp": s_z1_sp,
                "maker_z1": m_z1_pv,
                "maker_z2": m_z2_pv,
                "maker_z3": m_z3_pv,
                "sizer_z1": s_z1_pv,
                "sizer_z2": s_z2_pv,
                "sizer_z3": s_z3_pv,
                "sizer_z4": s_z4_pv,
                "raw_maker_z1": m_z1_pv_raw,
                "raw_maker_z2": m_z2_pv_raw,
                "raw_maker_z3": m_z3_pv_raw,
                "raw_sizer_z1": s_z1_pv_raw,
                "raw_sizer_z2": s_z2_pv_raw,
                "raw_sizer_z3": s_z3_pv_raw,
                "raw_sizer_z4": s_z4_pv_raw,
                "sp": m_z1_sp,
                "z1": m_z1_pv,
                "z2": m_z2_pv,
                "z3": m_z3_pv,
                "z4": s_z1_pv,
                "scaling_enabled": self.scaling_enabled,
                "lel_scaling_enabled": self.lel_scaling_enabled
            }
        except Exception as err:
            logger.error(f"Read error on {target_ip}: {err}")
            try:
                client.disconnect()
            except Exception:
                pass
            raise

    def read_telemetry(self) -> dict:
        """
        Reads telemetry.
        - Simulation Mode ON: runs thermal physics engine with simulated drift.
        - Simulation Mode OFF (Real PLC):
            Reads distinct registers for each Maker & Sizer zone (SV + PV) and LEL sensors.
            Supports VW and VD data types.
            Scales RTD (0-200°C) and LEL (0-100%) independently if enabled.
        """
        if self.use_simulation or not self.snap7_available:
            self.simulator.update_physics()
            state = self.simulator.get_state()
            state["use_simulation"] = True
            state["plc_ip"] = self.ip
            state["sp_plc"] = self.last_sp
            state["scaling"] = {
                "enabled": self.scaling_enabled,
                "raw_min": self.raw_min,
                "raw_max": self.raw_max,
                "temp_min": self.temp_min,
                "temp_max": self.temp_max,
                "preset": self.rtd_preset
            }
            state["lel_scaling"] = {
                "enabled": self.lel_scaling_enabled,
                "raw_min": self.lel_raw_min,
                "raw_max": self.lel_raw_max,
                "lel_min": self.lel_min,
                "lel_max": self.lel_max,
                "preset": self.lel_preset
            }
            return state

        # --- Real PLC Execution Mode (Simulation OFF) ---
        try:
            readings = self.execute_read_all(self.ip)
            m = readings["maker"]
            s = readings["sizer"]
            lel_r = readings["lel"]

            # Base state without physics simulation drift
            state = self.simulator.get_state()
            state["timestamp"] = datetime.now().astimezone().isoformat(timespec="seconds")
            state["connected"] = True
            state["mode"] = "REAL_PLC"
            state["use_simulation"] = False
            state["plc_ip"] = self.ip

            # Maker Unit Individual SV & PV
            state["sp_plc"] = m["z1"]["sp"]
            state["maker"]["zone1"]["sp"] = m["z1"]["sp"]
            state["maker"]["zone1"]["pv"] = m["z1"]["pv"]
            state["maker"]["zone2"]["sp"] = m["z2"]["sp"]
            state["maker"]["zone2"]["pv"] = m["z2"]["pv"]
            state["maker"]["zone3"]["sp"] = m["z3"]["sp"]
            state["maker"]["zone3"]["pv"] = m["z3"]["pv"]

            # Sizer Unit Individual SV & PV
            state["sizer"]["zone1"]["sp"] = s["z1"]["sp"]
            state["sizer"]["zone1"]["pv"] = s["z1"]["pv"]
            state["sizer"]["zone2"]["sp"] = s["z2"]["sp"]
            state["sizer"]["zone2"]["pv"] = s["z2"]["pv"]
            state["sizer"]["zone3"]["sp"] = s["z3"]["sp"]
            state["sizer"]["zone3"]["pv"] = s["z3"]["pv"]
            state["sizer"]["zone4"]["sp"] = s["z4"]["sp"]
            state["sizer"]["zone4"]["pv"] = s["z4"]["pv"]

            # LEL Gas Detection Sensors
            state["lel"]["sensor1"] = lel_r["sensor1"]["value"]
            state["lel"]["sensor2"] = lel_r["sensor2"]["value"]
            state["lel"]["spare1"] = lel_r["spare1"]["value"]
            state["lel"]["spare2"] = lel_r["spare2"]["value"]

            state["scaling"] = {
                "enabled": self.scaling_enabled,
                "raw_min": self.raw_min,
                "raw_max": self.raw_max,
                "temp_min": self.temp_min,
                "temp_max": self.temp_max,
                "preset": self.rtd_preset
            }
            state["lel_scaling"] = {
                "enabled": self.lel_scaling_enabled,
                "raw_min": self.lel_raw_min,
                "raw_max": self.lel_raw_max,
                "lel_min": self.lel_min,
                "lel_max": self.lel_max,
                "preset": self.lel_preset
            }

            state["pv_values"] = readings
            return state

        except Exception as exc:
            self.last_error = str(exc)
            logger.warning(f"PLC read failed at {self.ip} ({exc}). Running fallback state.")
            log_alarm("PLC Driver", "WARNING", f"PLC Read Error ({self.ip}): {exc}. Operating on fallback.")
            try:
                self.client.disconnect()
            except Exception:
                pass

            # Fallback state: Do NOT run update_physics(), set values to None so SCADA shows '---' (OFFLINE)
            state = self.simulator.get_state()
            state["connected"] = False
            state["mode"] = "PLC_DISCONNECTED"
            state["status_summary"] = "OFFLINE"
            state["use_simulation"] = False
            state["plc_ip"] = self.ip
            state["error"] = str(exc)

            state["sp_plc"] = None
            state["maker"]["zone1"]["sp"] = None
            state["maker"]["zone2"]["sp"] = None
            state["maker"]["zone3"]["sp"] = None
            state["sizer"]["zone1"]["sp"] = None
            state["sizer"]["zone2"]["sp"] = None
            state["sizer"]["zone3"]["sp"] = None
            state["sizer"]["zone4"]["sp"] = None

            state["maker"]["zone1"]["pv"] = None
            state["maker"]["zone2"]["pv"] = None
            state["maker"]["zone3"]["pv"] = None
            state["sizer"]["zone1"]["pv"] = None
            state["sizer"]["zone2"]["pv"] = None
            state["sizer"]["zone3"]["pv"] = None
            state["sizer"]["zone4"]["pv"] = None

            state["lel"]["sensor1"] = None
            state["lel"]["sensor2"] = None
            state["lel"]["spare1"] = None
            state["lel"]["spare2"] = None

            state["scaling"] = {
                "enabled": self.scaling_enabled,
                "raw_min": self.raw_min,
                "raw_max": self.raw_max,
                "temp_min": self.temp_min,
                "temp_max": self.temp_max,
                "preset": self.rtd_preset
            }
            state["lel_scaling"] = {
                "enabled": self.lel_scaling_enabled,
                "raw_min": self.lel_raw_min,
                "raw_max": self.lel_raw_max,
                "lel_min": self.lel_min,
                "lel_max": self.lel_max,
                "preset": self.lel_preset
            }

            state["pv_values"] = {
                "maker": {"z1": {"sp": None, "pv": None}, "z2": {"sp": None, "pv": None}, "z3": {"sp": None, "pv": None}},
                "sizer": {"z1": {"sp": None, "pv": None}, "z2": {"sp": None, "pv": None}, "z3": {"sp": None, "pv": None}, "z4": {"sp": None, "pv": None}},
                "lel": {"sensor1": {"value": None}, "sensor2": {"value": None}, "spare1": {"value": None}, "spare2": {"value": None}},
                "sp": None, "z1": None, "z2": None, "z3": None, "z4": None
            }

            return state

    def write_setpoint(self, group: str, zone_index: int, value: float):
        self.simulator.set_sp(group, zone_index, value)
        self.last_sp = int(value)
