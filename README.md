# grindwell_temp

Industrial SCADA & Web-PLC Temperature Monitoring and Control System built for **M/s Sensotech Design and Automation**.

## Features
- **Real-Time Telemetry**: Siemens S7 PLC Snap7 driver with WebSocket streaming.
- **Administrative Access Gateway**: Password-protected administrative window (`admin` / `admin123`) to safely configure PLC parameters and toggle Simulation Mode.
- **Python Snap7 Live Script Driver**: When Simulation Mode is OFF, executes Snap7 driver connecting to Siemens PLC (e.g. `192.168.1.10`, Rack 0, Slot 1) and reading `VW100` (`Area.DB, 1, 100, 2`) mapped in real-time to SV (Set Value).
- **Thermal Physics Simulator**: Automatic fallback when physical PLC hardware is offline or when Simulation Mode is ON.
- **HMI Synoptic Diagram**: Animated machine line flow (Unwinder -> Maker -> Sizer -> Winder) with live thermal heatmaps.
- **Trend Analysis**: Multi-channel interactive trend charts with target setpoint overlays.
- **Alarm Management System**: Real-time alarm logging and acknowledgment.
- **Excel Reporting**: Automated downloadable `.xlsx` process reports with embedded charts.

## Tech Stack
- **Backend**: Python, FastAPI, Uvicorn, SQLite, python-snap7, openpyxl, WebSockets
- **Frontend**: React 19, Vite, Recharts, Lucide-React, Vanilla CSS
