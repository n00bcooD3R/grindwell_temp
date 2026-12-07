import json
import logging
import re
import smtplib
import ssl
import threading
from datetime import date, datetime, time, timedelta
from email.message import EmailMessage
from pathlib import Path
from typing import Optional

from exporter import generate_excel_report, summarize_daily_report

logger = logging.getLogger("scada_mailer")

BASE_DIR = Path(__file__).resolve().parent
MAIL_CONFIG_PATH = BASE_DIR / "mail_config.json"

_config_lock = threading.Lock()

DEFAULT_MAIL_CONFIG = {
    "enabled": False,
    "send_time": "08:00",
    "interval_seconds": 60,
    "smtp_host": "",
    "smtp_port": 587,
    "smtp_security": "STARTTLS",  # STARTTLS | SSL | NONE
    "smtp_username": "",
    "smtp_password": "",
    "from_email": "",
    "to_emails": "",
    "subject_prefix": "[SCADA Daily Report]",
    "last_auto_sent_for_date": "",
    "last_sent_date": "",
    "last_sent_at": "",
    "last_status": "",
    "last_message": "",
}


def _load_config_unlocked() -> dict:
    cfg = dict(DEFAULT_MAIL_CONFIG)
    if MAIL_CONFIG_PATH.exists():
        try:
            with open(MAIL_CONFIG_PATH, "r", encoding="utf-8") as f:
                saved = json.load(f)
            if isinstance(saved, dict):
                cfg.update(saved)
        except Exception as exc:
            logger.warning(f"Failed to read {MAIL_CONFIG_PATH}: {exc}")
    return cfg


def _save_config_unlocked(cfg: dict) -> None:
    with open(MAIL_CONFIG_PATH, "w", encoding="utf-8") as f:
        json.dump(cfg, f, indent=2)


def get_mail_config() -> dict:
    with _config_lock:
        return _load_config_unlocked()


def get_public_mail_config() -> dict:
    cfg = get_mail_config()
    has_password = bool(cfg.get("smtp_password"))
    public = {k: v for k, v in cfg.items() if k != "smtp_password"}
    public["has_password"] = has_password
    return public


def _validate_send_time(send_time: str) -> str:
    val = (send_time or "08:00").strip()
    if not re.match(r"^([01]\d|2[0-3]):[0-5]\d$", val):
        raise ValueError("send_time must be in HH:MM 24-hour format (e.g. 08:00)")
    return val


def update_mail_config(updates: dict) -> dict:
    with _config_lock:
        cfg = _load_config_unlocked()

        if updates.get("enabled") is not None:
            cfg["enabled"] = bool(updates["enabled"])
        if updates.get("send_time") is not None:
            cfg["send_time"] = _validate_send_time(str(updates["send_time"]))
        if updates.get("interval_seconds") is not None:
            interval = int(updates["interval_seconds"])
            cfg["interval_seconds"] = max(5, min(7200, interval))
        if updates.get("smtp_host") is not None:
            cfg["smtp_host"] = str(updates["smtp_host"]).strip()
        if updates.get("smtp_port") is not None:
            port = int(updates["smtp_port"])
            if port < 1 or port > 65535:
                raise ValueError("smtp_port must be between 1 and 65535")
            cfg["smtp_port"] = port
        if updates.get("smtp_security") is not None:
            sec = str(updates["smtp_security"]).upper().strip()
            if sec not in {"STARTTLS", "SSL", "NONE"}:
                raise ValueError("smtp_security must be STARTTLS, SSL, or NONE")
            cfg["smtp_security"] = sec
        if updates.get("smtp_username") is not None:
            cfg["smtp_username"] = str(updates["smtp_username"]).strip()
        if updates.get("clear_password"):
            cfg["smtp_password"] = ""
        elif updates.get("smtp_password"):
            cfg["smtp_password"] = str(updates["smtp_password"])
        if updates.get("from_email") is not None:
            cfg["from_email"] = str(updates["from_email"]).strip()
        if updates.get("to_emails") is not None:
            cfg["to_emails"] = str(updates["to_emails"]).strip()
        if updates.get("subject_prefix") is not None:
            cfg["subject_prefix"] = str(updates["subject_prefix"]).strip() or "[SCADA Daily Report]"

        _save_config_unlocked(cfg)

    return get_public_mail_config()


