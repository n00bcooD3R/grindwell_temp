# grindwell_temp

Industrial SCADA & Web-PLC Temperature Monitoring and Control System built for **M/s Sensotech Design and Automation**.

## Features
- **Real-Time Telemetry**: Siemens S7 PLC Snap7 driver with WebSocket streaming.
- **Thermal Physics Simulator**: Automatic fallback when physical PLC hardware is offline.
- **HMI Synoptic Diagram**: Animated machine line flow (Unwinder -> Maker -> Sizer -> Winder) with live thermal heatmaps.
- **Trend Analysis**: Multi-channel interactive trend charts with target setpoint overlays.
- **Alarm Management System**: Real-time alarm logging and acknowledgment.
- **Excel Reporting**: Automated downloadable `.xlsx` process reports with embedded charts.

## Tech Stack
- **Backend**: Python, FastAPI, Uvicorn, SQLite, python-snap7, openpyxl, WebSockets
- **Frontend**: React 19, Vite, Recharts, Lucide-React, Vanilla CSS
