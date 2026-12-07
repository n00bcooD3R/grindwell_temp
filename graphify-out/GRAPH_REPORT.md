# Graph Report - Industrial-SCADA-Dashboard  (2026-12-07)

## Corpus Check
- Corpus is ~32,772 words - fits in a single context window. You may not need a graph.

## Summary
- 234 nodes · 466 edges · 16 communities (9 shown, 7 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 12 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- FastAPI Gateway & Endpoints
- React HMI Dashboard & Modals
- Siemens PLC & Simulator Engine
- Frontend Package Dependencies
- SQLite Storage & Excel Exporter
- Daily Report Mailer Service
- Settings View & API Client
- WebSocket Telemetry Broadcaster
- System Architecture & Documentation
- Oxlint Linter Configuration
- HTML Entry & Favicon
- UI Icon Sprite Sheet
- Vite Template Documentation
- Hero Layer Graphic Asset
- React Logo Asset
- Vite Logo Asset

## God Nodes (most connected - your core abstractions)
1. `App()` - 16 edges
2. `react` - 15 edges
3. `SettingsView()` - 14 edges
4. `PLCEngine` - 12 edges
5. `send_daily_report()` - 11 edges
6. `lucide-react` - 11 edges
7. `SCADASimulator` - 10 edges
8. `get_connection()` - 8 edges
9. `log_alarm()` - 8 edges
10. `get_alarms()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `grindwell_temp SCADA & Web-PLC System` --conceptually_related_to--> `STDA Globe Company Logo (Sensotech Design & Automation)`  [INFERRED]
  README.md → frontend/public/stda_logo.png
- `grindwell_temp SCADA & Web-PLC System` --conceptually_related_to--> `Backend Python Dependencies (FastAPI, Uvicorn, Snap7, OpenPyXL, Pydantic, WebSockets)`  [INFERRED]
  README.md → backend/requirements.txt
- `trigger_manual_daily_report()` --indirect_call--> `send_daily_report()`  [INFERRED]
  backend/main.py → backend/mailer.py
- `trigger_test_mail()` --indirect_call--> `send_test_email()`  [INFERRED]
  backend/main.py → backend/mailer.py
- `Frontend HTML Entry Point (#root -> /src/main.jsx)` --references--> `Vite Lightning Bolt Favicon SVG`  [EXTRACTED]
  frontend/index.html → frontend/public/favicon.svg

## Import Cycles
- None detected.

## Communities (16 total, 7 thin omitted)

### Community 0 - "FastAPI Gateway & Endpoints"
Cohesion: 0.09
Nodes (28): ack_alarm(), AckPayload, admin_login(), change_admin_password(), ChangePasswordPayload, ConfigPayload, get_alarm_history(), get_config() (+20 more)

### Community 1 - "React HMI Dashboard & Modals"
Cohesion: 0.11
Nodes (22): App(), ErrorBoundary, AlarmTable(), ExportModal(), Header(), LelCard(), ProcessFlow(), SetpointModal() (+14 more)

### Community 2 - "Siemens PLC & Simulator Engine"
Cohesion: 0.10
Nodes (3): log_alarm(), PLCEngine, SCADASimulator

### Community 3 - "Frontend Package Dependencies"
Cohesion: 0.09
Nodes (27): dependencies, lucide-react@^1.47.0, react@^19.2.8, react-dom@^19.2.8, recharts@^3.10.1, devDependencies, oxlint@^1.81.0, @types/react@^19.2.18 (+19 more)

### Community 4 - "SQLite Storage & Excel Exporter"
Cohesion: 0.13
Nodes (11): acknowledge_alarm(), fetch_telemetry_logs(), get_alarms(), get_connection(), init_database(), save_telemetry(), generate_excel_report(), summarize_daily_report() (+3 more)

### Community 5 - "Daily Report Mailer Service"
Cohesion: 0.19
Nodes (14): _build_report_bodies(), _fmt_stat(), get_mail_config(), get_public_mail_config(), _load_config_unlocked(), parse_recipients(), _record_send_status(), _save_config_unlocked() (+6 more)

### Community 6 - "Settings View & API Client"
Cohesion: 0.30
Nodes (13): getYesterdayDateStr(), SettingsView(), adminLogin(), changeAdminPassword(), fetchConfig(), fetchMailConfig(), getAlarms(), resetAdminPassword() (+5 more)

### Community 8 - "System Architecture & Documentation"
Cohesion: 0.29
Nodes (7): Backend Python Dependencies (FastAPI, Uvicorn, Snap7, OpenPyXL, Pydantic, WebSockets), STDA Globe Company Logo (Sensotech Design & Automation), Automated Excel (.xlsx) Process Reporting, grindwell_temp SCADA & Web-PLC System, HMI Synoptic Diagram (Unwinder -> Maker -> Sizer -> Winder), Siemens S7 PLC Snap7 Driver, Thermal Physics Simulator Fallback

### Community 9 - "Oxlint Linter Configuration"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

## Knowledge Gaps
- **13 isolated node(s):** `Siemens S7 PLC Snap7 Driver`, `Thermal Physics Simulator Fallback`, `HMI Synoptic Diagram (Unwinder -> Maker -> Sizer -> Winder)`, `Automated Excel (.xlsx) Process Reporting`, `Backend Python Dependencies (FastAPI, Uvicorn, Snap7, OpenPyXL, Pydantic, WebSockets)` (+8 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 66 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `PLCEngine` connect `Siemens PLC & Simulator Engine` to `FastAPI Gateway & Endpoints`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `send_daily_report()` (e.g. with `daily_mail_scheduler_loop()` and `trigger_manual_daily_report()`) actually correct?**
  _`send_daily_report()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Siemens S7 PLC Snap7 Driver`, `Thermal Physics Simulator Fallback`, `HMI Synoptic Diagram (Unwinder -> Maker -> Sizer -> Winder)` to the rest of the system?**
  _13 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `FastAPI Gateway & Endpoints` be split into smaller, more focused modules?**
  _Cohesion score 0.08826945412311266 - nodes in this community are weakly interconnected._
- **Why does `react` connect `React HMI Dashboard & Modals` to `Frontend Package Dependencies`, `Settings View & API Client`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `React HMI Dashboard & Modals` be split into smaller, more focused modules?**
  _Cohesion score 0.11470985155195682 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `React HMI Dashboard & Modals` to `Frontend Package Dependencies`, `Settings View & API Client`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._