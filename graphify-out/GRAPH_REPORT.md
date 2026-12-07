# Graph Report - Industrial-SCADA-Dashboard  (2026-12-07)

## Corpus Check
- 29 files · ~34,540 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: .bat 5, (none) 2)

## Summary
- 258 nodes · 528 edges · 17 communities (10 shown, 7 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 14 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5b23d18f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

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
- updater.py

## God Nodes (most connected - your core abstractions)
1. `App()` - 16 edges
2. `SettingsView()` - 16 edges
3. `apply_updates()` - 15 edges
4. `react` - 15 edges
5. `PLCEngine` - 12 edges
6. `send_daily_report()` - 11 edges
7. `lucide-react` - 11 edges
8. `SCADASimulator` - 10 edges
9. `check_for_updates()` - 10 edges
10. `get_connection()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `grindwell_temp SCADA & Web-PLC System` --conceptually_related_to--> `STDA Globe Company Logo (Sensotech Design & Automation)`  [INFERRED]
  README.md → frontend/public/stda_logo.png
- `grindwell_temp SCADA & Web-PLC System` --conceptually_related_to--> `Backend Python Dependencies (FastAPI, Uvicorn, Snap7, OpenPyXL, Pydantic, WebSockets)`  [INFERRED]
  README.md → backend/requirements.txt
- `trigger_manual_daily_report()` --indirect_call--> `send_daily_report()`  [INFERRED]
  backend/main.py → backend/mailer.py
- `trigger_test_mail()` --indirect_call--> `send_test_email()`  [INFERRED]
  backend/main.py → backend/mailer.py
- `apply_system_updates()` --indirect_call--> `apply_updates()`  [INFERRED]
  backend/main.py → backend/updater.py

## Import Cycles
- None detected.

## Communities (17 total, 7 thin omitted)

### Community 0 - "FastAPI Gateway & Endpoints"
Cohesion: 0.09
Nodes (29): ack_alarm(), AckPayload, admin_login(), apply_system_updates(), change_admin_password(), ChangePasswordPayload, ConfigPayload, get_alarm_history() (+21 more)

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
Cohesion: 0.27
Nodes (15): getYesterdayDateStr(), SettingsView(), adminLogin(), applySystemUpdates(), changeAdminPassword(), checkSystemUpdates(), fetchConfig(), fetchMailConfig() (+7 more)

### Community 8 - "System Architecture & Documentation"
Cohesion: 0.29
Nodes (7): Backend Python Dependencies (FastAPI, Uvicorn, Snap7, OpenPyXL, Pydantic, WebSockets), STDA Globe Company Logo (Sensotech Design & Automation), Automated Excel (.xlsx) Process Reporting, grindwell_temp SCADA & Web-PLC System, HMI Synoptic Diagram (Unwinder -> Maker -> Sizer -> Winder), Siemens S7 PLC Snap7 Driver, Thermal Physics Simulator Fallback

### Community 9 - "Oxlint Linter Configuration"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 16 - "updater.py"
Cohesion: 0.15
Nodes (9): check_system_updates(), apply_updates(), check_for_updates(), _github_api_json(), _has_git_repo(), _merge_preserved_config(), _post_update_tasks(), _read_local_config() (+1 more)

## Knowledge Gaps
- **13 isolated node(s):** `Frontend HTML Entry Point (#root -> /src/main.jsx)`, `Vite Lightning Bolt Favicon SVG`, `UI Icon Sprite Sheet (Bluesky, Discord, Docs, GitHub, Social, X)`, `React + Vite + Oxlint Frontend Setup`, `Vite Template Stacked Isometric Layers Hero Graphic` (+8 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 72 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `PLCEngine` connect `Siemens PLC & Simulator Engine` to `FastAPI Gateway & Endpoints`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **What connects `Frontend HTML Entry Point (#root -> /src/main.jsx)`, `Vite Lightning Bolt Favicon SVG`, `UI Icon Sprite Sheet (Bluesky, Discord, Docs, GitHub, Social, X)` to the rest of the system?**
  _13 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `FastAPI Gateway & Endpoints` be split into smaller, more focused modules?**
  _Cohesion score 0.08943089430894309 - nodes in this community are weakly interconnected._
- **Why does `react` connect `React HMI Dashboard & Modals` to `Frontend Package Dependencies`, `Settings View & API Client`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Should `React HMI Dashboard & Modals` be split into smaller, more focused modules?**
  _Cohesion score 0.11470985155195682 - nodes in this community are weakly interconnected._
- **Why does `apply_updates()` connect `updater.py` to `FastAPI Gateway & Endpoints`, `SQLite Storage & Excel Exporter`, `Daily Report Mailer Service`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Should `Siemens PLC & Simulator Engine` be split into smaller, more focused modules?**
  _Cohesion score 0.09659090909090909 - nodes in this community are weakly interconnected._