def parse_recipients(to_emails: str) -> list[str]:
    if not to_emails:
        return []
    parts = re.split(r"[,;\n]+", to_emails)
    return [p.strip() for p in parts if p.strip()]


def _send_email_message(cfg: dict, msg: EmailMessage) -> None:
    host = (cfg.get("smtp_host") or "").strip()
    port = int(cfg.get("smtp_port") or 587)
    security = (cfg.get("smtp_security") or "STARTTLS").upper().strip()
    username = (cfg.get("smtp_username") or "").strip()
    password = cfg.get("smtp_password") or ""

    if not host:
        raise ValueError("SMTP Host is not configured.")

    recipients = parse_recipients(cfg.get("to_emails", ""))
    if not recipients:
        raise ValueError("At least one recipient email address is required.")

    sender = (cfg.get("from_email") or username or "").strip()
    if not sender:
        raise ValueError("From Email or SMTP Username is required.")

    msg["From"] = sender
    msg["To"] = ", ".join(recipients)

    context = ssl.create_default_context()
    if security == "SSL":
        with smtplib.SMTP_SSL(host, port, timeout=25, context=context) as server:
            if username and password:
                server.login(username, password)
            server.send_message(msg)
    else:
        with smtplib.SMTP(host, port, timeout=25) as server:
            server.ehlo()
            if security == "STARTTLS":
                server.starttls(context=context)
                server.ehlo()
            if username and password:
                server.login(username, password)
            server.send_message(msg)


def _fmt_stat(stat: Optional[dict], unit: str) -> str:
    if not stat:
        return "No data"
    return f"Min {stat['min']}{unit} | Avg {stat['avg']}{unit} | Max {stat['max']}{unit}"


