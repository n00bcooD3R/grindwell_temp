from io import BytesIO
from datetime import datetime
from openpyxl import Workbook
from openpyxl.chart import LineChart, Reference
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.table import Table, TableStyleInfo
from database import fetch_telemetry_logs, get_alarms

def generate_excel_report(start_iso: str, end_iso: str, interval_seconds: int = 5) -> BytesIO:
    logs = fetch_telemetry_logs(start_iso, end_iso, interval_seconds=interval_seconds)
    alarms = get_alarms(limit=500, start_iso=start_iso, end_iso=end_iso)

    wb = Workbook()
    
    # --- Sheet 1: Telemetry Data ---
    ws_data = wb.active
    ws_data.title = "Process Telemetry Logs"
    
    headers = [
        "Timestamp",
        "Maker Z1 SP (°C)", "Maker Z1 PV (°C)",
        "Maker Z2 SP (°C)", "Maker Z2 PV (°C)",
        "Maker Z3 SP (°C)", "Maker Z3 PV (°C)",
        "Sizer Z1 SP (°C)", "Sizer Z1 PV (°C)",
        "Sizer Z2 SP (°C)", "Sizer Z2 PV (°C)",
        "Sizer Z3 SP (°C)", "Sizer Z3 PV (°C)",
        "Sizer Z4 SP (°C)", "Sizer Z4 PV (°C)",
        "LEL Sensor 1 (%)", "LEL Sensor 2 (%)",
        "Line Speed (m/min)", "Ambient Temp (°C)", "Status"
    ]
    ws_data.append(headers)

    for log in logs:
        ts = datetime.fromisoformat(log["timestamp"])
        if ts.tzinfo is not None:
            ts = ts.replace(tzinfo=None)
        
        ws_data.append([
            ts,
            log["maker_sp1"], log["maker_pv1"],
            log["maker_sp2"], log["maker_pv2"],
            log["maker_sp3"], log["maker_pv3"],
            log["sizer_sp1"], log["sizer_pv1"],
            log["sizer_sp2"], log["sizer_pv2"],
            log["sizer_sp3"], log["sizer_pv3"],
            log["sizer_sp4"], log["sizer_pv4"],
            log["lel_sensor1"], log["lel_sensor2"],
            log["line_speed"], log["ambient_temp"], log["status_summary"]
        ])

    # Header styling
    for cell in ws_data[1]:
        cell.font = Font(bold=True, color="FFFFFF", size=11)
        cell.fill = PatternFill(fill_type="solid", fgColor="0F172A")
        cell.alignment = Alignment(horizontal="center", vertical="center")
    
    ws_data.row_dimensions[1].height = 26
    ws_data.freeze_panes = "A2"
    ws_data.column_dimensions["A"].width = 22

    for col in range(2, len(headers) + 1):
        col_letter = chr(64 + col) if col <= 26 else f"A{chr(64 + col - 26)}"
        ws_data.column_dimensions[col_letter].width = 18

    for row_num in range(2, ws_data.max_row + 1):
        ws_data.cell(row=row_num, column=1).number_format = "yyyy-mm-dd hh:mm:ss"
        for col_num in range(2, len(headers)):
            ws_data.cell(row=row_num, column=col_num).number_format = "0.0"

    if logs:
        table = Table(displayName="SCADATelemetry", ref=f"A1:T{len(logs) + 1}")
        table.tableStyleInfo = TableStyleInfo(
            name="TableStyleMedium9",
            showFirstColumn=False,
            showLastColumn=False,
            showRowStripes=True,
            showColumnStripes=False,
        )
        ws_data.add_table(table)

    # --- Sheet 2: Trend Chart Sheet ---
    ws_chart = wb.create_sheet(title="Temperature Trends")
    ws_chart["A1"] = "INDUSTRIAL SCADA PROCESS TEMPERATURE TRENDS"
    ws_chart["A1"].font = Font(bold=True, size=16, color="0F172A")

    if logs:
        chart = LineChart()
        chart.title = "Maker & Sizer Zone Process Values (°C)"
        chart.style = 13
        chart.height = 14
        chart.width = 28
        chart.y_axis.title = "Temperature (°C)"
        chart.x_axis.title = "Timestamp"
        chart.y_axis.numFmt = "0.0"
        chart.legend.position = "b"

        # Reference Maker PV1, PV2, PV3 (Cols C, E, G -> 3, 5, 7)
        data = Reference(ws_data, min_col=3, max_col=7, min_row=1, max_row=len(logs) + 1)
        cats = Reference(ws_data, min_col=1, min_row=2, max_row=len(logs) + 1)
        chart.add_data(data, titles_from_data=True)
        chart.set_categories(cats)
        ws_chart.add_chart(chart, "A3")

    # --- Sheet 3: Alarms History ---
    ws_alarms = wb.create_sheet(title="Alarm Event Log")
    ws_alarms.append(["ID", "Timestamp", "Tag / Location", "Severity", "Description", "Value", "Acknowledged", "Ack Timestamp"])
    
    for a in alarms:
        ws_alarms.append([
            a["id"], a["timestamp"], a["tag"], a["severity"], a["message"], a["value"],
            "YES" if a["acknowledged"] else "NO", a["ack_timestamp"] or "-"
        ])
    
    for cell in ws_alarms[1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill(fill_type="solid", fgColor="B91C1C")
        cell.alignment = Alignment(horizontal="center")

    output = BytesIO()
    wb.save(output)
    output.seek(0)
    return output


def summarize_daily_report(start_iso: str, end_iso: str, interval_seconds: int = 60) -> dict:
    """Computes summary statistics for the given period to include in daily report emails."""
    logs = fetch_telemetry_logs(start_iso, end_iso, interval_seconds=interval_seconds)
    alarms = get_alarms(limit=500, start_iso=start_iso, end_iso=end_iso)

    def _stats(key: str):
        vals = [float(r[key]) for r in logs if r.get(key) is not None]
        if not vals:
            return None
        return {
            "min": round(min(vals), 1),
            "avg": round(sum(vals) / len(vals), 1),
            "max": round(max(vals), 1),
        }

    critical_alarms = sum(1 for a in alarms if str(a.get("severity", "")).upper() == "CRITICAL")
    warning_alarms = sum(1 for a in alarms if str(a.get("severity", "")).upper() == "WARNING")

    return {
        "record_count": len(logs),
        "alarm_count": len(alarms),
        "critical_alarms": critical_alarms,
        "warning_alarms": warning_alarms,
        "maker": {
            "zone1_pv": _stats("maker_pv1"),
            "zone1_sp": _stats("maker_sp1"),
            "zone2_pv": _stats("maker_pv2"),
            "zone2_sp": _stats("maker_sp2"),
            "zone3_pv": _stats("maker_pv3"),
            "zone3_sp": _stats("maker_sp3"),
        },
        "sizer": {
            "zone1_pv": _stats("sizer_pv1"),
            "zone1_sp": _stats("sizer_sp1"),
            "zone2_pv": _stats("sizer_pv2"),
            "zone2_sp": _stats("sizer_sp2"),
            "zone3_pv": _stats("sizer_pv3"),
            "zone3_sp": _stats("sizer_sp3"),
            "zone4_pv": _stats("sizer_pv4"),
            "zone4_sp": _stats("sizer_sp4"),
        },
        "lel": {
            "sensor1": _stats("lel_sensor1"),
            "sensor2": _stats("lel_sensor2"),
        },
    }