def _build_report_bodies(report_date_str: str, interval_seconds: int, summary: dict) -> tuple[str, str]:
    maker = summary["maker"]
    sizer = summary["sizer"]
    lel = summary["lel"]

    text_lines = [
        f"Industrial SCADA Daily Process Report - {report_date_str}",
        f"Period: {report_date_str} 00:00:00 to 23:59:59 (Sampling interval: {interval_seconds}s)",
        f"Telemetry Samples: {summary['record_count']}",
        f"Alarms in Period: {summary['alarm_count']} (Critical: {summary['critical_alarms']}, Warning: {summary['warning_alarms']})",
        "",
        "MAKER UNIT SUMMARY:",
        f"  Zone 1 PV: {_fmt_stat(maker['zone1_pv'], '°C')}",
        f"  Zone 2 PV: {_fmt_stat(maker['zone2_pv'], '°C')}",
        f"  Zone 3 PV: {_fmt_stat(maker['zone3_pv'], '°C')}",
        "",
        "SIZER UNIT SUMMARY:",
        f"  Zone 1 PV: {_fmt_stat(sizer['zone1_pv'], '°C')}",
        f"  Zone 2 PV: {_fmt_stat(sizer['zone2_pv'], '°C')}",
        f"  Zone 3 PV: {_fmt_stat(sizer['zone3_pv'], '°C')}",
        f"  Zone 4 PV: {_fmt_stat(sizer['zone4_pv'], '°C')}",
        "",
        "LEL GAS MONITORING SUMMARY:",
        f"  Sensor 1: {_fmt_stat(lel['sensor1'], '% LEL')}",
        f"  Sensor 2: {_fmt_stat(lel['sensor2'], '% LEL')}",
        "",
        f"Attached: SCADA_Daily_Report_{report_date_str}.xlsx",
    ]
    plain_body = "\n".join(text_lines)

    def _row(label: str, stat: Optional[dict], unit: str) -> str:
        if not stat:
            return f"<tr><td style='padding:6px 10px;border:1px solid #cbd5e1;'>{label}</td><td colspan='3' style='padding:6px 10px;border:1px solid #cbd5e1;color:#64748b;'>No telemetry recorded</td></tr>"
        return (
            f"<tr>"
            f"<td style='padding:6px 10px;border:1px solid #cbd5e1;font-weight:600;'>{label}</td>"
            f"<td style='padding:6px 10px;border:1px solid #cbd5e1;'>{stat['min']} {unit}</td>"
            f"<td style='padding:6px 10px;border:1px solid #cbd5e1;'>{stat['avg']} {unit}</td>"
            f"<td style='padding:6px 10px;border:1px solid #cbd5e1;'>{stat['max']} {unit}</td>"
            f"</tr>"
        )

    html_body = f"""
    <html>
      <body style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;background:#f8fafc;padding:16px;">
        <div style="max-width:680px;margin:0 auto;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;">
          <div style="background:#0f172a;color:#ffffff;padding:16px 20px;">
            <h2 style="margin:0;font-size:18px;">Industrial SCADA Daily Report</h2>
            <p style="margin:4px 0 0 0;font-size:13px;color:#94a3b8;">
              Report Date: <strong>{report_date_str}</strong> (00:00:00 – 23:59:59) | Interval: {interval_seconds}s
            </p>
          </div>
          <div style="padding:18px 20px;">
            <p style="margin:0 0 14px 0;font-size:13px;">
              <strong>Telemetry Samples:</strong> {summary['record_count']} &nbsp;|&nbsp;
              <strong>Alarms:</strong> {summary['alarm_count']} (Critical: {summary['critical_alarms']}, Warning: {summary['warning_alarms']})
            </p>
            <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">
              <thead>
                <tr style="background:#e2e8f0;text-align:left;">
                  <th style="padding:7px 10px;border:1px solid #cbd5e1;">Channel</th>
                  <th style="padding:7px 10px;border:1px solid #cbd5e1;">Min</th>
                  <th style="padding:7px 10px;border:1px solid #cbd5e1;">Avg</th>
                  <th style="padding:7px 10px;border:1px solid #cbd5e1;">Max</th>
                </tr>
              </thead>
              <tbody>
                {_row("Maker Zone 1 PV", maker["zone1_pv"], "°C")}
                {_row("Maker Zone 2 PV", maker["zone2_pv"], "°C")}
                {_row("Maker Zone 3 PV", maker["zone3_pv"], "°C")}
                {_row("Sizer Zone 1 PV", sizer["zone1_pv"], "°C")}
                {_row("Sizer Zone 2 PV", sizer["zone2_pv"], "°C")}
                {_row("Sizer Zone 3 PV", sizer["zone3_pv"], "°C")}
                {_row("Sizer Zone 4 PV", sizer["zone4_pv"], "°C")}
                {_row("LEL Sensor 1", lel["sensor1"], "% LEL")}
                {_row("LEL Sensor 2", lel["sensor2"], "% LEL")}
              </tbody>
            </table>
            <p style="margin:0;font-size:12px;color:#475569;">
              The full Excel telemetry workbook (<code>SCADA_Daily_Report_{report_date_str}.xlsx</code>) is attached to this email.
            </p>
          </div>
        </div>
      </body>
    </html>
    """
    return plain_body, html_body


def _record_send_status(
    status: str,
    message: str,
    report_date_str: Optional[str] = None,
    is_auto: bool = False,
) -> str:
    now_iso = datetime.now().astimezone().isoformat(timespec="seconds")
    with _config_lock:
        cfg = _load_config_unlocked()
        cfg["last_sent_at"] = now_iso
        cfg["last_status"] = status
        cfg["last_message"] = message
        if report_date_str:
            cfg["last_sent_date"] = report_date_str
            if is_auto and status == "SUCCESS":
                cfg["last_auto_sent_for_date"] = report_date_str
        _save_config_unlocked(cfg)
    return now_iso


def send_daily_report(
    report_date_str: Optional[str] = None,
    interval_seconds: Optional[int] = None,
    is_auto: bool = False,
) -> dict:
    cfg = get_mail_config()

    if report_date_str:
        target_date = date.fromisoformat(report_date_str.strip())
    else:
        target_date = datetime.now().astimezone().date() - timedelta(days=1)

    target_date_str = target_date.isoformat()
    effective_interval = max(5, min(7200, int(interval_seconds or cfg.get("interval_seconds") or 60)))

    start_dt = datetime.combine(target_date, time.min).astimezone()
    end_dt = datetime.combine(target_date, time.max).astimezone()
    start_iso = start_dt.isoformat(timespec="seconds")
    end_iso = end_dt.isoformat()

    try:
        excel_stream = generate_excel_report(start_iso, end_iso, interval_seconds=effective_interval)
        summary = summarize_daily_report(start_iso, end_iso, interval_seconds=effective_interval)

        subject_prefix = (cfg.get("subject_prefix") or "[SCADA Daily Report]").strip()
        trigger_label = "Auto" if is_auto else "Manual"
        subject = f"{subject_prefix} {target_date_str} ({trigger_label})"

        plain_body, html_body = _build_report_bodies(target_date_str, effective_interval, summary)

        msg = EmailMessage()
        msg["Subject"] = subject
        msg.set_content(plain_body)
        msg.add_alternative(html_body, subtype="html")

        filename = f"SCADA_Daily_Report_{target_date_str}.xlsx"
        msg.add_attachment(
            excel_stream.getvalue(),
            maintype="application",
            subtype="vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            filename=filename,
        )

        _send_email_message(cfg, msg)

        recipients = parse_recipients(cfg.get("to_emails", ""))
        success_msg = (
            f"Sent {target_date_str} whole-day report ({summary['record_count']} records, "
            f"{summary['alarm_count']} alarms) to {len(recipients)} recipient(s)."
        )
        sent_at = _record_send_status("SUCCESS", success_msg, report_date_str=target_date_str, is_auto=is_auto)
        logger.info(success_msg)
        return {
            "success": True,
            "message": success_msg,
            "report_date": target_date_str,
            "record_count": summary["record_count"],
            "alarm_count": summary["alarm_count"],
            "recipients": recipients,
            "sent_at": sent_at,
        }
    except Exception as exc:
        err_msg = f"Failed to send {target_date_str} report: {exc}"
        _record_send_status("ERROR", err_msg, report_date_str=None, is_auto=is_auto)
        logger.error(err_msg)
        raise


def send_test_email() -> dict:
    cfg = get_mail_config()
    now_iso = datetime.now().astimezone().isoformat(timespec="seconds")
    try:
        subject_prefix = (cfg.get("subject_prefix") or "[SCADA Daily Report]").strip()
        msg = EmailMessage()
        msg["Subject"] = f"{subject_prefix} SMTP Test Email"
        msg.set_content(
            f"This is a test email from Industrial SCADA Dashboard.\n"
            f"Timestamp: {now_iso}\n"
            f"Configured Daily Send Time: {cfg.get('send_time', '08:00')}\n"
            f"Auto Daily Report Enabled: {'YES' if cfg.get('enabled') else 'NO'}\n"
        )
        _send_email_message(cfg, msg)
        recipients = parse_recipients(cfg.get("to_emails", ""))
        success_msg = f"Test email sent successfully to {', '.join(recipients)}."
        sent_at = _record_send_status("SUCCESS", success_msg)
        logger.info(success_msg)
        return {
            "success": True,
            "message": success_msg,
            "recipients": recipients,
            "sent_at": sent_at,
        }
    except Exception as exc:
        err_msg = f"Test email failed: {exc}"
        _record_send_status("ERROR", err_msg)
        logger.error(err_msg)
        raise
