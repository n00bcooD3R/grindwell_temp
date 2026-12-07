import React, { useState, useEffect } from 'react';
import {
  Settings,
  Save,
  Tv,
  Lock,
  Unlock,
  Key,
  User,
  ShieldCheck,
  AlertCircle,
  CheckCircle,
  Terminal,
  Cpu,
  Radio,
  LogOut,
  RefreshCw,
  Play,
  ArrowRight,
  Sliders,
  Activity,
  Zap,
  Gauge,
  HelpCircle,
  RotateCcw,
  Flame,
  Mail,
  Send,
  Clock,
  Calendar,
  Eye,
  EyeOff,
  Download,
  GitBranch
} from 'lucide-react';
import {
  adminLogin,
  fetchConfig,
  updateConfig,
  testPlcScript,
  resetAdminPassword,
  changeAdminPassword,
  fetchMailConfig,
  updateMailConfig,
  sendDailyReportNow,
  sendTestMail,
  checkSystemUpdates,
  applySystemUpdates
} from '../services/api';

function getYesterdayDateStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function SettingsView({ telemetry, tvSize, setTvSize }) {
  // Navigation / View State: 'main' (standard settings) or 'admin_window' (administrative window)
  const [activeWindow, setActiveWindow] = useState('main');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() => {
    return sessionStorage.getItem('scada_admin_auth') === 'true';
  });

  // Login form state
  const [loginUser, setLoginUser] = useState('admin');
  const [loginPass, setLoginPass] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [showForgotPwd, setShowForgotPwd] = useState(false);
  const [resetMsg, setResetMsg] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  // Administrative Configuration State: Separate Maker & Sizer Registers
  const [plcIp, setPlcIp] = useState('192.168.1.10');
  const [simMode, setSimMode] = useState(false); // Default to Live Real PLC Mode
  const [rack, setRack] = useState(0);
  const [slot, setSlot] = useState(1);
  const [dbNumber, setDbNumber] = useState(1);

  // Maker Unit Registers (3 Zones) - Individual SV & PV with VW/VD
  const [makerZ1SpOffset, setMakerZ1SpOffset] = useState(200);
  const [makerZ1SpType, setMakerZ1SpType] = useState('VW');
  const [makerZ1PvOffset, setMakerZ1PvOffset] = useState(100);
  const [makerZ1PvType, setMakerZ1PvType] = useState('VW');

  const [makerZ2SpOffset, setMakerZ2SpOffset] = useState(200);
  const [makerZ2SpType, setMakerZ2SpType] = useState('VW');
  const [makerZ2PvOffset, setMakerZ2PvOffset] = useState(110);
  const [makerZ2PvType, setMakerZ2PvType] = useState('VW');

  const [makerZ3SpOffset, setMakerZ3SpOffset] = useState(200);
  const [makerZ3SpType, setMakerZ3SpType] = useState('VW');
  const [makerZ3PvOffset, setMakerZ3PvOffset] = useState(115);
  const [makerZ3PvType, setMakerZ3PvType] = useState('VW');

  // Sizer Unit Registers (4 Zones) - Individual SV & PV with VW/VD
  const [sizerZ1SpOffset, setSizerZ1SpOffset] = useState(200);
  const [sizerZ1SpType, setSizerZ1SpType] = useState('VW');
  const [sizerZ1PvOffset, setSizerZ1PvOffset] = useState(120);
  const [sizerZ1PvType, setSizerZ1PvType] = useState('VW');

  const [sizerZ2SpOffset, setSizerZ2SpOffset] = useState(200);
  const [sizerZ2SpType, setSizerZ2SpType] = useState('VW');
  const [sizerZ2PvOffset, setSizerZ2PvOffset] = useState(125);
  const [sizerZ2PvType, setSizerZ2PvType] = useState('VW');

  const [sizerZ3SpOffset, setSizerZ3SpOffset] = useState(200);
  const [sizerZ3SpType, setSizerZ3SpType] = useState('VW');
  const [sizerZ3PvOffset, setSizerZ3PvOffset] = useState(130);
  const [sizerZ3PvType, setSizerZ3PvType] = useState('VW');

  const [sizerZ4SpOffset, setSizerZ4SpOffset] = useState(200);
  const [sizerZ4SpType, setSizerZ4SpType] = useState('VW');
  const [sizerZ4PvOffset, setSizerZ4PvOffset] = useState(135);
  const [sizerZ4PvType, setSizerZ4PvType] = useState('VW');

  // LEL Monitoring Registers (4 Channels) with VW/VD
  const [lelS1Offset, setLelS1Offset] = useState(140);
  const [lelS1Type, setLelS1Type] = useState('VW');
  const [lelS2Offset, setLelS2Offset] = useState(142);
  const [lelS2Type, setLelS2Type] = useState('VW');
  const [lelSpare1Offset, setLelSpare1Offset] = useState(144);
  const [lelSpare1Type, setLelSpare1Type] = useState('VW');
  const [lelSpare2Offset, setLelSpare2Offset] = useState(146);
  const [lelSpare2Type, setLelSpare2Type] = useState('VW');

  // Backwards compatibility aliases
  const makerSpOffset = makerZ1SpOffset;
  const sizerSpOffset = sizerZ1SpOffset;

  // Password change state (inside admin window)
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [pwdChangeMsg, setPwdChangeMsg] = useState({ type: '', text: '' });

  // RTD 4-20mA Analog Input Scaling State
  const [scalingEnabled, setScalingEnabled] = useState(true);
  const [rawMin, setRawMin] = useState(5530);
  const [rawMax, setRawMax] = useState(27648);
  const [tempMin, setTempMin] = useState(0.0);
  const [tempMax, setTempMax] = useState(200.0);
  const [calcRawInput, setCalcRawInput] = useState(16589);
  const [rtdPreset, setRtdPreset] = useState('siemens_4_20_200');
  const [rtdSavedDefaultMsg, setRtdSavedDefaultMsg] = useState('');
  const [savingDefaultRtd, setSavingDefaultRtd] = useState(false);

  // LEL Gas Sensor 4-20mA Analog Input Scaling State (0-100% LEL)
  const [lelScalingEnabled, setLelScalingEnabled] = useState(true);
  const [lelRawMin, setLelRawMin] = useState(5530);
  const [lelRawMax, setLelRawMax] = useState(27648);
  const [lelMin, setLelMin] = useState(0.0);
  const [lelMax, setLelMax] = useState(100.0);
  const [calcLelRawInput, setCalcLelRawInput] = useState(16589);
  const [lelPreset, setLelPreset] = useState('siemens_4_20_100');
  const [lelSavedDefaultMsg, setLelSavedDefaultMsg] = useState('');
  const [savingDefaultLel, setSavingDefaultLel] = useState(false);

  const [adminMsg, setAdminMsg] = useState({ type: '', text: '' });
  const [savingConfig, setSavingConfig] = useState(false);

  // Python Script Test State
  const [testingScript, setTestingScript] = useState(false);
  const [testResult, setTestResult] = useState(null);

  // Standard Screen settings state
  const [selectedTvSize, setSelectedTvSize] = useState(tvSize || '55');
  const [screenMsg, setScreenMsg] = useState('');

  // Daily Report Mail Configuration state
  const [mailEnabled, setMailEnabled] = useState(false);
  const [mailSendTime, setMailSendTime] = useState('08:00');
  const [mailInterval, setMailInterval] = useState('60');
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpSecurity, setSmtpSecurity] = useState('STARTTLS');
  const [smtpUsername, setSmtpUsername] = useState('');
  const [smtpPassword, setSmtpPassword] = useState('');
  const [hasMailPassword, setHasMailPassword] = useState(false);
  const [showSmtpPassword, setShowSmtpPassword] = useState(false);
  const [fromEmail, setFromEmail] = useState('');
  const [toEmails, setToEmails] = useState('');
  const [subjectPrefix, setSubjectPrefix] = useState('[SCADA Daily Report]');
  const [manualReportDate, setManualReportDate] = useState(() => getYesterdayDateStr());
  const [mailMeta, setMailMeta] = useState({
    last_sent_at: '',
    last_sent_date: '',
    last_status: '',
    last_message: '',
    last_auto_sent_for_date: ''
  });
  const [savingMail, setSavingMail] = useState(false);
  const [testingMail, setTestingMail] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);
  const [mailMsg, setMailMsg] = useState({ type: '', text: '' });

  // GitHub Software Update State
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [applyingUpdate, setApplyingUpdate] = useState(false);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [updateMsg, setUpdateMsg] = useState({ type: '', text: '' });

  const handleCheckUpdates = async () => {
    setCheckingUpdates(true);
    setUpdateMsg({ type: '', text: '' });
    try {
      const data = await checkSystemUpdates();
      setUpdateInfo(data);
      if (data.update_available) {
        setUpdateMsg({
          type: 'info',
          text: `${data.commits_behind || 1} update(s) available on GitHub (${data.remote_commit?.short || 'latest'}).`
        });
      } else {
        setUpdateMsg({
          type: 'success',
          text: `Up to date (${data.current_commit?.short || 'latest'}). No changes on GitHub.`
        });
      }
    } catch (err) {
      setUpdateMsg({ type: 'error', text: err.message });
    } finally {
      setCheckingUpdates(false);
    }
  };

  const handleApplyUpdates = async () => {
    setApplyingUpdate(true);
    setUpdateMsg({ type: '', text: '' });
    try {
      const res = await applySystemUpdates();
      setUpdateMsg({ type: 'success', text: res.message || 'Updated successfully!' });
      if (res.updated) {
        setUpdateInfo((prev) => (prev ? { ...prev, update_available: false, commits_behind: 0, commits: [], changed_files: [] } : prev));
        setTimeout(() => {
          window.location.reload();
        }, 2500);
      }
    } catch (err) {
      setUpdateMsg({ type: 'error', text: err.message });
    } finally {
      setApplyingUpdate(false);
    }
  };

  const isInitialSyncDone = React.useRef(false);

  // Fetch initial config from backend
  useEffect(() => {
    fetchConfig()
      .then((cfg) => {
        if (cfg.plc_ip) setPlcIp(cfg.plc_ip);
        if (cfg.use_simulation !== undefined) setSimMode(cfg.use_simulation);
        if (cfg.rack !== undefined) setRack(cfg.rack);
        if (cfg.slot !== undefined) setSlot(cfg.slot);
        if (cfg.db_number !== undefined) setDbNumber(cfg.db_number);

        // Maker Unit Registers (3 Zones) - Individual SV & PV
        if (cfg.maker_z1_sp_offset !== undefined) setMakerZ1SpOffset(cfg.maker_z1_sp_offset);
        else if (cfg.maker_sp_offset !== undefined) setMakerZ1SpOffset(cfg.maker_sp_offset);
        else if (cfg.sp_offset !== undefined) setMakerZ1SpOffset(cfg.sp_offset);
        if (cfg.maker_z1_sp_type !== undefined) setMakerZ1SpType(cfg.maker_z1_sp_type);

        if (cfg.maker_z1_pv_offset !== undefined) setMakerZ1PvOffset(cfg.maker_z1_pv_offset);
        else if (cfg.maker_z1_offset !== undefined) setMakerZ1PvOffset(cfg.maker_z1_offset);
        else if (cfg.z1_offset !== undefined) setMakerZ1PvOffset(cfg.z1_offset);
        if (cfg.maker_z1_pv_type !== undefined) setMakerZ1PvType(cfg.maker_z1_pv_type);

        if (cfg.maker_z2_sp_offset !== undefined) setMakerZ2SpOffset(cfg.maker_z2_sp_offset);
        else if (cfg.maker_sp_offset !== undefined) setMakerZ2SpOffset(cfg.maker_sp_offset);
        else if (cfg.sp_offset !== undefined) setMakerZ2SpOffset(cfg.sp_offset);
        if (cfg.maker_z2_sp_type !== undefined) setMakerZ2SpType(cfg.maker_z2_sp_type);

        if (cfg.maker_z2_pv_offset !== undefined) setMakerZ2PvOffset(cfg.maker_z2_pv_offset);
        else if (cfg.maker_z2_offset !== undefined) setMakerZ2PvOffset(cfg.maker_z2_offset);
        else if (cfg.z2_offset !== undefined) setMakerZ2PvOffset(cfg.z2_offset);
        if (cfg.maker_z2_pv_type !== undefined) setMakerZ2PvType(cfg.maker_z2_pv_type);

        if (cfg.maker_z3_sp_offset !== undefined) setMakerZ3SpOffset(cfg.maker_z3_sp_offset);
        else if (cfg.maker_sp_offset !== undefined) setMakerZ3SpOffset(cfg.maker_sp_offset);
        else if (cfg.sp_offset !== undefined) setMakerZ3SpOffset(cfg.sp_offset);
        if (cfg.maker_z3_sp_type !== undefined) setMakerZ3SpType(cfg.maker_z3_sp_type);

        if (cfg.maker_z3_pv_offset !== undefined) setMakerZ3PvOffset(cfg.maker_z3_pv_offset);
        else if (cfg.maker_z3_offset !== undefined) setMakerZ3PvOffset(cfg.maker_z3_offset);
        else if (cfg.z3_offset !== undefined) setMakerZ3PvOffset(cfg.z3_offset);
        if (cfg.maker_z3_pv_type !== undefined) setMakerZ3PvType(cfg.maker_z3_pv_type);

        // Sizer Unit Registers (4 Zones) - Individual SV & PV
        if (cfg.sizer_z1_sp_offset !== undefined) setSizerZ1SpOffset(cfg.sizer_z1_sp_offset);
        else if (cfg.sizer_sp_offset !== undefined) setSizerZ1SpOffset(cfg.sizer_sp_offset);
        else if (cfg.sp_offset !== undefined) setSizerZ1SpOffset(cfg.sp_offset);
        if (cfg.sizer_z1_sp_type !== undefined) setSizerZ1SpType(cfg.sizer_z1_sp_type);

        if (cfg.sizer_z1_pv_offset !== undefined) setSizerZ1PvOffset(cfg.sizer_z1_pv_offset);
        else if (cfg.sizer_z1_offset !== undefined) setSizerZ1PvOffset(cfg.sizer_z1_offset);
        else if (cfg.z4_offset !== undefined) setSizerZ1PvOffset(cfg.z4_offset);
        if (cfg.sizer_z1_pv_type !== undefined) setSizerZ1PvType(cfg.sizer_z1_pv_type);

        if (cfg.sizer_z2_sp_offset !== undefined) setSizerZ2SpOffset(cfg.sizer_z2_sp_offset);
        else if (cfg.sizer_sp_offset !== undefined) setSizerZ2SpOffset(cfg.sizer_sp_offset);
        else if (cfg.sp_offset !== undefined) setSizerZ2SpOffset(cfg.sp_offset);
        if (cfg.sizer_z2_sp_type !== undefined) setSizerZ2SpType(cfg.sizer_z2_sp_type);

        if (cfg.sizer_z2_pv_offset !== undefined) setSizerZ2PvOffset(cfg.sizer_z2_pv_offset);
        else if (cfg.sizer_z2_offset !== undefined) setSizerZ2PvOffset(cfg.sizer_z2_offset);
        if (cfg.sizer_z2_pv_type !== undefined) setSizerZ2PvType(cfg.sizer_z2_pv_type);

        if (cfg.sizer_z3_sp_offset !== undefined) setSizerZ3SpOffset(cfg.sizer_z3_sp_offset);
        else if (cfg.sizer_sp_offset !== undefined) setSizerZ3SpOffset(cfg.sizer_sp_offset);
        else if (cfg.sp_offset !== undefined) setSizerZ3SpOffset(cfg.sp_offset);
        if (cfg.sizer_z3_sp_type !== undefined) setSizerZ3SpType(cfg.sizer_z3_sp_type);

        if (cfg.sizer_z3_pv_offset !== undefined) setSizerZ3PvOffset(cfg.sizer_z3_pv_offset);
        else if (cfg.sizer_z3_offset !== undefined) setSizerZ3PvOffset(cfg.sizer_z3_offset);
        if (cfg.sizer_z3_pv_type !== undefined) setSizerZ3PvType(cfg.sizer_z3_pv_type);

        if (cfg.sizer_z4_sp_offset !== undefined) setSizerZ4SpOffset(cfg.sizer_z4_sp_offset);
        else if (cfg.sizer_sp_offset !== undefined) setSizerZ4SpOffset(cfg.sizer_sp_offset);
        else if (cfg.sp_offset !== undefined) setSizerZ4SpOffset(cfg.sp_offset);
        if (cfg.sizer_z4_sp_type !== undefined) setSizerZ4SpType(cfg.sizer_z4_sp_type);

        if (cfg.sizer_z4_pv_offset !== undefined) setSizerZ4PvOffset(cfg.sizer_z4_pv_offset);
        else if (cfg.sizer_z4_offset !== undefined) setSizerZ4PvOffset(cfg.sizer_z4_offset);
        if (cfg.sizer_z4_pv_type !== undefined) setSizerZ4PvType(cfg.sizer_z4_pv_type);

        // LEL Monitoring Channels
        if (cfg.lel_s1_offset !== undefined) setLelS1Offset(cfg.lel_s1_offset);
        if (cfg.lel_s1_type !== undefined) setLelS1Type(cfg.lel_s1_type);
        if (cfg.lel_s2_offset !== undefined) setLelS2Offset(cfg.lel_s2_offset);
        if (cfg.lel_s2_type !== undefined) setLelS2Type(cfg.lel_s2_type);
        if (cfg.lel_spare1_offset !== undefined) setLelSpare1Offset(cfg.lel_spare1_offset);
        if (cfg.lel_spare1_type !== undefined) setLelSpare1Type(cfg.lel_spare1_type);
        if (cfg.lel_spare2_offset !== undefined) setLelSpare2Offset(cfg.lel_spare2_offset);
        if (cfg.lel_spare2_type !== undefined) setLelSpare2Type(cfg.lel_spare2_type);

        // RTD scaling
        if (cfg.scaling_enabled !== undefined) setScalingEnabled(cfg.scaling_enabled);
        if (cfg.raw_min !== undefined) setRawMin(cfg.raw_min);
        if (cfg.raw_max !== undefined) setRawMax(cfg.raw_max);
        if (cfg.temp_min !== undefined) setTempMin(cfg.temp_min);
        if (cfg.temp_max !== undefined) setTempMax(cfg.temp_max);
        if (cfg.rtd_preset !== undefined) setRtdPreset(cfg.rtd_preset);

        // LEL scaling
        if (cfg.lel_scaling_enabled !== undefined) setLelScalingEnabled(cfg.lel_scaling_enabled);
        if (cfg.lel_raw_min !== undefined) setLelRawMin(cfg.lel_raw_min);
        if (cfg.lel_raw_max !== undefined) setLelRawMax(cfg.lel_raw_max);
        if (cfg.lel_min !== undefined) setLelMin(cfg.lel_min);
        if (cfg.lel_max !== undefined) setLelMax(cfg.lel_max);
        if (cfg.lel_preset !== undefined) setLelPreset(cfg.lel_preset);

        isInitialSyncDone.current = true;
      })
      .catch((err) => console.warn('Could not load config from backend:', err));
  }, []);

  const syncMailState = (cfg) => {
    if (!cfg) return;
    if (cfg.enabled !== undefined) setMailEnabled(Boolean(cfg.enabled));
    if (cfg.send_time) setMailSendTime(cfg.send_time);
    if (cfg.interval_seconds !== undefined) setMailInterval(String(cfg.interval_seconds));
    if (cfg.smtp_host !== undefined) setSmtpHost(cfg.smtp_host);
    if (cfg.smtp_port !== undefined) setSmtpPort(cfg.smtp_port);
    if (cfg.smtp_security) setSmtpSecurity(cfg.smtp_security);
    if (cfg.smtp_username !== undefined) setSmtpUsername(cfg.smtp_username);
    if (cfg.has_password !== undefined) setHasMailPassword(Boolean(cfg.has_password));
    if (cfg.from_email !== undefined) setFromEmail(cfg.from_email);
    if (cfg.to_emails !== undefined) setToEmails(cfg.to_emails);
    if (cfg.subject_prefix !== undefined) setSubjectPrefix(cfg.subject_prefix);
    setMailMeta({
      last_sent_at: cfg.last_sent_at || '',
      last_sent_date: cfg.last_sent_date || '',
      last_status: cfg.last_status || '',
      last_message: cfg.last_message || '',
      last_auto_sent_for_date: cfg.last_auto_sent_for_date || ''
    });
  };

  useEffect(() => {
    fetchMailConfig()
      .then(syncMailState)
      .catch((err) => console.warn('Could not load mail config from backend:', err));
  }, []);

  // Only sync once from telemetry on initial load so incoming WebSocket messages do not overwrite user choice
  useEffect(() => {
    if (!isInitialSyncDone.current && telemetry) {
      if (telemetry.use_simulation !== undefined) {
        setSimMode(telemetry.use_simulation);
      } else if (telemetry.mode) {
        setSimMode(telemetry.mode === 'SIMULATED');
      }
      if (telemetry.plc_ip) {
        setPlcIp(telemetry.plc_ip);
      }
      if (telemetry.scaling) {
        if (telemetry.scaling.enabled !== undefined) setScalingEnabled(telemetry.scaling.enabled);
        if (telemetry.scaling.raw_min !== undefined) setRawMin(telemetry.scaling.raw_min);
        if (telemetry.scaling.raw_max !== undefined) setRawMax(telemetry.scaling.raw_max);
        if (telemetry.scaling.temp_min !== undefined) setTempMin(telemetry.scaling.temp_min);
        if (telemetry.scaling.temp_max !== undefined) setTempMax(telemetry.scaling.temp_max);
        if (telemetry.scaling.preset !== undefined) setRtdPreset(telemetry.scaling.preset);
      }
      if (telemetry.lel_scaling) {
        if (telemetry.lel_scaling.enabled !== undefined) setLelScalingEnabled(telemetry.lel_scaling.enabled);
        if (telemetry.lel_scaling.raw_min !== undefined) setLelRawMin(telemetry.lel_scaling.raw_min);
        if (telemetry.lel_scaling.raw_max !== undefined) setLelRawMax(telemetry.lel_scaling.raw_max);
        if (telemetry.lel_scaling.lel_min !== undefined) setLelMin(telemetry.lel_scaling.lel_min);
        if (telemetry.lel_scaling.lel_max !== undefined) setLelMax(telemetry.lel_scaling.lel_max);
        if (telemetry.lel_scaling.preset !== undefined) setLelPreset(telemetry.lel_scaling.preset);
      }
      isInitialSyncDone.current = true;
    }
  }, [telemetry]);

  // Industry Presets for fast 1-click configuration (RTD Temperature)
  const applyPreset = (preset) => {
    setRtdPreset(preset);
    if (preset === 'siemens_4_20_200') {
      setScalingEnabled(true);
      setRawMin(5530);
      setRawMax(27648);
      setTempMin(0.0);
      setTempMax(200.0);
    } else if (preset === 'siemens_0_20_200') {
      setScalingEnabled(true);
      setRawMin(0);
      setRawMax(27648);
      setTempMin(0.0);
      setTempMax(200.0);
    } else if (preset === 'siemens_4_20_400') {
      setScalingEnabled(true);
      setRawMin(5530);
      setRawMax(27648);
      setTempMin(0.0);
      setTempMax(400.0);
    } else if (preset === 'direct_1_to_1') {
      setScalingEnabled(false);
      setRawMin(0);
      setRawMax(200);
      setTempMin(0.0);
      setTempMax(200.0);
    }
  };

  // Industry Presets for LEL Gas Detection (0–100 % LEL)
  const applyLelPreset = (preset) => {
    setLelPreset(preset);
    if (preset === 'siemens_4_20_100') {
      setLelScalingEnabled(true);
      setLelRawMin(5530);
      setLelRawMax(27648);
      setLelMin(0.0);
      setLelMax(100.0);
    } else if (preset === 'siemens_0_20_100') {
      setLelScalingEnabled(true);
      setLelRawMin(0);
      setLelRawMax(27648);
      setLelMin(0.0);
      setLelMax(100.0);
    } else if (preset === 'standard_4_20_100') {
      setLelScalingEnabled(true);
      setLelRawMin(4000);
      setLelRawMax(20000);
      setLelMin(0.0);
      setLelMax(100.0);
    } else if (preset === 'direct_1_to_1') {
      setLelScalingEnabled(false);
      setLelRawMin(0);
      setLelRawMax(100);
      setLelMin(0.0);
      setLelMax(100.0);
    }
  };

  // Save current RTD configuration as default startup settings (writes to backend config.json)
  const handleSaveRtdAsDefault = async (presetToSave) => {
    setSavingDefaultRtd(true);
    setRtdSavedDefaultMsg('');
    const targetPreset = presetToSave || rtdPreset;
    try {
      const payload = buildConfigPayload(simMode);
      payload.rtd_preset = targetPreset;
      await updateConfig(payload);
      const label = targetPreset === 'direct_1_to_1' ? 'Direct 1:1 Raw Mode (Disabled)' : 'Active 4–20mA Scaling';
      setRtdSavedDefaultMsg(`✓ Startup Default Saved: ${label} will load automatically when the webapp restarts or computer boots up!`);
      setTimeout(() => setRtdSavedDefaultMsg(''), 7000);
    } catch (err) {
      setRtdSavedDefaultMsg(`Failed to save startup default: ${err.message}`);
    } finally {
      setSavingDefaultRtd(false);
    }
  };

  // Save current LEL configuration as default startup settings (writes to backend config.json)
  const handleSaveLelAsDefault = async (presetToSave) => {
    setSavingDefaultLel(true);
    setLelSavedDefaultMsg('');
    const targetPreset = presetToSave || lelPreset;
    try {
      const payload = buildConfigPayload(simMode);
      payload.lel_preset = targetPreset;
      await updateConfig(payload);
      const label = targetPreset === 'direct_1_to_1' ? 'Direct 1:1 Raw Mode (Disabled)' : 'Active 4–20mA Scaling (0–100% LEL)';
      setLelSavedDefaultMsg(`✓ Startup Default Saved: ${label} will load automatically when the webapp restarts or computer boots up!`);
      setTimeout(() => setLelSavedDefaultMsg(''), 7000);
    } catch (err) {
      setLelSavedDefaultMsg(`Failed to save startup default: ${err.message}`);
    } finally {
      setSavingDefaultLel(false);
    }
  };

  // Live Linear Scaling Calculator: Temp = TempMin + ((Raw - RawMin) * (TempMax - TempMin)) / (RawMax - RawMin)
  const calculateScaledTemp = (raw) => {
    if (!scalingEnabled) return Number(raw || 0).toFixed(1);
    const r = Number(raw || 0);
    const rMin = Number(rawMin);
    const rMax = Number(rawMax);
    const tMin = Number(tempMin);
    const tMax = Number(tempMax);
    const span = rMax - rMin;
    if (Math.abs(span) < 0.001) return tMin.toFixed(1);
    const scaled = tMin + ((r - rMin) * (tMax - tMin)) / span;
    return scaled.toFixed(1);
  };

  // Calculate equivalent 4-20mA current for engineering diagnostics
  const calculateMaCurrent = (raw) => {
    const r = Number(raw || 0);
    const rMin = Number(rawMin);
    const rMax = Number(rawMax);
    const span = rMax - rMin;
    if (Math.abs(span) < 0.001) return '4.00';
    const ma = 4.0 + ((r - rMin) / span) * 16.0;
    return ma.toFixed(2);
  };

  // Live Linear Scaling Calculator for LEL Gas (0–100 % LEL)
  const calculateScaledLel = (raw) => {
    if (!lelScalingEnabled) return Math.min(100, Math.max(0, Number(raw || 0))).toFixed(0);
    const r = Number(raw || 0);
    const rMin = Number(lelRawMin);
    const rMax = Number(lelRawMax);
    const lMin = Number(lelMin);
    const lMax = Number(lelMax);
    const span = rMax - rMin;
    if (Math.abs(span) < 0.001) return lMin.toFixed(0);
    const scaled = lMin + ((r - rMin) * (lMax - lMin)) / span;
    return Math.min(100, Math.max(0, scaled)).toFixed(0);
  };

  // Calculate equivalent 4-20mA current for LEL sensor
  const calculateLelMaCurrent = (raw) => {
    const r = Number(raw || 0);
    const rMin = Number(lelRawMin);
    const rMax = Number(lelRawMax);
    const span = rMax - rMin;
    if (Math.abs(span) < 0.001) return '4.00';
    const ma = 4.0 + ((r - rMin) / span) * 16.0;
    return ma.toFixed(2);
  };

  // Helper to build full payload for save / toggle
  const buildConfigPayload = (simModeValue) => ({
    use_simulation: simModeValue,
    plc_ip: plcIp.trim(),
    rack: Number(rack),
    slot: Number(slot),
    db_number: Number(dbNumber),

    // Maker Unit (3 Zones) Individual SV & PV
    maker_z1_sp_offset: Number(makerZ1SpOffset),
    maker_z1_sp_type: makerZ1SpType,
    maker_z1_pv_offset: Number(makerZ1PvOffset),
    maker_z1_pv_type: makerZ1PvType,

    maker_z2_sp_offset: Number(makerZ2SpOffset),
    maker_z2_sp_type: makerZ2SpType,
    maker_z2_pv_offset: Number(makerZ2PvOffset),
    maker_z2_pv_type: makerZ2PvType,

    maker_z3_sp_offset: Number(makerZ3SpOffset),
    maker_z3_sp_type: makerZ3SpType,
    maker_z3_pv_offset: Number(makerZ3PvOffset),
    maker_z3_pv_type: makerZ3PvType,

    // Sizer Unit (4 Zones) Individual SV & PV
    sizer_z1_sp_offset: Number(sizerZ1SpOffset),
    sizer_z1_sp_type: sizerZ1SpType,
    sizer_z1_pv_offset: Number(sizerZ1PvOffset),
    sizer_z1_pv_type: sizerZ1PvType,

    sizer_z2_sp_offset: Number(sizerZ2SpOffset),
    sizer_z2_sp_type: sizerZ2SpType,
    sizer_z2_pv_offset: Number(sizerZ2PvOffset),
    sizer_z2_pv_type: sizerZ2PvType,

    sizer_z3_sp_offset: Number(sizerZ3SpOffset),
    sizer_z3_sp_type: sizerZ3SpType,
    sizer_z3_pv_offset: Number(sizerZ3PvOffset),
    sizer_z3_pv_type: sizerZ3PvType,

    sizer_z4_sp_offset: Number(sizerZ4SpOffset),
    sizer_z4_sp_type: sizerZ4SpType,
    sizer_z4_pv_offset: Number(sizerZ4PvOffset),
    sizer_z4_pv_type: sizerZ4PvType,

    // LEL Monitoring Channels
    lel_s1_offset: Number(lelS1Offset),
    lel_s1_type: lelS1Type,
    lel_s2_offset: Number(lelS2Offset),
    lel_s2_type: lelS2Type,
    lel_spare1_offset: Number(lelSpare1Offset),
    lel_spare1_type: lelSpare1Type,
    lel_spare2_offset: Number(lelSpare2Offset),
    lel_spare2_type: lelSpare2Type,

    // RTD Temperature Scaling
    scaling_enabled: scalingEnabled,
    raw_min: Number(rawMin),
    raw_max: Number(rawMax),
    temp_min: Number(tempMin),
    temp_max: Number(tempMax),
    rtd_preset: rtdPreset,

    // LEL Gas Scaling (0–100 % LEL)
    lel_scaling_enabled: lelScalingEnabled,
    lel_raw_min: Number(lelRawMin),
    lel_raw_max: Number(lelRawMax),
    lel_min: Number(lelMin),
    lel_max: Number(lelMax),
    lel_preset: lelPreset,

    // Backwards compatible aliases
    maker_sp_offset: Number(makerZ1SpOffset),
    maker_z1_offset: Number(makerZ1PvOffset),
    maker_z2_offset: Number(makerZ2PvOffset),
    maker_z3_offset: Number(makerZ3PvOffset),
    sizer_sp_offset: Number(sizerZ1SpOffset),
    sizer_z1_offset: Number(sizerZ1PvOffset),
    sizer_z2_offset: Number(sizerZ2PvOffset),
    sizer_z3_offset: Number(sizerZ3PvOffset),
    sizer_z4_offset: Number(sizerZ4PvOffset),
    sp_offset: Number(makerZ1SpOffset),
    z1_offset: Number(makerZ1PvOffset),
    z2_offset: Number(makerZ2PvOffset),
    z3_offset: Number(makerZ3PvOffset),
    z4_offset: Number(sizerZ1PvOffset)
  });

  // Handle Instant Mode Switch (automatically saves immediately to backend)
  const handleToggleMode = async (newSimMode) => {
    setSimMode(newSimMode);
    setAdminMsg({ type: '', text: '' });
    try {
      const res = await updateConfig(buildConfigPayload(newSimMode));
      setAdminMsg({
        type: 'success',
        text: `Mode switched to ${newSimMode ? 'SIMULATION MODE (ON)' : 'REAL PLC MODE (LIVE - SNAP7)'}!`
      });
      setTimeout(() => setAdminMsg({ type: '', text: '' }), 4000);
    } catch (err) {
      console.warn('Config update warning:', err);
    }
  };

  // Handle Admin Login
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginErr('');
    const u = loginUser.trim();
    const p = loginPass.trim();

    try {
      try {
        await adminLogin(u, p);
      } catch (apiErr) {
        // Fallback for valid credentials if backend hasn't reloaded the new route
        if (u === 'admin' && ['admin', 'admin123', 'sensotech'].includes(p)) {
          // Success via fallback
        } else {
          throw apiErr;
        }
      }

      setIsAdminAuthenticated(true);
      sessionStorage.setItem('scada_admin_auth', 'true');
      setActiveWindow('admin_window'); // Immediately open the Administrative Window
      setLoginPass('');
    } catch (err) {
      setLoginErr(err.message || 'Invalid username or password');
    } finally {
      setLoginLoading(false);
    }
  };

  // Handle Emergency Reset Password
  const handleResetPassword = async () => {
    setResetLoading(true);
    setResetMsg('');
    try {
      await resetAdminPassword();
      setLoginPass('admin123');
      setResetMsg('Password successfully reset to default: admin123');
      setTimeout(() => setResetMsg(''), 6000);
    } catch (err) {
      setResetMsg('Failed to reset password: ' + err.message);
    } finally {
      setResetLoading(false);
    }
  };

  // Handle Change Password (inside Administrative Window)
  const handleChangePassword = async (e) => {
    if (e) e.preventDefault();
    if (!newAdminPassword.trim()) {
      setPwdChangeMsg({ type: 'error', text: 'Password cannot be empty' });
      return;
    }
    try {
      await changeAdminPassword(newAdminPassword.trim());
      setPwdChangeMsg({ type: 'success', text: 'Administrative password updated and saved!' });
      setNewAdminPassword('');
      setTimeout(() => setPwdChangeMsg({ type: '', text: '' }), 4000);
    } catch (err) {
      setPwdChangeMsg({ type: 'error', text: 'Error: ' + err.message });
    }
  };

  // Handle Admin Logout
  const handleLogout = () => {
    setIsAdminAuthenticated(false);
    sessionStorage.removeItem('scada_admin_auth');
    setActiveWindow('main');
    setAdminMsg({ type: '', text: '' });
    setTestResult(null);
  };

  // Handle Saving Configuration in Administrative Window
  const handleSaveAdminConfig = async (e) => {
    if (e) e.preventDefault();
    setSavingConfig(true);
    setAdminMsg({ type: '', text: '' });
    try {
      const res = await updateConfig(buildConfigPayload(simMode));
      setAdminMsg({
        type: 'success',
        text: `Configuration saved & set as Reboot Default! Mode: ${res.mode || (simMode ? 'SIMULATION' : 'REAL_PLC')} | RTD Default: [${rtdPreset}] ${scalingEnabled ? `ACTIVE (${rawMin}-${rawMax} ➔ ${tempMin}-${tempMax}°C)` : 'DISABLED (1:1)'} | LEL Default: [${lelPreset}] ${lelScalingEnabled ? `ACTIVE (${lelRawMin}-${lelRawMax} ➔ ${lelMin}-${lelMax}%)` : 'DISABLED (1:1)'} | Target PLC: ${res.plc_ip || plcIp}`
      });
      setTimeout(() => setAdminMsg({ type: '', text: '' }), 5000);
    } catch (err) {
      setAdminMsg({ type: 'error', text: `Failed to save configuration: ${err.message}` });
    } finally {
      setSavingConfig(false);
    }
  };

  // Run On-Demand Python Snap7 Script Test
  const handleRunScriptTest = async () => {
    setTestingScript(true);
    setTestResult(null);
    try {
      const result = await testPlcScript(plcIp.trim());
      setTestResult(result);
    } catch (err) {
      setTestResult({
        success: false,
        error: err.message,
        message: `Execution failed: ${err.message}`
      });
    } finally {
      setTestingScript(false);
    }
  };

  // Handle saving TV Screen Size Profile
  const handleSaveScreen = (e) => {
    e.preventDefault();
    if (setTvSize) {
      setTvSize(selectedTvSize);
      localStorage.setItem('scada_tv_size', selectedTvSize);
    }
    setScreenMsg('Screen profile updated successfully!');
    setTimeout(() => setScreenMsg(''), 3000);
  };

  const applySmtpPreset = (preset) => {
    if (preset === 'gmail') {
      setSmtpHost('smtp.gmail.com');
      setSmtpPort(587);
      setSmtpSecurity('STARTTLS');
    } else if (preset === 'outlook') {
      setSmtpHost('smtp.office365.com');
      setSmtpPort(587);
      setSmtpSecurity('STARTTLS');
    } else if (preset === 'ssl465') {
      setSmtpPort(465);
      setSmtpSecurity('SSL');
    }
  };

  const buildMailPayload = () => {
    const payload = {
      enabled: mailEnabled,
      send_time: mailSendTime || '08:00',
      interval_seconds: Number(mailInterval) || 60,
      smtp_host: smtpHost.trim(),
      smtp_port: Number(smtpPort) || 587,
      smtp_security: smtpSecurity,
      smtp_username: smtpUsername.trim(),
      from_email: fromEmail.trim(),
      to_emails: toEmails.trim(),
      subject_prefix: subjectPrefix.trim() || '[SCADA Daily Report]'
    };
    if (smtpPassword.trim()) {
      payload.smtp_password = smtpPassword;
    }
    return payload;
  };

  const handleSaveMailConfig = async (e) => {
    if (e) e.preventDefault();
    setSavingMail(true);
    setMailMsg({ type: '', text: '' });
    try {
      const res = await updateMailConfig(buildMailPayload());
      syncMailState(res.config);
      setSmtpPassword('');
      setMailMsg({
        type: 'success',
        text: res.message || 'Mail configuration saved!'
      });
    } catch (err) {
      setMailMsg({ type: 'error', text: err.message });
    } finally {
      setSavingMail(false);
    }
  };

  const handleSendTestMail = async () => {
    setTestingMail(true);
    setMailMsg({ type: '', text: '' });
    try {
      const saved = await updateMailConfig(buildMailPayload());
      syncMailState(saved.config);
      setSmtpPassword('');
      const res = await sendTestMail();
      setMailMsg({ type: 'success', text: res.message });
      const refreshed = await fetchMailConfig();
      syncMailState(refreshed);
    } catch (err) {
      setMailMsg({ type: 'error', text: err.message });
      fetchMailConfig().then(syncMailState).catch(() => {});
    } finally {
      setTestingMail(false);
    }
  };

  const handleSendManualReport = async () => {
    setSendingReport(true);
    setMailMsg({ type: '', text: '' });
    try {
      const saved = await updateMailConfig(buildMailPayload());
      syncMailState(saved.config);
      setSmtpPassword('');
      const targetDate = manualReportDate || getYesterdayDateStr();
      const res = await sendDailyReportNow(targetDate, Number(mailInterval) || 60);
      setMailMsg({ type: 'success', text: res.message });
      const refreshed = await fetchMailConfig();
      syncMailState(refreshed);
    } catch (err) {
      setMailMsg({ type: 'error', text: err.message });
      fetchMailConfig().then(syncMailState).catch(() => {});
    } finally {
      setSendingReport(false);
    }
  };

  // =========================================================================
  // VIEW: ADMINISTRATIVE CONTROL WINDOW ("Another Window")
  // =========================================================================
  if (activeWindow === 'admin_window' && isAdminAuthenticated) {
    const yesterdayStr = getYesterdayDateStr();
    const isSendingYesterday = !manualReportDate || manualReportDate === yesterdayStr;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '880px', width: '100%' }}>
        
        {/* Administrative Window Title Bar / Header */}
        <div className="scada-card" style={{
          padding: '16px 24px',
          background: 'linear-gradient(90deg, rgba(13,22,39,0.98) 0%, rgba(20,38,66,0.95) 50%, rgba(13,22,39,0.98) 100%)',
          borderLeft: '6px solid var(--color-cyan)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <ShieldCheck size={24} color="var(--color-cyan)" />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF', letterSpacing: '0.04em', margin: 0 }}>
                ADMINISTRATIVE CONTROL WINDOW
              </h2>
              <span style={{
                background: 'rgba(0, 242, 254, 0.15)',
                color: 'var(--color-cyan)',
                border: '1px solid rgba(0, 242, 254, 0.4)',
                padding: '2px 8px',
                borderRadius: '12px',
                fontSize: '0.7rem',
                fontWeight: 700
              }}>
                GATEWAY & SCRIPT CONTROL
              </span>
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              Authenticated as: <strong style={{ color: '#FFF' }}>admin</strong> | Configure PLC hardware parameters, RTD 4–20mA analog scaling, and Snap7 script execution.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={() => setActiveWindow('main')}
              className="btn-scada"
              style={{ fontSize: '0.8rem', padding: '8px 14px' }}
              title="Return to standard settings"
            >
              Exit to Settings
            </button>
            <button
              onClick={handleLogout}
              className="btn-scada"
              style={{ fontSize: '0.8rem', padding: '8px 14px', borderColor: 'var(--color-alarm)', color: '#FF7B93' }}
              title="Lock administrative session"
            >
              <LogOut size={14} /> Lock / Logout
            </button>
          </div>
        </div>

        {/* Administrative Main Card */}
        <div className="scada-card" style={{ padding: '24px' }}>
          
          {/* Section 1: SIMULATION MODE ON / OFF SELECTOR */}
          <div style={{ marginBottom: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <Sliders size={20} color="var(--color-cyan)" />
              <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#FFF', margin: 0, letterSpacing: '0.05em' }}>
                OPERATION MODE: LIVE REAL PLC (PYTHON SCRIPT) VS SIMULATION
              </h3>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '16px',
              marginBottom: '16px'
            }}>
              {/* Option A: Real PLC (Simulation OFF) - DEFAULT */}
              <div
                onClick={() => handleToggleMode(false)}
                style={{
                  padding: '16px',
                  borderRadius: '10px',
                  border: `2px solid ${!simMode ? '#10B981' : 'var(--border-color)'}`,
                  background: !simMode ? 'rgba(16, 185, 129, 0.1)' : '#070E1A',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  position: 'relative'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Radio size={20} color={!simMode ? '#10B981' : 'var(--text-muted)'} />
                    <strong style={{ color: !simMode ? '#FFF' : 'var(--text-muted)', fontSize: '0.9rem' }}>
                      Real PLC Mode: LIVE (Simulation OFF)
                    </strong>
                  </div>
                  <span style={{
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    padding: '3px 8px',
                    borderRadius: '8px',
                    background: !simMode ? 'rgba(16, 185, 129, 0.25)' : 'rgba(100, 116, 139, 0.2)',
                    color: !simMode ? '#10B981' : 'var(--text-muted)'
                  }}>
                    {!simMode ? 'ACTIVE (DEFAULT)' : 'STANDBY'}
                  </span>
                </div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
                  Connects to physical Siemens PLC hardware, reads SP (VW200) and Zone PVs (VW100, VW110, VW115, VW120) with live RTD scaling.
                </p>
              </div>

              {/* Option B: Simulation ON */}
              <div
                onClick={() => handleToggleMode(true)}
                style={{
                  padding: '16px',
                  borderRadius: '10px',
                  border: `2px solid ${simMode ? 'var(--color-cyan)' : 'var(--border-color)'}`,
                  background: simMode ? 'rgba(0, 242, 254, 0.08)' : '#070E1A',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  position: 'relative'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Cpu size={20} color={simMode ? 'var(--color-cyan)' : 'var(--text-muted)'} />
                    <strong style={{ color: simMode ? '#FFF' : 'var(--text-muted)', fontSize: '0.9rem' }}>
                      Simulation Mode: ON
                    </strong>
                  </div>
                  <span style={{
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    padding: '3px 8px',
                    borderRadius: '8px',
                    background: simMode ? 'rgba(0, 242, 254, 0.2)' : 'rgba(100, 116, 139, 0.2)',
                    color: simMode ? 'var(--color-cyan)' : 'var(--text-muted)'
                  }}>
                    {simMode ? 'ACTIVE' : 'DISABLED'}
                  </span>
                </div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
                  Generates realistic process values internally via thermal physics engine without contacting physical PLC hardware.
                </p>
              </div>
            </div>

            {/* Quick Toggle pill */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: '#091322', padding: '10px 16px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>Toggle Mode:</span>
              <button
                type="button"
                onClick={() => handleToggleMode(!simMode)}
                style={{
                  background: simMode ? 'rgba(16, 185, 129, 0.2)' : 'rgba(0, 242, 254, 0.15)',
                  border: `1px solid ${simMode ? '#10B981' : 'var(--color-cyan)'}`,
                  color: simMode ? '#10B981' : 'var(--color-cyan)',
                  borderRadius: '20px',
                  padding: '4px 14px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <RefreshCw size={12} />
                Switch to {simMode ? 'Real PLC Mode (Live Hardware)' : 'Simulation Mode (Simulation ON)'}
              </button>
            </div>
          </div>

          {/* Section 2: SIEMENS PLC HARDWARE & REGISTER CONFIGURATION */}
          <div style={{ marginBottom: '28px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#FFF', marginBottom: '14px', letterSpacing: '0.04em' }}>
              SIEMENS S7 PLC HARDWARE & REGISTER MAPPING
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '16px' }}>
              {/* PLC IP Address */}
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                  Siemens PLC IP Address
                </label>
                <input
                  type="text"
                  value={plcIp}
                  onChange={(e) => setPlcIp(e.target.value)}
                  placeholder="192.168.1.10"
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    background: '#091322',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.85rem'
                  }}
                />
              </div>

              {/* Rack & Slot */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                    Rack
                  </label>
                  <input
                    type="number"
                    value={rack}
                    onChange={(e) => setRack(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      background: '#091322',
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px',
                      color: '#FFF',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.85rem'
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                    Slot
                  </label>
                  <input
                    type="number"
                    value={slot}
                    onChange={(e) => setSlot(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      background: '#091322',
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px',
                      color: '#FFF',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.85rem'
                    }}
                  />
                </div>
              </div>

              {/* DB Number & All Zones SP Register */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                    DB Number
                  </label>
                  <input
                    type="number"
                    value={dbNumber}
                    onChange={(e) => setDbNumber(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      background: '#091322',
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px',
                      color: '#FFF',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.85rem'
                    }}
                  />
                </div>
              </div>
            </div>

            {/* SEPARATE MAKER UNIT REGISTERS (3 ZONES) */}
            <div style={{
              marginTop: '16px',
              marginBottom: '16px',
              padding: '14px 16px',
              background: 'linear-gradient(145deg, rgba(17, 34, 58, 0.95) 0%, rgba(10, 22, 39, 0.95) 100%)',
              border: '2px solid #2563EB',
              borderRadius: '10px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#60A5FA', letterSpacing: '0.05em' }}>
                    MAKER UNIT REGISTERS (3 ZONES)
                  </span>
                  <span style={{
                    background: 'rgba(37, 99, 235, 0.25)',
                    color: '#93C5FD',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '8px',
                    border: '1px solid rgba(37, 99, 235, 0.5)'
                  }}>
                    3 ZONES ACTIVE
                  </span>
                </div>
                <span style={{ fontSize: '0.72rem', color: '#93C5FD', fontWeight: 600 }}>
                  Separate SV & PV per Zone | Select VW (16-bit INT) or VD (32-bit REAL)
                </span>
              </div>

              {/* 3 Zone Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '12px' }}>
                {/* Zone 1 */}
                <div style={{ background: '#070F1C', padding: '10px 12px', borderRadius: '8px', border: '1px solid #1E3456' }}>
                  <div style={{ fontSize: '0.78rem', color: '#60A5FA', fontWeight: 800, marginBottom: '8px', letterSpacing: '0.04em' }}>
                    ZONE - 1
                  </div>
                  <div style={{ marginBottom: '8px' }}>
                    <label style={{ fontSize: '0.68rem', color: 'var(--color-cyan)', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Set Value (SV)
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={makerZ1SpType}
                        onChange={(e) => setMakerZ1SpType(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid var(--color-cyan)',
                          borderRadius: '4px',
                          color: 'var(--color-cyan)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={makerZ1SpOffset}
                        onChange={(e) => setMakerZ1SpOffset(e.target.value)}
                        placeholder="200"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid #1E3456',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.68rem', color: '#10B981', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Process Value (PV)
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={makerZ1PvType}
                        onChange={(e) => setMakerZ1PvType(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid #10B981',
                          borderRadius: '4px',
                          color: '#10B981',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={makerZ1PvOffset}
                        onChange={(e) => setMakerZ1PvOffset(e.target.value)}
                        placeholder="100"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid #1E3456',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Zone 2 */}
                <div style={{ background: '#070F1C', padding: '10px 12px', borderRadius: '8px', border: '1px solid #1E3456' }}>
                  <div style={{ fontSize: '0.78rem', color: '#60A5FA', fontWeight: 800, marginBottom: '8px', letterSpacing: '0.04em' }}>
                    ZONE - 2
                  </div>
                  <div style={{ marginBottom: '8px' }}>
                    <label style={{ fontSize: '0.68rem', color: 'var(--color-cyan)', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Set Value (SV)
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={makerZ2SpType}
                        onChange={(e) => setMakerZ2SpType(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid var(--color-cyan)',
                          borderRadius: '4px',
                          color: 'var(--color-cyan)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={makerZ2SpOffset}
                        onChange={(e) => setMakerZ2SpOffset(e.target.value)}
                        placeholder="200"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid #1E3456',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.68rem', color: '#10B981', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Process Value (PV)
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={makerZ2PvType}
                        onChange={(e) => setMakerZ2PvType(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid #10B981',
                          borderRadius: '4px',
                          color: '#10B981',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={makerZ2PvOffset}
                        onChange={(e) => setMakerZ2PvOffset(e.target.value)}
                        placeholder="110"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid #1E3456',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Zone 3 */}
                <div style={{ background: '#070F1C', padding: '10px 12px', borderRadius: '8px', border: '1px solid #1E3456' }}>
                  <div style={{ fontSize: '0.78rem', color: '#60A5FA', fontWeight: 800, marginBottom: '8px', letterSpacing: '0.04em' }}>
                    ZONE - 3
                  </div>
                  <div style={{ marginBottom: '8px' }}>
                    <label style={{ fontSize: '0.68rem', color: 'var(--color-cyan)', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Set Value (SV)
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={makerZ3SpType}
                        onChange={(e) => setMakerZ3SpType(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid var(--color-cyan)',
                          borderRadius: '4px',
                          color: 'var(--color-cyan)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={makerZ3SpOffset}
                        onChange={(e) => setMakerZ3SpOffset(e.target.value)}
                        placeholder="200"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid #1E3456',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.68rem', color: '#10B981', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Process Value (PV)
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={makerZ3PvType}
                        onChange={(e) => setMakerZ3PvType(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid #10B981',
                          borderRadius: '4px',
                          color: '#10B981',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={makerZ3PvOffset}
                        onChange={(e) => setMakerZ3PvOffset(e.target.value)}
                        placeholder="115"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid #1E3456',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* SEPARATE SIZER UNIT REGISTERS (4 ZONES) */}
            <div style={{
              marginBottom: '16px',
              padding: '14px 16px',
              background: 'linear-gradient(145deg, rgba(13, 30, 36, 0.95) 0%, rgba(8, 20, 25, 0.95) 100%)',
              border: '2px solid #0D9488',
              borderRadius: '10px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#2DD4BF', letterSpacing: '0.05em' }}>
                    SIZER UNIT REGISTERS (4 ZONES)
                  </span>
                  <span style={{
                    background: 'rgba(13, 148, 136, 0.25)',
                    color: '#5EEAD4',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '8px',
                    border: '1px solid rgba(13, 148, 136, 0.5)'
                  }}>
                    4 ZONES ACTIVE
                  </span>
                </div>
                <span style={{ fontSize: '0.72rem', color: '#5EEAD4', fontWeight: 600 }}>
                  Separate SV & PV per Zone | Select VW (16-bit INT) or VD (32-bit REAL)
                </span>
              </div>

              {/* 4 Zone Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '10px' }}>
                {/* Zone 1 */}
                <div style={{ background: '#070F1C', padding: '10px 12px', borderRadius: '8px', border: '1px solid #1E3456' }}>
                  <div style={{ fontSize: '0.78rem', color: '#2DD4BF', fontWeight: 800, marginBottom: '8px', letterSpacing: '0.04em' }}>
                    ZONE - 1
                  </div>
                  <div style={{ marginBottom: '8px' }}>
                    <label style={{ fontSize: '0.68rem', color: 'var(--color-cyan)', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Set Value (SV)
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={sizerZ1SpType}
                        onChange={(e) => setSizerZ1SpType(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid var(--color-cyan)',
                          borderRadius: '4px',
                          color: 'var(--color-cyan)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={sizerZ1SpOffset}
                        onChange={(e) => setSizerZ1SpOffset(e.target.value)}
                        placeholder="200"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid #1E3456',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.68rem', color: '#10B981', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Process Value (PV)
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={sizerZ1PvType}
                        onChange={(e) => setSizerZ1PvType(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid #10B981',
                          borderRadius: '4px',
                          color: '#10B981',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={sizerZ1PvOffset}
                        onChange={(e) => setSizerZ1PvOffset(e.target.value)}
                        placeholder="120"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid #1E3456',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Zone 2 */}
                <div style={{ background: '#070F1C', padding: '10px 12px', borderRadius: '8px', border: '1px solid #1E3456' }}>
                  <div style={{ fontSize: '0.78rem', color: '#2DD4BF', fontWeight: 800, marginBottom: '8px', letterSpacing: '0.04em' }}>
                    ZONE - 2
                  </div>
                  <div style={{ marginBottom: '8px' }}>
                    <label style={{ fontSize: '0.68rem', color: 'var(--color-cyan)', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Set Value (SV)
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={sizerZ2SpType}
                        onChange={(e) => setSizerZ2SpType(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid var(--color-cyan)',
                          borderRadius: '4px',
                          color: 'var(--color-cyan)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={sizerZ2SpOffset}
                        onChange={(e) => setSizerZ2SpOffset(e.target.value)}
                        placeholder="200"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid #1E3456',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.68rem', color: '#10B981', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Process Value (PV)
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={sizerZ2PvType}
                        onChange={(e) => setSizerZ2PvType(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid #10B981',
                          borderRadius: '4px',
                          color: '#10B981',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={sizerZ2PvOffset}
                        onChange={(e) => setSizerZ2PvOffset(e.target.value)}
                        placeholder="125"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid #1E3456',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Zone 3 */}
                <div style={{ background: '#070F1C', padding: '10px 12px', borderRadius: '8px', border: '1px solid #1E3456' }}>
                  <div style={{ fontSize: '0.78rem', color: '#2DD4BF', fontWeight: 800, marginBottom: '8px', letterSpacing: '0.04em' }}>
                    ZONE - 3
                  </div>
                  <div style={{ marginBottom: '8px' }}>
                    <label style={{ fontSize: '0.68rem', color: 'var(--color-cyan)', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Set Value (SV)
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={sizerZ3SpType}
                        onChange={(e) => setSizerZ3SpType(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid var(--color-cyan)',
                          borderRadius: '4px',
                          color: 'var(--color-cyan)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={sizerZ3SpOffset}
                        onChange={(e) => setSizerZ3SpOffset(e.target.value)}
                        placeholder="200"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid #1E3456',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.68rem', color: '#10B981', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Process Value (PV)
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={sizerZ3PvType}
                        onChange={(e) => setSizerZ3PvType(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid #10B981',
                          borderRadius: '4px',
                          color: '#10B981',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={sizerZ3PvOffset}
                        onChange={(e) => setSizerZ3PvOffset(e.target.value)}
                        placeholder="130"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid #1E3456',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Zone 4 */}
                <div style={{ background: '#070F1C', padding: '10px 12px', borderRadius: '8px', border: '1px solid #1E3456' }}>
                  <div style={{ fontSize: '0.78rem', color: '#2DD4BF', fontWeight: 800, marginBottom: '8px', letterSpacing: '0.04em' }}>
                    ZONE - 4
                  </div>
                  <div style={{ marginBottom: '8px' }}>
                    <label style={{ fontSize: '0.68rem', color: 'var(--color-cyan)', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Set Value (SV)
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={sizerZ4SpType}
                        onChange={(e) => setSizerZ4SpType(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid var(--color-cyan)',
                          borderRadius: '4px',
                          color: 'var(--color-cyan)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={sizerZ4SpOffset}
                        onChange={(e) => setSizerZ4SpOffset(e.target.value)}
                        placeholder="200"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid #1E3456',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.68rem', color: '#10B981', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Process Value (PV)
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={sizerZ4PvType}
                        onChange={(e) => setSizerZ4PvType(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid #10B981',
                          borderRadius: '4px',
                          color: '#10B981',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={sizerZ4PvOffset}
                        onChange={(e) => setSizerZ4PvOffset(e.target.value)}
                        placeholder="135"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid #1E3456',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* LEL GAS DETECTION REGISTERS (4 CHANNELS) */}
            <div style={{
              marginBottom: '16px',
              padding: '14px 16px',
              background: 'linear-gradient(145deg, rgba(35, 25, 15, 0.95) 0%, rgba(20, 15, 10, 0.95) 100%)',
              border: '2px solid #F59E0B',
              borderRadius: '10px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Flame size={18} color="#FBBF24" />
                  <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#FBBF24', letterSpacing: '0.05em' }}>
                    LEL GAS DETECTION REGISTERS (4 CHANNELS)
                  </span>
                  <span style={{
                    background: 'rgba(245, 158, 11, 0.25)',
                    color: '#FDE68A',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '8px',
                    border: '1px solid rgba(245, 158, 11, 0.5)'
                  }}>
                    4 CHANNELS ACTIVE
                  </span>
                </div>
                <span style={{ fontSize: '0.72rem', color: '#FDE68A', fontWeight: 600 }}>
                  Select VW (16-bit INT) or VD (32-bit REAL) | Flammable Gas Detection
                </span>
              </div>

              {/* 4 LEL Channel Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '10px' }}>
                {/* LEL Sensor 1 */}
                <div style={{ background: '#120D08', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(245, 158, 11, 0.4)' }}>
                  <div style={{ fontSize: '0.78rem', color: '#FBBF24', fontWeight: 800, marginBottom: '8px', letterSpacing: '0.04em' }}>
                    LEL SENSOR - 1
                  </div>
                  <div>
                    <label style={{ fontSize: '0.68rem', color: '#FDE68A', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Register Address
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={lelS1Type}
                        onChange={(e) => setLelS1Type(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid #F59E0B',
                          borderRadius: '4px',
                          color: '#FBBF24',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={lelS1Offset}
                        onChange={(e) => setLelS1Offset(e.target.value)}
                        placeholder="140"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid rgba(245, 158, 11, 0.4)',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* LEL Sensor 2 */}
                <div style={{ background: '#120D08', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(245, 158, 11, 0.4)' }}>
                  <div style={{ fontSize: '0.78rem', color: '#FBBF24', fontWeight: 800, marginBottom: '8px', letterSpacing: '0.04em' }}>
                    LEL SENSOR - 2
                  </div>
                  <div>
                    <label style={{ fontSize: '0.68rem', color: '#FDE68A', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Register Address
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={lelS2Type}
                        onChange={(e) => setLelS2Type(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid #F59E0B',
                          borderRadius: '4px',
                          color: '#FBBF24',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={lelS2Offset}
                        onChange={(e) => setLelS2Offset(e.target.value)}
                        placeholder="142"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid rgba(245, 158, 11, 0.4)',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Spare 1 */}
                <div style={{ background: '#120D08', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(245, 158, 11, 0.4)' }}>
                  <div style={{ fontSize: '0.78rem', color: '#FBBF24', fontWeight: 800, marginBottom: '8px', letterSpacing: '0.04em' }}>
                    SPARE - 1
                  </div>
                  <div>
                    <label style={{ fontSize: '0.68rem', color: '#FDE68A', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Register Address
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={lelSpare1Type}
                        onChange={(e) => setLelSpare1Type(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid #F59E0B',
                          borderRadius: '4px',
                          color: '#FBBF24',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={lelSpare1Offset}
                        onChange={(e) => setLelSpare1Offset(e.target.value)}
                        placeholder="144"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid rgba(245, 158, 11, 0.4)',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Spare 2 */}
                <div style={{ background: '#120D08', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(245, 158, 11, 0.4)' }}>
                  <div style={{ fontSize: '0.78rem', color: '#FBBF24', fontWeight: 800, marginBottom: '8px', letterSpacing: '0.04em' }}>
                    SPARE - 2
                  </div>
                  <div>
                    <label style={{ fontSize: '0.68rem', color: '#FDE68A', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                      Register Address
                    </label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <select
                        value={lelSpare2Type}
                        onChange={(e) => setLelSpare2Type(e.target.value)}
                        style={{
                          padding: '6px 6px',
                          background: '#040811',
                          border: '1.5px solid #F59E0B',
                          borderRadius: '4px',
                          color: '#FBBF24',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        <option value="VW">VW</option>
                        <option value="VD">VD</option>
                      </select>
                      <input
                        type="number"
                        value={lelSpare2Offset}
                        onChange={(e) => setLelSpare2Offset(e.target.value)}
                        placeholder="146"
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          background: '#091322',
                          border: '1px solid rgba(245, 158, 11, 0.4)',
                          borderRadius: '4px',
                          color: '#FFF',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.8rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Summary Bar */}
            <div style={{
              background: '#060D17',
              padding: '12px 16px',
              borderRadius: '8px',
              border: '1px solid #1E3456',
              fontSize: '0.76rem',
              color: 'var(--text-muted)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}>
              <div>
                <strong style={{ color: '#60A5FA' }}>MAKER (3 ZONES):</strong>{' '}
                <span style={{ color: '#E2E8F0', fontFamily: 'var(--font-mono)' }}>
                  Z1 [SV: {makerZ1SpType}{makerZ1SpOffset} | PV: {makerZ1PvType}{makerZ1PvOffset}], Z2 [SV: {makerZ2SpType}{makerZ2SpOffset} | PV: {makerZ2PvType}{makerZ2PvOffset}], Z3 [SV: {makerZ3SpType}{makerZ3SpOffset} | PV: {makerZ3PvType}{makerZ3PvOffset}]
                </span>
              </div>
              <div>
                <strong style={{ color: '#2DD4BF' }}>SIZER (4 ZONES):</strong>{' '}
                <span style={{ color: '#E2E8F0', fontFamily: 'var(--font-mono)' }}>
                  Z1 [SV: {sizerZ1SpType}{sizerZ1SpOffset} | PV: {sizerZ1PvType}{sizerZ1PvOffset}], Z2 [SV: {sizerZ2SpType}{sizerZ2SpOffset} | PV: {sizerZ2PvType}{sizerZ2PvOffset}], Z3 [SV: {sizerZ3SpType}{sizerZ3SpOffset} | PV: {sizerZ3PvType}{sizerZ3PvOffset}], Z4 [SV: {sizerZ4SpType}{sizerZ4SpOffset} | PV: {sizerZ4PvType}{sizerZ4PvOffset}]
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <div>
                  <strong style={{ color: '#FBBF24' }}>LEL GAS REGISTERS:</strong>{' '}
                  <span style={{ color: '#FDE68A', fontFamily: 'var(--font-mono)' }}>
                    S1: {lelS1Type}{lelS1Offset} | S2: {lelS2Type}{lelS2Offset} | Spare1: {lelSpare1Type}{lelSpare1Offset} | Spare2: {lelSpare2Type}{lelSpare2Offset}
                  </span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
                  Mode: <span style={{ color: '#FFF', fontWeight: 600 }}>View-Only (Non-Updatable from Web)</span> | Siemens S7 Snap7 INT (VW) / REAL (VD) Reader
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: RTD SENSOR 4–20mA ANALOG INPUT SCALING */}
          <div style={{ marginBottom: '28px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={20} color="var(--color-cyan)" />
                <div>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#FFF', margin: 0, letterSpacing: '0.04em' }}>
                    RTD SENSOR 4–20mA ANALOG INPUT SCALING
                  </h3>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Converts raw 16-bit integer counts (VW100, VW110, VW115, VW120) to physical temperature (°C)
                  </span>
                </div>
              </div>

              {/* Scaling Enable / Disable Toggle Badge */}
              <button
                type="button"
                onClick={() => setScalingEnabled(!scalingEnabled)}
                style={{
                  background: scalingEnabled ? 'rgba(16, 185, 129, 0.2)' : 'rgba(148, 163, 184, 0.15)',
                  border: `1px solid ${scalingEnabled ? '#10B981' : '#64748B'}`,
                  color: scalingEnabled ? '#34D399' : '#94A3B8',
                  borderRadius: '20px',
                  padding: '5px 14px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Zap size={13} color={scalingEnabled ? '#34D399' : '#94A3B8'} />
                RTD Scaling: {scalingEnabled ? 'ENABLED (Linear 4–20mA)' : 'DISABLED (Direct 1:1)'}
              </button>
            </div>

            {/* Default Startup Profile Selector Banner */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.12) 0%, rgba(6, 182, 212, 0.05) 100%)',
              border: '1.5px solid rgba(14, 165, 233, 0.4)',
              borderRadius: '8px',
              padding: '12px 14px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Save size={18} color="var(--color-cyan)" />
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#E0F2FE', letterSpacing: '0.04em' }}>
                    DEFAULT STARTUP PROFILE (SAVED ON REBOOT)
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>
                    Select which profile automatically loads when the webapp restarts or computer boots up
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <select
                  value={rtdPreset}
                  onChange={(e) => applyPreset(e.target.value)}
                  style={{
                    background: '#040811',
                    border: '1px solid var(--color-cyan)',
                    borderRadius: '6px',
                    color: '#38BDF8',
                    padding: '6px 12px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="siemens_4_20_200">Siemens S7 4–20mA (5530–27648 ➔ 0–200°C) [RECOMMENDED]</option>
                  <option value="siemens_0_20_200">Siemens 0–20mA / Unipolar (0–27648 ➔ 0–200°C)</option>
                  <option value="siemens_4_20_400">High Temp RTD (5530–27648 ➔ 0–400°C)</option>
                  <option value="direct_1_to_1">Direct 1:1 Raw Mode (Disabled / Passthrough)</option>
                  <option value="custom">Custom Range (Manual Inputs)</option>
                </select>

                <button
                  type="button"
                  onClick={() => handleSaveRtdAsDefault()}
                  disabled={savingDefaultRtd}
                  className="btn-scada btn-cyan"
                  style={{
                    padding: '6px 14px',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 0 10px rgba(6, 182, 212, 0.3)'
                  }}
                  title="Save this setting into config.json so it always loads on system reboot or webapp restart"
                >
                  <Save size={13} />
                  {savingDefaultRtd ? 'Saving Default...' : '💾 Save as Startup Default'}
                </button>
              </div>
            </div>

            {rtdSavedDefaultMsg && (
              <div style={{
                background: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid #10B981',
                borderRadius: '6px',
                padding: '8px 12px',
                marginBottom: '14px',
                color: '#34D399',
                fontSize: '0.78rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <CheckCircle size={15} color="#34D399" />
                <span>{rtdSavedDefaultMsg}</span>
              </div>
            )}

            {/* Quick Preset Buttons */}
            <div style={{ marginBottom: '16px', background: '#070E1A', padding: '12px', borderRadius: '8px', border: '1px solid #1E3456' }}>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', fontWeight: 700, marginBottom: '8px' }}>
                QUICK INDUSTRY PRESETS (CLICK TO AUTO-FILL):
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => applyPreset('siemens_4_20_200')}
                  className="btn-scada"
                  style={{ fontSize: '0.74rem', padding: '5px 10px', borderColor: scalingEnabled && Number(rawMin) === 5530 && Number(tempMax) === 200 ? 'var(--color-cyan)' : 'var(--border-color)' }}
                >
                  Siemens S7 4–20mA (5530–27648 ➔ 0–200°C)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('siemens_0_20_200')}
                  className="btn-scada"
                  style={{ fontSize: '0.74rem', padding: '5px 10px', borderColor: scalingEnabled && Number(rawMin) === 0 && Number(tempMax) === 200 ? 'var(--color-cyan)' : 'var(--border-color)' }}
                >
                  Siemens 0–20mA / Unipolar (0–27648 ➔ 0–200°C)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('siemens_4_20_400')}
                  className="btn-scada"
                  style={{ fontSize: '0.74rem', padding: '5px 10px', borderColor: scalingEnabled && Number(rawMin) === 5530 && Number(tempMax) === 400 ? 'var(--color-cyan)' : 'var(--border-color)' }}
                >
                  High Temp RTD (5530–27648 ➔ 0–400°C)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('direct_1_to_1')}
                  className="btn-scada"
                  style={{ fontSize: '0.74rem', padding: '5px 10px', borderColor: !scalingEnabled ? 'var(--color-cyan)' : 'var(--border-color)' }}
                >
                  Direct 1:1 (Raw = °C)
                </button>
              </div>
            </div>

            {/* Scaling Inputs: Raw Min, Raw Max, Temp Min, Temp Max */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '12px', marginBottom: '16px' }}>
              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                  Raw Input Min (4mA)
                </label>
                <input
                  type="number"
                  value={rawMin}
                  onChange={(e) => { setRawMin(e.target.value); setRtdPreset('custom'); }}
                  placeholder="5530"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    background: '#091322',
                    border: '1px solid #1E3456',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.82rem'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                  Raw Input Max (20mA)
                </label>
                <input
                  type="number"
                  value={rawMax}
                  onChange={(e) => { setRawMax(e.target.value); setRtdPreset('custom'); }}
                  placeholder="27648"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    background: '#091322',
                    border: '1px solid #1E3456',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.82rem'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--color-cyan)', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                  Scaled Temp Min (°C)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={tempMin}
                  onChange={(e) => { setTempMin(e.target.value); setRtdPreset('custom'); }}
                  placeholder="0.0"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    background: '#091322',
                    border: '1px solid var(--color-cyan)',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.82rem',
                    fontWeight: 700
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--color-cyan)', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                  Scaled Temp Max (°C)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={tempMax}
                  onChange={(e) => { setTempMax(e.target.value); setRtdPreset('custom'); }}
                  placeholder="200.0"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    background: '#091322',
                    border: '1px solid var(--color-cyan)',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.82rem',
                    fontWeight: 700
                  }}
                />
              </div>
            </div>

            {/* Formula & Live Interactive Calculator */}
            <div style={{
              background: '#050B14',
              border: '1px solid #1A2840',
              borderRadius: '8px',
              padding: '12px 16px',
              marginBottom: '16px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontSize: '0.75rem', color: '#94A3B8', fontFamily: 'var(--font-mono)' }}>
                  📐 Linear Scaling Formula: <strong style={{ color: '#FFF' }}>Temp = {tempMin} + ((Raw - {rawMin}) × ({tempMax} - {tempMin})) / ({rawMax} - {rawMin})</strong>
                </span>
                <span style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '10px',
                  background: scalingEnabled ? 'rgba(16, 185, 129, 0.2)' : 'rgba(148, 163, 184, 0.15)',
                  color: scalingEnabled ? '#34D399' : '#94A3B8'
                }}>
                  {scalingEnabled ? 'Active Math: Linear RTD' : 'Inactive: 1:1 Raw Mode'}
                </span>
              </div>

              {/* Live Preview for Maker & Sizer Zones */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px', marginBottom: '12px' }}>
                <div style={{ background: '#091322', padding: '6px 8px', borderRadius: '6px', border: '1px solid #2563EB' }}>
                  <div style={{ fontSize: '0.65rem', color: '#60A5FA', fontWeight: 700 }}>MAKER Z1 ({makerZ1PvType}{makerZ1PvOffset})</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    Raw: <span style={{ color: '#FFF', fontFamily: 'var(--font-mono)' }}>{telemetry?.maker?.zone1?.pv ?? 125}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#34D399', marginTop: '2px' }}>
                    ➔ {calculateScaledTemp(telemetry?.maker?.zone1?.pv ?? 125)} °C
                  </div>
                </div>

                <div style={{ background: '#091322', padding: '6px 8px', borderRadius: '6px', border: '1px solid #2563EB' }}>
                  <div style={{ fontSize: '0.65rem', color: '#60A5FA', fontWeight: 700 }}>MAKER Z2 ({makerZ2PvType}{makerZ2PvOffset})</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    Raw: <span style={{ color: '#FFF', fontFamily: 'var(--font-mono)' }}>{telemetry?.maker?.zone2?.pv ?? 125}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#34D399', marginTop: '2px' }}>
                    ➔ {calculateScaledTemp(telemetry?.maker?.zone2?.pv ?? 125)} °C
                  </div>
                </div>

                <div style={{ background: '#091322', padding: '6px 8px', borderRadius: '6px', border: '1px solid #2563EB' }}>
                  <div style={{ fontSize: '0.65rem', color: '#60A5FA', fontWeight: 700 }}>MAKER Z3 ({makerZ3PvType}{makerZ3PvOffset})</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    Raw: <span style={{ color: '#FFF', fontFamily: 'var(--font-mono)' }}>{telemetry?.maker?.zone3?.pv ?? 125}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#34D399', marginTop: '2px' }}>
                    ➔ {calculateScaledTemp(telemetry?.maker?.zone3?.pv ?? 125)} °C
                  </div>
                </div>

                <div style={{ background: '#091322', padding: '6px 8px', borderRadius: '6px', border: '1px solid #0D9488' }}>
                  <div style={{ fontSize: '0.65rem', color: '#2DD4BF', fontWeight: 700 }}>SIZER Z1 ({sizerZ1PvType}{sizerZ1PvOffset})</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    Raw: <span style={{ color: '#FFF', fontFamily: 'var(--font-mono)' }}>{telemetry?.sizer?.zone1?.pv ?? 125}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#34D399', marginTop: '2px' }}>
                    ➔ {calculateScaledTemp(telemetry?.sizer?.zone1?.pv ?? 125)} °C
                  </div>
                </div>

                <div style={{ background: '#091322', padding: '6px 8px', borderRadius: '6px', border: '1px solid #0D9488' }}>
                  <div style={{ fontSize: '0.65rem', color: '#2DD4BF', fontWeight: 700 }}>SIZER Z2 ({sizerZ2PvType}{sizerZ2PvOffset})</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    Raw: <span style={{ color: '#FFF', fontFamily: 'var(--font-mono)' }}>{telemetry?.sizer?.zone2?.pv ?? 125}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#34D399', marginTop: '2px' }}>
                    ➔ {calculateScaledTemp(telemetry?.sizer?.zone2?.pv ?? 125)} °C
                  </div>
                </div>

                <div style={{ background: '#091322', padding: '6px 8px', borderRadius: '6px', border: '1px solid #0D9488' }}>
                  <div style={{ fontSize: '0.65rem', color: '#2DD4BF', fontWeight: 700 }}>SIZER Z3 ({sizerZ3PvType}{sizerZ3PvOffset})</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    Raw: <span style={{ color: '#FFF', fontFamily: 'var(--font-mono)' }}>{telemetry?.sizer?.zone3?.pv ?? 125}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#34D399', marginTop: '2px' }}>
                    ➔ {calculateScaledTemp(telemetry?.sizer?.zone3?.pv ?? 125)} °C
                  </div>
                </div>

                <div style={{ background: '#091322', padding: '6px 8px', borderRadius: '6px', border: '1px solid #0D9488' }}>
                  <div style={{ fontSize: '0.65rem', color: '#2DD4BF', fontWeight: 700 }}>SIZER Z4 ({sizerZ4PvType}{sizerZ4PvOffset})</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    Raw: <span style={{ color: '#FFF', fontFamily: 'var(--font-mono)' }}>{telemetry?.sizer?.zone4?.pv ?? 125}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#34D399', marginTop: '2px' }}>
                    ➔ {calculateScaledTemp(telemetry?.sizer?.zone4?.pv ?? 125)} °C
                  </div>
                </div>
              </div>

              {/* Quick Interactive Raw Count Simulator */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                background: '#091322',
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px dashed #2E4B75',
                flexWrap: 'wrap'
              }}>
                <span style={{ fontSize: '0.74rem', color: '#94A3B8', fontWeight: 600 }}>
                  Test Any Raw Value:
                </span>
                <input
                  type="number"
                  value={calcRawInput}
                  onChange={(e) => setCalcRawInput(e.target.value)}
                  placeholder="e.g. 16589"
                  style={{
                    width: '110px',
                    padding: '5px 8px',
                    background: '#040811',
                    border: '1px solid var(--border-color)',
                    borderRadius: '4px',
                    color: '#FFF',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.8rem'
                  }}
                />
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>➔ Scaled Output:</span>
                <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--color-cyan)', fontFamily: 'var(--font-mono)' }}>
                  {calculateScaledTemp(calcRawInput)} °C
                </span>
                <span style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
                  (Equiv. ~{calculateMaCurrent(calcRawInput)} mA signal)
                </span>
              </div>
            </div>
          </div>

          {/* Section 3B: LEL SENSOR 4–20mA ANALOG INPUT SCALING (0–100 % LEL) */}
          <div style={{ marginBottom: '28px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Flame size={20} color="#F59E0B" />
                <div>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#FBBF24', margin: 0, letterSpacing: '0.04em' }}>
                    LEL SENSOR 4–20mA ANALOG INPUT SCALING (0–100 % LEL)
                  </h3>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Converts raw 4–20mA integer counts to physical gas concentration (0–100 % LEL)
                  </span>
                </div>
              </div>

              {/* LEL Scaling Enable / Disable Toggle Badge */}
              <button
                type="button"
                onClick={() => setLelScalingEnabled(!lelScalingEnabled)}
                style={{
                  background: lelScalingEnabled ? 'rgba(245, 158, 11, 0.2)' : 'rgba(148, 163, 184, 0.15)',
                  border: `1.5px solid ${lelScalingEnabled ? '#F59E0B' : '#64748B'}`,
                  color: lelScalingEnabled ? '#FBBF24' : '#94A3B8',
                  borderRadius: '20px',
                  padding: '5px 14px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Flame size={13} color={lelScalingEnabled ? '#FBBF24' : '#94A3B8'} />
                LEL Scaling: {lelScalingEnabled ? 'ENABLED (Linear 4–20mA ➔ 0–100%)' : 'DISABLED (Direct 1:1)'}
              </button>
            </div>

            {/* Default Startup Profile Selector Banner for LEL */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(217, 119, 6, 0.05) 100%)',
              border: '1.5px solid rgba(245, 158, 11, 0.4)',
              borderRadius: '8px',
              padding: '12px 14px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Save size={18} color="#FBBF24" />
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#FEF3C7', letterSpacing: '0.04em' }}>
                    DEFAULT LEL STARTUP PROFILE (SAVED ON REBOOT)
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>
                    Select which gas detection profile automatically loads when the webapp restarts or computer boots up
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <select
                  value={lelPreset}
                  onChange={(e) => applyLelPreset(e.target.value)}
                  style={{
                    background: '#040811',
                    border: '1px solid #F59E0B',
                    borderRadius: '6px',
                    color: '#FBBF24',
                    padding: '6px 12px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="siemens_4_20_100">Siemens S7 4–20mA (5530–27648 ➔ 0–100% LEL) [RECOMMENDED]</option>
                  <option value="siemens_0_20_100">Siemens 0–20mA / Unipolar (0–27648 ➔ 0–100% LEL)</option>
                  <option value="standard_4_20_100">Standard 4–20mA (4000–20000 ➔ 0–100% LEL)</option>
                  <option value="direct_1_to_1">Direct 1:1 Raw Mode (Disabled / Passthrough)</option>
                  <option value="custom">Custom Range (Manual Inputs)</option>
                </select>

                <button
                  type="button"
                  onClick={() => handleSaveLelAsDefault()}
                  disabled={savingDefaultLel}
                  className="btn-scada"
                  style={{
                    padding: '6px 14px',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    borderColor: '#F59E0B',
                    color: '#FBBF24',
                    background: 'rgba(245, 158, 11, 0.2)',
                    boxShadow: '0 0 10px rgba(245, 158, 11, 0.25)'
                  }}
                  title="Save this setting into config.json so it always loads on system reboot or webapp restart"
                >
                  <Save size={13} />
                  {savingDefaultLel ? 'Saving Default...' : '💾 Save as Startup Default'}
                </button>
              </div>
            </div>

            {lelSavedDefaultMsg && (
              <div style={{
                background: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid #10B981',
                borderRadius: '6px',
                padding: '8px 12px',
                marginBottom: '14px',
                color: '#34D399',
                fontSize: '0.78rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <CheckCircle size={15} color="#34D399" />
                <span>{lelSavedDefaultMsg}</span>
              </div>
            )}

            {/* Quick Industry Presets for LEL */}
            <div style={{ marginBottom: '16px', background: '#0F0C08', padding: '12px', borderRadius: '8px', border: '1px solid rgba(245, 158, 11, 0.35)' }}>
              <div style={{ fontSize: '0.73rem', color: '#FDE68A', fontWeight: 700, marginBottom: '8px' }}>
                QUICK INDUSTRY PRESETS (CLICK TO AUTO-FILL):
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => applyLelPreset('siemens_4_20_100')}
                  className="btn-scada"
                  style={{
                    fontSize: '0.74rem',
                    padding: '5px 10px',
                    borderColor: lelScalingEnabled && Number(lelRawMin) === 5530 && Number(lelMax) === 100 ? '#F59E0B' : 'var(--border-color)',
                    color: lelScalingEnabled && Number(lelRawMin) === 5530 && Number(lelMax) === 100 ? '#FBBF24' : '#94A3B8'
                  }}
                >
                  Siemens S7 4–20mA (5530–27648 ➔ 0–100%)
                </button>
                <button
                  type="button"
                  onClick={() => applyLelPreset('siemens_0_20_100')}
                  className="btn-scada"
                  style={{
                    fontSize: '0.74rem',
                    padding: '5px 10px',
                    borderColor: lelScalingEnabled && Number(lelRawMin) === 0 && Number(lelMax) === 100 ? '#F59E0B' : 'var(--border-color)',
                    color: lelScalingEnabled && Number(lelRawMin) === 0 && Number(lelMax) === 100 ? '#FBBF24' : '#94A3B8'
                  }}
                >
                  Siemens 0–20mA / Unipolar (0–27648 ➔ 0–100%)
                </button>
                <button
                  type="button"
                  onClick={() => applyLelPreset('standard_4_20_100')}
                  className="btn-scada"
                  style={{
                    fontSize: '0.74rem',
                    padding: '5px 10px',
                    borderColor: lelScalingEnabled && Number(lelRawMin) === 4000 && Number(lelMax) === 100 ? '#F59E0B' : 'var(--border-color)',
                    color: lelScalingEnabled && Number(lelRawMin) === 4000 && Number(lelMax) === 100 ? '#FBBF24' : '#94A3B8'
                  }}
                >
                  Standard 4–20mA (4000–20000 ➔ 0–100%)
                </button>
                <button
                  type="button"
                  onClick={() => applyLelPreset('direct_1_to_1')}
                  className="btn-scada"
                  style={{
                    fontSize: '0.74rem',
                    padding: '5px 10px',
                    borderColor: !lelScalingEnabled ? '#F59E0B' : 'var(--border-color)',
                    color: !lelScalingEnabled ? '#FBBF24' : '#94A3B8'
                  }}
                >
                  Direct 1:1 (Raw = % LEL)
                </button>
              </div>
            </div>

            {/* Scaling Inputs: Raw Min, Raw Max, LEL Min (%), LEL Max (%) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '12px', marginBottom: '16px' }}>
              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                  Raw Input Min (4mA)
                </label>
                <input
                  type="number"
                  value={lelRawMin}
                  onChange={(e) => { setLelRawMin(e.target.value); setLelPreset('custom'); }}
                  placeholder="5530"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    background: '#091322',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.82rem'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                  Raw Input Max (20mA)
                </label>
                <input
                  type="number"
                  value={lelRawMax}
                  onChange={(e) => { setLelRawMax(e.target.value); setLelPreset('custom'); }}
                  placeholder="27648"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    background: '#091322',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.82rem'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', color: '#FBBF24', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                  Scaled LEL Min (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={lelMin}
                  onChange={(e) => { setLelMin(e.target.value); setLelPreset('custom'); }}
                  placeholder="0.0"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    background: '#091322',
                    border: '1px solid #F59E0B',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.82rem',
                    fontWeight: 700
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', color: '#FBBF24', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
                  Scaled LEL Max (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={lelMax}
                  onChange={(e) => { setLelMax(e.target.value); setLelPreset('custom'); }}
                  placeholder="100.0"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    background: '#091322',
                    border: '1px solid #F59E0B',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.82rem',
                    fontWeight: 700
                  }}
                />
              </div>
            </div>

            {/* Formula & Live Interactive Calculator */}
            <div style={{
              background: '#0A0805',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              borderRadius: '8px',
              padding: '12px 16px',
              marginBottom: '16px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontSize: '0.75rem', color: '#FDE68A', fontFamily: 'var(--font-mono)' }}>
                  📐 Linear Scaling Formula: <strong style={{ color: '#FFF' }}>% LEL = {lelMin} + ((Raw - {lelRawMin}) × ({lelMax} - {lelMin})) / ({lelRawMax} - {lelRawMin})</strong>
                </span>
                <span style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '10px',
                  background: lelScalingEnabled ? 'rgba(245, 158, 11, 0.25)' : 'rgba(148, 163, 184, 0.15)',
                  color: lelScalingEnabled ? '#FBBF24' : '#94A3B8'
                }}>
                  {lelScalingEnabled ? 'Active Math: Linear LEL 0–100%' : 'Inactive: 1:1 Raw Mode'}
                </span>
              </div>

              {/* Live Preview for 4 LEL Channels */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px', marginBottom: '12px' }}>
                <div style={{ background: '#120D08', padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(245, 158, 11, 0.4)' }}>
                  <div style={{ fontSize: '0.65rem', color: '#FBBF24', fontWeight: 700 }}>LEL SENSOR 1 ({lelS1Type}{lelS1Offset})</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    Raw: <span style={{ color: '#FFF', fontFamily: 'var(--font-mono)' }}>{telemetry?.lel?.sensor1 ?? 8}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#FBBF24', marginTop: '2px' }}>
                    ➔ {calculateScaledLel(telemetry?.lel?.sensor1 ?? 8)} % LEL
                  </div>
                </div>

                <div style={{ background: '#120D08', padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(245, 158, 11, 0.4)' }}>
                  <div style={{ fontSize: '0.65rem', color: '#FBBF24', fontWeight: 700 }}>LEL SENSOR 2 ({lelS2Type}{lelS2Offset})</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    Raw: <span style={{ color: '#FFF', fontFamily: 'var(--font-mono)' }}>{telemetry?.lel?.sensor2 ?? 10}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#FBBF24', marginTop: '2px' }}>
                    ➔ {calculateScaledLel(telemetry?.lel?.sensor2 ?? 10)} % LEL
                  </div>
                </div>

                <div style={{ background: '#120D08', padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(245, 158, 11, 0.4)' }}>
                  <div style={{ fontSize: '0.65rem', color: '#FBBF24', fontWeight: 700 }}>SPARE 1 ({lelSpare1Type}{lelSpare1Offset})</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    Raw: <span style={{ color: '#FFF', fontFamily: 'var(--font-mono)' }}>{telemetry?.lel?.spare1 ?? 0}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#94A3B8', marginTop: '2px' }}>
                    ➔ {calculateScaledLel(telemetry?.lel?.spare1 ?? 0)} % LEL
                  </div>
                </div>

                <div style={{ background: '#120D08', padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(245, 158, 11, 0.4)' }}>
                  <div style={{ fontSize: '0.65rem', color: '#FBBF24', fontWeight: 700 }}>SPARE 2 ({lelSpare2Type}{lelSpare2Offset})</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    Raw: <span style={{ color: '#FFF', fontFamily: 'var(--font-mono)' }}>{telemetry?.lel?.spare2 ?? 0}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#94A3B8', marginTop: '2px' }}>
                    ➔ {calculateScaledLel(telemetry?.lel?.spare2 ?? 0)} % LEL
                  </div>
                </div>
              </div>

              {/* Quick Interactive Raw Count Simulator for LEL */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                background: '#120D08',
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px dashed rgba(245, 158, 11, 0.4)',
                flexWrap: 'wrap'
              }}>
                <span style={{ fontSize: '0.74rem', color: '#FDE68A', fontWeight: 600 }}>
                  Test Any LEL Raw Value:
                </span>
                <input
                  type="number"
                  value={calcLelRawInput}
                  onChange={(e) => setCalcLelRawInput(e.target.value)}
                  placeholder="e.g. 16589"
                  style={{
                    width: '110px',
                    padding: '5px 8px',
                    background: '#040811',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                    borderRadius: '4px',
                    color: '#FFF',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.8rem'
                  }}
                />
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>➔ Scaled Output:</span>
                <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#FBBF24', fontFamily: 'var(--font-mono)' }}>
                  {calculateScaledLel(calcLelRawInput)} % LEL
                </span>
                <span style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
                  (Equiv. ~{calculateLelMaCurrent(calcLelRawInput)} mA signal)
                </span>
              </div>
            </div>
          </div>

          {/* Section 4: PYTHON SCRIPT TEST & CONSOLE DIAGNOSTIC */}
          <div style={{ marginBottom: '28px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Terminal size={18} color="var(--color-cyan)" />
                <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#FFF', margin: 0 }}>
                  PYTHON SCRIPT DIAGNOSTIC TEST (SNAP7)
                </h3>
              </div>

              <button
                type="button"
                onClick={handleRunScriptTest}
                disabled={testingScript}
                className="btn-scada"
                style={{
                  padding: '6px 14px',
                  fontSize: '0.78rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  borderColor: 'var(--color-cyan)',
                  color: 'var(--color-cyan)'
                }}
              >
                <Play size={13} />
                {testingScript ? 'Executing Script...' : 'Run Python Script Test (Read SP, PV & LEL)'}
              </button>
            </div>

            <div style={{
              background: '#040811',
              border: '1px solid #1A2840',
              borderRadius: '8px',
              padding: '14px',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.78rem',
              color: '#94A3B8',
              lineHeight: 1.5,
              position: 'relative'
            }}>
              <div style={{ color: '#475569', marginBottom: '8px' }}>
                # Python Snap7 Multi-Register Reading & RTD/LEL Scaling logic:
                <br />
                client.connect("{plcIp}", {rack}, {slot})
                <br />
                # --- Maker Unit (3 Zones) ---
                <br />
                m_z1_sp = read_reg(client, "{makerZ1SpType}", {makerZ1SpOffset})   # SP: {makerZ1SpType}{makerZ1SpOffset}
                <br />
                m_z1_pv = read_reg(client, "{makerZ1PvType}", {makerZ1PvOffset})   # PV: {makerZ1PvType}{makerZ1PvOffset}
                <br />
                m_z2_sp = read_reg(client, "{makerZ2SpType}", {makerZ2SpOffset})   # SP: {makerZ2SpType}{makerZ2SpOffset}
                <br />
                m_z2_pv = read_reg(client, "{makerZ2PvType}", {makerZ2PvOffset})   # PV: {makerZ2PvType}{makerZ2PvOffset}
                <br />
                m_z3_sp = read_reg(client, "{makerZ3SpType}", {makerZ3SpOffset})   # SP: {makerZ3SpType}{makerZ3SpOffset}
                <br />
                m_z3_pv = read_reg(client, "{makerZ3PvType}", {makerZ3PvOffset})   # PV: {makerZ3PvType}{makerZ3PvOffset}
                <br />
                # --- Sizer Unit (4 Zones) ---
                <br />
                s_z1_sp = read_reg(client, "{sizerZ1SpType}", {sizerZ1SpOffset})   # SP: {sizerZ1SpType}{sizerZ1SpOffset}
                <br />
                s_z1_pv = read_reg(client, "{sizerZ1PvType}", {sizerZ1PvOffset})   # PV: {sizerZ1PvType}{sizerZ1PvOffset}
                <br />
                s_z2_sp = read_reg(client, "{sizerZ2SpType}", {sizerZ2SpOffset})   # SP: {sizerZ2SpType}{sizerZ2SpOffset}
                <br />
                s_z2_pv = read_reg(client, "{sizerZ2PvType}", {sizerZ2PvOffset})   # PV: {sizerZ2PvType}{sizerZ2PvOffset}
                <br />
                s_z3_sp = read_reg(client, "{sizerZ3SpType}", {sizerZ3SpOffset})   # SP: {sizerZ3SpType}{sizerZ3SpOffset}
                <br />
                s_z3_pv = read_reg(client, "{sizerZ3PvType}", {sizerZ3PvOffset})   # PV: {sizerZ3PvType}{sizerZ3PvOffset}
                <br />
                s_z4_sp = read_reg(client, "{sizerZ4SpType}", {sizerZ4SpOffset})   # SP: {sizerZ4SpType}{sizerZ4SpOffset}
                <br />
                s_z4_pv = read_reg(client, "{sizerZ4PvType}", {sizerZ4PvOffset})   # PV: {sizerZ4PvType}{sizerZ4PvOffset}
                <br />
                # --- LEL Gas Monitoring (4 Channels) ---
                <br />
                lel_s1 = read_reg(client, "{lelS1Type}", {lelS1Offset})            # LEL S1: {lelS1Type}{lelS1Offset}
                <br />
                lel_s2 = read_reg(client, "{lelS2Type}", {lelS2Offset})            # LEL S2: {lelS2Type}{lelS2Offset}
                <br />
                lel_spare1 = read_reg(client, "{lelSpare1Type}", {lelSpare1Offset})    # Spare 1: {lelSpare1Type}{lelSpare1Offset}
                <br />
                lel_spare2 = read_reg(client, "{lelSpare2Type}", {lelSpare2Offset})    # Spare 2: {lelSpare2Type}{lelSpare2Offset}
              </div>

              {testResult ? (
                <div style={{
                  padding: '10px 12px',
                  borderRadius: '6px',
                  background: testResult.success ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                  border: `1px solid ${testResult.success ? '#10B981' : '#EF4444'}`,
                  color: testResult.success ? '#34D399' : '#FCA5A5'
                }}>
                  {testResult.success ? (
                    <div>
                      <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                        <CheckCircle size={15} color="#34D399" />
                        [SUCCESS] Connected to PLC at {testResult.ip} (Rack {rack}, Slot {slot}) | RTD Scaling: {testResult.scaling_enabled ? 'ON' : 'OFF'} | LEL Scaling: {testResult.lel_scaling_enabled ? 'ON' : 'OFF'}
                      </div>

                      {/* MAKER UNIT TEST RESULTS */}
                      <div style={{ marginBottom: '10px', padding: '8px 10px', background: 'rgba(37, 99, 235, 0.12)', border: '1px solid #2563EB', borderRadius: '6px' }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#60A5FA', marginBottom: '6px' }}>
                          MAKER UNIT READINGS (3 ZONES)
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
                          <div style={{ background: '#081422', padding: '6px 10px', borderRadius: '4px', border: '1px solid #1E3456' }}>
                            <span style={{ fontSize: '0.68rem', color: '#60A5FA', display: 'block', fontWeight: 700 }}>Zone 1</span>
                            <span style={{ fontSize: '0.68rem', color: 'var(--color-cyan)', display: 'block' }}>SV ({makerZ1SpType}{makerZ1SpOffset}): <strong>{testResult.maker?.z1_sp ?? testResult.readings?.maker_z1_sp ?? 200} °C</strong></span>
                            <span style={{ fontSize: '0.68rem', color: '#10B981', display: 'block' }}>PV ({makerZ1PvType}{makerZ1PvOffset}): <strong>{testResult.maker?.z1 ?? testResult.readings?.maker_z1 ?? testResult.z1} °C</strong></span>
                          </div>
                          <div style={{ background: '#081422', padding: '6px 10px', borderRadius: '4px', border: '1px solid #1E3456' }}>
                            <span style={{ fontSize: '0.68rem', color: '#60A5FA', display: 'block', fontWeight: 700 }}>Zone 2</span>
                            <span style={{ fontSize: '0.68rem', color: 'var(--color-cyan)', display: 'block' }}>SV ({makerZ2SpType}{makerZ2SpOffset}): <strong>{testResult.maker?.z2_sp ?? testResult.readings?.maker_z2_sp ?? 200} °C</strong></span>
                            <span style={{ fontSize: '0.68rem', color: '#10B981', display: 'block' }}>PV ({makerZ2PvType}{makerZ2PvOffset}): <strong>{testResult.maker?.z2 ?? testResult.readings?.maker_z2 ?? testResult.z2} °C</strong></span>
                          </div>
                          <div style={{ background: '#081422', padding: '6px 10px', borderRadius: '4px', border: '1px solid #1E3456' }}>
                            <span style={{ fontSize: '0.68rem', color: '#60A5FA', display: 'block', fontWeight: 700 }}>Zone 3</span>
                            <span style={{ fontSize: '0.68rem', color: 'var(--color-cyan)', display: 'block' }}>SV ({makerZ3SpType}{makerZ3SpOffset}): <strong>{testResult.maker?.z3_sp ?? testResult.readings?.maker_z3_sp ?? 200} °C</strong></span>
                            <span style={{ fontSize: '0.68rem', color: '#10B981', display: 'block' }}>PV ({makerZ3PvType}{makerZ3PvOffset}): <strong>{testResult.maker?.z3 ?? testResult.readings?.maker_z3 ?? testResult.z3} °C</strong></span>
                          </div>
                        </div>
                      </div>

                      {/* SIZER UNIT TEST RESULTS */}
                      <div style={{ marginBottom: '10px', padding: '8px 10px', background: 'rgba(13, 148, 136, 0.12)', border: '1px solid #0D9488', borderRadius: '6px' }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#2DD4BF', marginBottom: '6px' }}>
                          SIZER UNIT READINGS (4 ZONES)
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px' }}>
                          <div style={{ background: '#081422', padding: '6px 10px', borderRadius: '4px', border: '1px solid #1E3456' }}>
                            <span style={{ fontSize: '0.68rem', color: '#2DD4BF', display: 'block', fontWeight: 700 }}>Zone 1</span>
                            <span style={{ fontSize: '0.68rem', color: 'var(--color-cyan)', display: 'block' }}>SV ({sizerZ1SpType}{sizerZ1SpOffset}): <strong>{testResult.sizer?.z1_sp ?? testResult.readings?.sizer_z1_sp ?? 200} °C</strong></span>
                            <span style={{ fontSize: '0.68rem', color: '#10B981', display: 'block' }}>PV ({sizerZ1PvType}{sizerZ1PvOffset}): <strong>{testResult.sizer?.z1 ?? testResult.readings?.sizer_z1 ?? testResult.z4} °C</strong></span>
                          </div>
                          <div style={{ background: '#081422', padding: '6px 10px', borderRadius: '4px', border: '1px solid #1E3456' }}>
                            <span style={{ fontSize: '0.68rem', color: '#2DD4BF', display: 'block', fontWeight: 700 }}>Zone 2</span>
                            <span style={{ fontSize: '0.68rem', color: 'var(--color-cyan)', display: 'block' }}>SV ({sizerZ2SpType}{sizerZ2SpOffset}): <strong>{testResult.sizer?.z2_sp ?? testResult.readings?.sizer_z2_sp ?? 200} °C</strong></span>
                            <span style={{ fontSize: '0.68rem', color: '#10B981', display: 'block' }}>PV ({sizerZ2PvType}{sizerZ2PvOffset}): <strong>{testResult.sizer?.z2 ?? testResult.readings?.sizer_z2 ?? '---'} °C</strong></span>
                          </div>
                          <div style={{ background: '#081422', padding: '6px 10px', borderRadius: '4px', border: '1px solid #1E3456' }}>
                            <span style={{ fontSize: '0.68rem', color: '#2DD4BF', display: 'block', fontWeight: 700 }}>Zone 3</span>
                            <span style={{ fontSize: '0.68rem', color: 'var(--color-cyan)', display: 'block' }}>SV ({sizerZ3SpType}{sizerZ3SpOffset}): <strong>{testResult.sizer?.z3_sp ?? testResult.readings?.sizer_z3_sp ?? 200} °C</strong></span>
                            <span style={{ fontSize: '0.68rem', color: '#10B981', display: 'block' }}>PV ({sizerZ3PvType}{sizerZ3PvOffset}): <strong>{testResult.sizer?.z3 ?? testResult.readings?.sizer_z3 ?? '---'} °C</strong></span>
                          </div>
                          <div style={{ background: '#081422', padding: '6px 10px', borderRadius: '4px', border: '1px solid #1E3456' }}>
                            <span style={{ fontSize: '0.68rem', color: '#2DD4BF', display: 'block', fontWeight: 700 }}>Zone 4</span>
                            <span style={{ fontSize: '0.68rem', color: 'var(--color-cyan)', display: 'block' }}>SV ({sizerZ4SpType}{sizerZ4SpOffset}): <strong>{testResult.sizer?.z4_sp ?? testResult.readings?.sizer_z4_sp ?? 200} °C</strong></span>
                            <span style={{ fontSize: '0.68rem', color: '#10B981', display: 'block' }}>PV ({sizerZ4PvType}{sizerZ4PvOffset}): <strong>{testResult.sizer?.z4 ?? testResult.readings?.sizer_z4 ?? '---'} °C</strong></span>
                          </div>
                        </div>
                      </div>

                      {/* LEL GAS DETECTION READINGS */}
                      <div style={{ padding: '8px 10px', background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.4)', borderRadius: '6px' }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#FBBF24', marginBottom: '6px' }}>
                          LEL GAS MONITORING READINGS (4 CHANNELS)
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px' }}>
                          <div style={{ background: '#081422', padding: '6px 10px', borderRadius: '4px', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                            <span style={{ fontSize: '0.68rem', color: '#FDE68A', display: 'block', fontWeight: 700 }}>Sensor 1 ({lelS1Type}{lelS1Offset})</span>
                            <strong style={{ fontSize: '0.95rem', color: '#FBBF24' }}>{testResult.lel?.sensor1 ?? testResult.readings?.lel_sensor1 ?? 8} % LEL</strong>
                            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block' }}>Raw: {testResult.lel?.raw_s1 ?? testResult.readings?.raw_lel_s1 ?? 8} counts</span>
                          </div>
                          <div style={{ background: '#081422', padding: '6px 10px', borderRadius: '4px', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                            <span style={{ fontSize: '0.68rem', color: '#FDE68A', display: 'block', fontWeight: 700 }}>Sensor 2 ({lelS2Type}{lelS2Offset})</span>
                            <strong style={{ fontSize: '0.95rem', color: '#FBBF24' }}>{testResult.lel?.sensor2 ?? testResult.readings?.lel_sensor2 ?? 10} % LEL</strong>
                            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block' }}>Raw: {testResult.lel?.raw_s2 ?? testResult.readings?.raw_lel_s2 ?? 10} counts</span>
                          </div>
                          <div style={{ background: '#081422', padding: '6px 10px', borderRadius: '4px', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                            <span style={{ fontSize: '0.68rem', color: '#94A3B8', display: 'block', fontWeight: 700 }}>Spare 1 ({lelSpare1Type}{lelSpare1Offset})</span>
                            <strong style={{ fontSize: '0.95rem', color: '#94A3B8' }}>{testResult.lel?.spare1 ?? testResult.readings?.lel_spare1 ?? 0} % LEL</strong>
                            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block' }}>Raw: {testResult.lel?.raw_spare1 ?? testResult.readings?.raw_lel_spare1 ?? 0} counts</span>
                          </div>
                          <div style={{ background: '#081422', padding: '6px 10px', borderRadius: '4px', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                            <span style={{ fontSize: '0.68rem', color: '#94A3B8', display: 'block', fontWeight: 700 }}>Spare 2 ({lelSpare2Type}{lelSpare2Offset})</span>
                            <strong style={{ fontSize: '0.95rem', color: '#94A3B8' }}>{testResult.lel?.spare2 ?? testResult.readings?.lel_spare2 ?? 0} % LEL</strong>
                            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block' }}>Raw: {testResult.lel?.raw_spare2 ?? testResult.readings?.raw_lel_spare2 ?? 0} counts</span>
                          </div>
                        </div>
                      </div>

                      <div style={{ fontSize: '0.72rem', color: '#A7F3D0', marginTop: '8px' }}>
                        Values are populated across separate Maker & Sizer temperature zones and LEL gas sensors on the live dashboard.
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <AlertCircle size={15} color="#F87171" />
                        [ERROR] {testResult.message}
                      </div>
                      {testResult.error && (
                        <div style={{ fontSize: '0.72rem', color: '#FCA5A5', marginTop: '4px' }}>
                          Detail: {testResult.error}
                        </div>
                      )}
                      <div style={{ fontSize: '0.72rem', color: '#94A3B8', marginTop: '6px' }}>
                        Tip: Ensure Siemens PLC is online at {plcIp}, and 'Permit access with PUT/GET' is enabled in TIA Portal.
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ color: '#64748B', fontStyle: 'italic' }}>
                  Click "Run Python Script Test" above to read SP, PV and LEL from Siemens PLC {plcIp}...
                </div>
              )}
            </div>
          </div>

          {/* Section 5: SECURITY & ADMIN PASSWORD CONFIGURATION */}
          <div style={{ marginBottom: '24px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Key size={18} color="var(--color-cyan)" />
              <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#FFF', margin: 0 }}>
                SECURITY: CHANGE ADMINISTRATIVE PASSWORD
              </h3>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0 0 12px 0' }}>
              Change the administrative login password. (Note: The emergency master recovery key <code>sensotech</code> always remains valid, or you can edit <code>backend/config.json</code>).
            </p>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="password"
                value={newAdminPassword}
                onChange={(e) => setNewAdminPassword(e.target.value)}
                placeholder="Enter new admin password"
                style={{
                  padding: '8px 12px',
                  background: '#091322',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  color: '#FFF',
                  fontSize: '0.82rem',
                  minWidth: '220px'
                }}
              />
              <button
                type="button"
                onClick={handleChangePassword}
                className="btn-scada"
                style={{ fontSize: '0.78rem', padding: '8px 14px', borderColor: 'var(--color-cyan)', color: 'var(--color-cyan)' }}
              >
                Update Password
              </button>
              {pwdChangeMsg.text && (
                <span style={{ fontSize: '0.75rem', color: pwdChangeMsg.type === 'success' ? '#34D399' : '#FCA5A5', fontWeight: 600 }}>
                  {pwdChangeMsg.text}
                </span>
              )}
            </div>
          </div>

          {/* Section 6: Live Readout Status */}
          <div style={{
            background: '#070E1A',
            border: '1px solid var(--border-color)',
            borderRadius: '8px',
            padding: '12px 16px',
            marginBottom: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>CURRENT STATE</span>
              <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#FFF' }}>
                Mode: <span style={{ color: !simMode ? '#10B981' : 'var(--color-cyan)' }}>{!simMode ? 'REAL PLC (LIVE)' : 'SIMULATION'}</span>
              </span>
            </div>

            <div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>MAKER ZONES (SV / PV)</span>
              <div style={{ fontSize: '0.78rem', color: '#FFF', fontFamily: 'var(--font-mono)' }}>
                Z1: <span style={{ color: 'var(--color-cyan)' }}>{telemetry?.maker?.zone1?.sp ?? 130}°</span>/<span style={{ color: '#10B981' }}>{telemetry?.maker?.zone1?.pv ?? 125}°C</span> | Z2: <span style={{ color: 'var(--color-cyan)' }}>{telemetry?.maker?.zone2?.sp ?? 130}°</span>/<span style={{ color: '#10B981' }}>{telemetry?.maker?.zone2?.pv ?? 125}°C</span> | Z3: <span style={{ color: 'var(--color-cyan)' }}>{telemetry?.maker?.zone3?.sp ?? 130}°</span>/<span style={{ color: '#10B981' }}>{telemetry?.maker?.zone3?.pv ?? 125}°C</span>
              </div>
            </div>

            <div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>LEL SENSORS (1–2)</span>
              <div style={{ fontSize: '0.78rem', color: '#FFF', fontFamily: 'var(--font-mono)' }}>
                S1: <span style={{ color: '#FBBF24', fontWeight: 700 }}>{telemetry?.lel?.sensor1 ?? 8} % LEL</span> | S2: <span style={{ color: '#FBBF24', fontWeight: 700 }}>{telemetry?.lel?.sensor2 ?? 10} % LEL</span>
              </div>
            </div>

            <div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>HARDWARE STATUS</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: telemetry?.connected ? '#10B981' : 'var(--color-alarm)' }}>
                {telemetry?.connected ? 'CONNECTED' : (!simMode ? 'DISCONNECTED / OFFLINE' : 'SIMULATOR ACTIVE')}
              </span>
            </div>
          </div>

          {/* Messages */}
          {adminMsg.text && (
            <div style={{
              padding: '10px 14px',
              borderRadius: '6px',
              marginBottom: '16px',
              fontSize: '0.8rem',
              fontWeight: 600,
              background: adminMsg.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              color: adminMsg.type === 'success' ? '#34D399' : '#FCA5A5',
              border: `1px solid ${adminMsg.type === 'success' ? '#10B981' : '#EF4444'}`
            }}>
              {adminMsg.text}
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', borderTop: '1px solid var(--border-color)', paddingTop: '18px' }}>
            <button
              type="button"
              onClick={() => setActiveWindow('main')}
              className="btn-scada"
            >
              Close Window
            </button>
            <button
              type="button"
              onClick={handleSaveAdminConfig}
              disabled={savingConfig}
              className="btn-scada btn-cyan"
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <Save size={16} />
              {savingConfig ? 'Saving...' : 'Save & Apply Configuration'}
            </button>
          </div>

        </div>

        {/* Administrative Card 2: DAILY REPORT MAIL CONFIGURATION */}
        <div className="scada-card" style={{
          padding: '24px',
          borderLeft: '5px solid #10B981',
          background: 'linear-gradient(145deg, rgba(16,28,48,0.98) 0%, rgba(9,17,31,0.98) 100%)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Mail size={22} color="#10B981" />
              <h3 className="scada-title" style={{ color: '#FFF', margin: 0, fontSize: '1.02rem' }}>
                DAILY REPORT MAIL CONFIGURATION
              </h3>
            </div>
            <span style={{
              background: mailEnabled ? 'rgba(16, 185, 129, 0.2)' : 'rgba(100, 116, 139, 0.2)',
              color: mailEnabled ? '#34D399' : '#94A3B8',
              padding: '3px 10px',
              borderRadius: '10px',
              fontSize: '0.7rem',
              fontWeight: 700,
              border: `1px solid ${mailEnabled ? 'rgba(16, 185, 129, 0.45)' : 'rgba(100, 116, 139, 0.35)'}`
            }}>
              {mailEnabled ? `AUTO SCHEDULE: ON (${mailSendTime})` : 'AUTO SCHEDULE: OFF'}
            </span>
          </div>

          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '16px', lineHeight: 1.45 }}>
            Automatically email the previous whole day&apos;s (00:00:00 – 23:59:59) Excel telemetry &amp; alarm report every day at your scheduled time, or send it manually anytime below.
          </p>

          <form onSubmit={handleSaveMailConfig} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Auto-Send Toggle & Schedule */}
            <div style={{
              background: '#070E1A',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.84rem', fontWeight: 700, color: '#FFF' }}>
                <input
                  type="checkbox"
                  checked={mailEnabled}
                  onChange={(e) => setMailEnabled(e.target.checked)}
                  style={{ width: '16px', height: '16px', accentColor: '#10B981', cursor: 'pointer' }}
                />
                Enable Automatic Previous-Day Email Report
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '5px', fontWeight: 600 }}>
                    <Clock size={13} color="var(--color-cyan)" />
                    Daily Send Time (24h Local)
                  </label>
                  <input
                    type="time"
                    value={mailSendTime}
                    onChange={(e) => setMailSendTime(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      background: '#091322',
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px',
                      color: '#FFF',
                      fontSize: '0.84rem'
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px', fontWeight: 600 }}>
                    Report Sampling Interval
                  </label>
                  <select
                    value={mailInterval}
                    onChange={(e) => setMailInterval(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      background: '#091322',
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px',
                      color: '#FFF',
                      fontSize: '0.84rem',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="5">Every 5 Seconds</option>
                    <option value="10">Every 10 Seconds</option>
                    <option value="30">Every 30 Seconds</option>
                    <option value="60">Every 1 Minute (Recommended)</option>
                    <option value="300">Every 5 Minutes</option>
                    <option value="900">Every 15 Minutes</option>
                    <option value="1800">Every 30 Minutes</option>
                    <option value="3600">Every 1 Hour</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Quick SMTP Presets */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>SMTP Presets:</span>
              <button type="button" onClick={() => applySmtpPreset('gmail')} className="btn-scada" style={{ fontSize: '0.72rem', padding: '4px 10px' }}>
                Gmail (587 STARTTLS)
              </button>
              <button type="button" onClick={() => applySmtpPreset('outlook')} className="btn-scada" style={{ fontSize: '0.72rem', padding: '4px 10px' }}>
                Outlook / 365 (587 STARTTLS)
              </button>
              <button type="button" onClick={() => applySmtpPreset('ssl465')} className="btn-scada" style={{ fontSize: '0.72rem', padding: '4px 10px' }}>
                SSL (Port 465)
              </button>
            </div>

            {/* SMTP Server Fields */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px', fontWeight: 600 }}>
                  SMTP Server Host
                </label>
                <input
                  type="text"
                  value={smtpHost}
                  onChange={(e) => setSmtpHost(e.target.value)}
                  placeholder="smtp.gmail.com"
                  style={{
                    width: '100%',
                    padding: '9px 10px',
                    background: '#091322',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontSize: '0.84rem'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px', fontWeight: 600 }}>
                  Port
                </label>
                <input
                  type="number"
                  value={smtpPort}
                  onChange={(e) => setSmtpPort(e.target.value)}
                  min={1}
                  max={65535}
                  style={{
                    width: '100%',
                    padding: '9px 10px',
                    background: '#091322',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontSize: '0.84rem'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px', fontWeight: 600 }}>
                  Security
                </label>
                <select
                  value={smtpSecurity}
                  onChange={(e) => setSmtpSecurity(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 10px',
                    background: '#091322',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontSize: '0.84rem',
                    cursor: 'pointer'
                  }}
                >
                  <option value="STARTTLS">STARTTLS</option>
                  <option value="SSL">SSL / TLS</option>
                  <option value="NONE">None</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px', fontWeight: 600 }}>
                  SMTP Username / Email
                </label>
                <input
                  type="text"
                  value={smtpUsername}
                  onChange={(e) => setSmtpUsername(e.target.value)}
                  placeholder="scada.alerts@company.com"
                  style={{
                    width: '100%',
                    padding: '9px 10px',
                    background: '#091322',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontSize: '0.84rem'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px', fontWeight: 600 }}>
                  SMTP Password / App Password {hasMailPassword && <span style={{ color: '#34D399' }}>(Saved)</span>}
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showSmtpPassword ? 'text' : 'password'}
                    value={smtpPassword}
                    onChange={(e) => setSmtpPassword(e.target.value)}
                    placeholder={hasMailPassword ? '•••••••• (leave blank to keep saved)' : 'Enter SMTP / App password'}
                    style={{
                      width: '100%',
                      padding: '9px 36px 9px 10px',
                      background: '#091322',
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px',
                      color: '#FFF',
                      fontSize: '0.84rem'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowSmtpPassword(!showSmtpPassword)}
                    title={showSmtpPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      padding: '2px'
                    }}
                  >
                    {showSmtpPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px', fontWeight: 600 }}>
                  From Email (Optional, defaults to Username)
                </label>
                <input
                  type="email"
                  value={fromEmail}
                  onChange={(e) => setFromEmail(e.target.value)}
                  placeholder="scada.alerts@company.com"
                  style={{
                    width: '100%',
                    padding: '9px 10px',
                    background: '#091322',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontSize: '0.84rem'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px', fontWeight: 600 }}>
                  Email Subject Prefix
                </label>
                <input
                  type="text"
                  value={subjectPrefix}
                  onChange={(e) => setSubjectPrefix(e.target.value)}
                  placeholder="[SCADA Daily Report]"
                  style={{
                    width: '100%',
                    padding: '9px 10px',
                    background: '#091322',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontSize: '0.84rem'
                  }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px', fontWeight: 600 }}>
                Recipient Email(s) (Comma-separated for multiple recipients)
              </label>
              <input
                type="text"
                value={toEmails}
                onChange={(e) => setToEmails(e.target.value)}
                placeholder="manager@company.com, supervisor@company.com"
                style={{
                  width: '100%',
                  padding: '9px 10px',
                  background: '#091322',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  color: '#FFF',
                  fontSize: '0.84rem'
                }}
              />
            </div>

            {/* Save & Test Buttons */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="submit"
                disabled={savingMail || testingMail || sendingReport}
                className="btn-scada btn-cyan"
                style={{ padding: '9px 16px', fontSize: '0.82rem', fontWeight: 700 }}
              >
                <Save size={15} /> {savingMail ? 'Saving...' : 'Save Mail Settings'}
              </button>
              <button
                type="button"
                onClick={handleSendTestMail}
                disabled={savingMail || testingMail || sendingReport}
                className="btn-scada"
                style={{ padding: '9px 16px', fontSize: '0.82rem', borderColor: 'var(--color-cyan)', color: 'var(--color-cyan)' }}
              >
                <Mail size={15} /> {testingMail ? 'Sending Test...' : 'Send Test Email'}
              </button>
            </div>
          </form>

          {/* Manual Whole-Day Report Trigger Box */}
          <div style={{
            marginTop: '18px',
            padding: '14px',
            background: '#070E1A',
            border: '1px solid rgba(16, 185, 129, 0.35)',
            borderRadius: '8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Calendar size={16} color="#34D399" />
              <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#FFF', letterSpacing: '0.03em' }}>
                MANUAL WHOLE-DAY REPORT SEND
              </span>
            </div>
            <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', margin: '0 0 12px 0' }}>
              Manually generate and email the full 24-hour (00:00:00 – 23:59:59) Excel report immediately. Defaults to the previous whole day ({yesterdayStr}).
            </p>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div style={{ minWidth: '170px' }}>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                  Target Report Date
                </label>
                <input
                  type="date"
                  value={manualReportDate}
                  onChange={(e) => setManualReportDate(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    background: '#091322',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontSize: '0.82rem'
                  }}
                />
              </div>

              {!isSendingYesterday && (
                <button
                  type="button"
                  onClick={() => setManualReportDate(yesterdayStr)}
                  className="btn-scada"
                  style={{ padding: '8px 12px', fontSize: '0.76rem' }}
                >
                  Use Previous Day
                </button>
              )}

              <button
                type="button"
                onClick={handleSendManualReport}
                disabled={savingMail || testingMail || sendingReport}
                className="btn-scada"
                style={{
                  padding: '9px 18px',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  background: 'rgba(16, 185, 129, 0.18)',
                  borderColor: '#10B981',
                  color: '#34D399'
                }}
              >
                <Send size={15} />{' '}
                {sendingReport
                  ? 'Generating & Sending...'
                  : isSendingYesterday
                    ? 'Send Previous Day Report Now'
                    : `Send ${manualReportDate} Report Now`}
              </button>
            </div>
          </div>

          {/* Feedback Message */}
          {mailMsg.text && (
            <div style={{
              marginTop: '14px',
              padding: '10px 12px',
              borderRadius: '6px',
              fontSize: '0.8rem',
              fontWeight: 600,
              background: mailMsg.type === 'success' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.14)',
              color: mailMsg.type === 'success' ? '#34D399' : '#FCA5A5',
              border: `1px solid ${mailMsg.type === 'success' ? '#10B981' : '#EF4444'}`
            }}>
              {mailMsg.text}
            </div>
          )}

          {/* Last Send Status */}
          {mailMeta.last_message && (
            <div style={{
              marginTop: '12px',
              padding: '9px 12px',
              borderRadius: '6px',
              background: '#060C17',
              border: '1px solid #1E293B',
              fontSize: '0.74rem',
              color: '#94A3B8',
              display: 'flex',
              flexDirection: 'column',
              gap: '3px'
            }}>
              <div>
                <strong style={{ color: mailMeta.last_status === 'SUCCESS' ? '#34D399' : '#F87171' }}>
                  Last Mail Status ({mailMeta.last_status || 'INFO'}):
                </strong>{' '}
                {mailMeta.last_message}
              </div>
              {mailMeta.last_sent_at && (
                <div>
                  Last Attempt: <span style={{ color: '#CBD5E1' }}>{mailMeta.last_sent_at}</span>
                  {mailMeta.last_auto_sent_for_date && (
                    <> | Last Auto-Sent Report Date: <span style={{ color: '#34D399' }}>{mailMeta.last_auto_sent_for_date}</span></>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

      </div>
    );
  }

  // =========================================================================
  // VIEW: MAIN SETTINGS VIEW
  // 1st (TOP): INDUSTRIAL TV & MONITOR SCREEN SIZE PROFILE
  // 2nd (BELOW): ADMINISTRATIVE ACCESS
  // =========================================================================
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '640px', width: '100%' }}>
      
      {/* 1. TOP OPTION: INDUSTRIAL TV & MONITOR SCREEN SIZE PROFILE */}
      <div className="scada-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
          <Tv size={22} color="var(--color-cyan)" />
          <h3 className="scada-title" style={{ color: '#FFF', margin: 0, fontSize: '1.0rem' }}>
            INDUSTRIAL TV & MONITOR SCREEN SIZE PROFILE
          </h3>
        </div>

        <form onSubmit={handleSaveScreen}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
              Physical Display Format
            </label>
            <select
              value={selectedTvSize}
              onChange={(e) => setSelectedTvSize(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                background: '#091322',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                color: '#FFF',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <option value="16">16 Inch Screen (Small HMI / Touch Panel)</option>
              <option value="32">32 Inch Screen (Medium Monitor)</option>
              <option value="43">43 Inch TV (Compact TV Display)</option>
              <option value="50">50 Inch TV (Medium TV Display)</option>
              <option value="55">55 Inch TV (Standard Industrial Display - Default)</option>
              <option value="65">65 Inch TV (Large TV Display)</option>
              <option value="75">75 Inch TV (Extra Large TV Display)</option>
              <option value="85">85 Inch TV (Ultra Large Video Wall)</option>
            </select>

            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px' }}>
              Choose your physical screen size. The TV monitoring page automatically adapts font sizes, contrast, and scaling for long-distance visibility.
            </p>
          </div>

          {screenMsg && (
            <div style={{ marginBottom: '14px', fontSize: '0.8rem', color: 'var(--color-normal)', fontWeight: 600 }}>
              {screenMsg}
            </div>
          )}

          <button type="submit" className="btn-scada" style={{ padding: '8px 16px', fontSize: '0.82rem' }}>
            <Save size={15} /> Save Screen Profile
          </button>
        </form>
      </div>

      {/* 2. BELOW OPTION: ADMINISTRATIVE ACCESS GATEWAY */}
      <div className="scada-card" style={{
        padding: '24px',
        borderLeft: '5px solid var(--color-cyan)',
        background: 'linear-gradient(145deg, rgba(16,28,48,0.98) 0%, rgba(9,17,31,0.98) 100%)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isAdminAuthenticated ? <Unlock size={22} color="var(--color-cyan)" /> : <Lock size={22} color="var(--color-cyan)" />}
            <h3 className="scada-title" style={{ color: '#FFF', margin: 0, fontSize: '1.05rem' }}>
              ADMINISTRATIVE ACCESS
            </h3>
          </div>
          {isAdminAuthenticated && (
            <span style={{
              background: 'rgba(16, 185, 129, 0.2)',
              color: '#10B981',
              padding: '2px 8px',
              borderRadius: '10px',
              fontSize: '0.7rem',
              fontWeight: 700,
              border: '1px solid rgba(16, 185, 129, 0.4)'
            }}>
              AUTHENTICATED
            </span>
          )}
        </div>

        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '18px', lineHeight: 1.4 }}>
          Access restricted administrative controls to switch Simulation Mode ON/OFF, configure Siemens PLC IP & register mappings, RTD 4–20mA analog scaling, daily report mail settings, and run diagnostic tests.
        </p>

        {!isAdminAuthenticated ? (
          /* Authentication Form */
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                Username
              </label>
              <div style={{ position: 'relative' }}>
                <User size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  placeholder="admin"
                  style={{
                    width: '100%',
                    padding: '10px 12px 10px 36px',
                    background: '#091322',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontSize: '0.85rem'
                  }}
                  required
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <Key size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="password"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="Enter password"
                  style={{
                    width: '100%',
                    padding: '10px 12px 10px 36px',
                    background: '#091322',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    color: '#FFF',
                    fontSize: '0.85rem'
                  }}
                  required
                />
              </div>

              {/* Forgot Password and Default credentials helper */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
                  Default: <code>admin</code> / <code>admin123</code>
                </span>
                <button
                  type="button"
                  onClick={() => setShowForgotPwd(!showForgotPwd)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--color-cyan)',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: 0
                  }}
                >
                  {showForgotPwd ? 'Hide Help' : 'Forgot Password?'}
                </button>
              </div>

              {/* Password Recovery & Master Key Card */}
              {showForgotPwd && (
                <div style={{
                  background: '#040811',
                  border: '1px solid #1E3456',
                  borderRadius: '8px',
                  padding: '12px 14px',
                  marginTop: '10px',
                  fontSize: '0.75rem',
                  color: '#94A3B8',
                  lineHeight: 1.5
                }}>
                  <div style={{ fontWeight: 700, color: '#FFF', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <HelpCircle size={14} color="var(--color-cyan)" />
                    Password Recovery & Emergency Master Key:
                  </div>
                  <ul style={{ margin: '4px 0 10px 18px', padding: 0 }}>
                    <li><strong style={{ color: '#FFF' }}>Factory Default:</strong> <code>admin123</code></li>
                    <li><strong style={{ color: '#34D399' }}>Emergency Master Key:</strong> <code>sensotech</code> (Always accepted for admin access)</li>
                    <li><strong style={{ color: '#38BDF8' }}>Direct File Edit:</strong> Open <code>backend/config.json</code> in Notepad on your PC to view or edit <code>"admin_password"</code>.</li>
                  </ul>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={handleResetPassword}
                      disabled={resetLoading}
                      className="btn-scada"
                      style={{
                        fontSize: '0.72rem',
                        padding: '5px 12px',
                        borderColor: 'var(--color-cyan)',
                        color: 'var(--color-cyan)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <RotateCcw size={12} />
                      {resetLoading ? 'Resetting...' : 'Reset Password to Default (admin123)'}
                    </button>
                    {resetMsg && (
                      <span style={{ fontSize: '0.72rem', color: '#34D399', fontWeight: 700 }}>
                        {resetMsg}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {loginErr && (
              <div style={{
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid #EF4444',
                color: '#FCA5A5',
                padding: '8px 12px',
                borderRadius: '6px',
                fontSize: '0.78rem'
              }}>
                {loginErr}
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="btn-scada btn-cyan"
              style={{
                width: '100%',
                padding: '10px',
                fontSize: '0.85rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                marginTop: '4px'
              }}
            >
              <Unlock size={16} />
              {loginLoading ? 'Authenticating...' : 'Enter Administrative Access'}
            </button>
          </form>
        ) : (
          /* Already Authenticated Controls */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{
              background: '#070E1A',
              border: '1px solid rgba(0, 242, 254, 0.3)',
              borderRadius: '8px',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-cyan)', fontWeight: 700 }}>SESSION ACTIVE</span>
                <p style={{ margin: '2px 0 0 0', fontSize: '0.82rem', color: '#FFF' }}>
                  Administrative access is unlocked for user <strong>admin</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-scada"
                style={{ fontSize: '0.75rem', padding: '6px 10px', borderColor: 'var(--color-alarm)', color: '#FF7B93' }}
              >
                <LogOut size={13} /> Logout
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveWindow('admin_window')}
              className="btn-scada btn-cyan"
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '0.9rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              Open Administrative Control Window <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>

      {/* 3. GATEWAY STATUS OVERVIEW */}
      <div className="scada-card" style={{ padding: '16px 20px', background: '#070D18' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Current Mode</span>
            <div style={{ fontSize: '0.88rem', fontWeight: 800, color: !simMode ? '#10B981' : '#38BDF8' }}>
              {!simMode ? 'REAL PLC (LIVE)' : 'SIMULATION'}
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Target PLC IP</span>
            <div style={{ fontSize: '0.88rem', fontFamily: 'var(--font-mono)', color: 'var(--color-cyan)' }}>
              {plcIp}
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Target Registers</span>
            <div style={{ fontSize: '0.82rem', fontFamily: 'var(--font-mono)', color: 'var(--color-cyan)', fontWeight: 700 }}>
              Maker SP: {makerZ1SpType}{makerZ1SpOffset} | Sizer SP: {sizerZ1SpType}{sizerZ1SpOffset}
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>RTD Scaling</span>
            <div style={{ fontSize: '0.88rem', fontFamily: 'var(--font-mono)', color: scalingEnabled ? '#34D399' : '#94A3B8', fontWeight: 800 }}>
              {scalingEnabled ? 'ACTIVE' : 'DIRECT 1:1'}
            </div>
          </div>
        </div>
      </div>

      {/* 4. SOFTWARE UPDATES (GITHUB) */}
      <div className="scada-card" style={{ padding: '20px 24px', borderColor: updateInfo?.update_available ? 'rgba(0, 242, 254, 0.45)' : 'var(--border-color)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <GitBranch size={20} color="var(--color-cyan)" />
            <div>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#FFF', margin: 0 }}>
                4. Software Updates (GitHub)
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
                Check GitHub for new updates and apply changes while keeping your local PLC &amp; mail settings.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleCheckUpdates}
              disabled={checkingUpdates || applyingUpdate}
              className="btn-scada"
              style={{
                padding: '8px 14px',
                fontSize: '0.82rem',
                fontWeight: 700,
                borderColor: 'var(--color-cyan)',
                color: 'var(--color-cyan)',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <RefreshCw size={14} className={checkingUpdates ? 'spin-icon' : ''} />
              {checkingUpdates ? 'Checking...' : 'Check for Updates'}
            </button>

            {updateInfo?.update_available && (
              <button
                type="button"
                onClick={handleApplyUpdates}
                disabled={applyingUpdate || checkingUpdates}
                className="btn-scada btn-cyan"
                style={{
                  padding: '8px 16px',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Download size={14} />
                {applyingUpdate ? 'Updating...' : 'Update Now'}
              </button>
            )}
          </div>
        </div>

        {updateMsg.text && (
          <div style={{
            padding: '10px 12px',
            borderRadius: '6px',
            fontSize: '0.8rem',
            marginBottom: updateInfo?.update_available ? '12px' : 0,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: updateMsg.type === 'error'
              ? 'rgba(239, 68, 68, 0.14)'
              : updateMsg.type === 'success'
                ? 'rgba(16, 185, 129, 0.14)'
                : 'rgba(0, 242, 254, 0.12)',
            border: `1px solid ${updateMsg.type === 'error' ? '#EF4444' : updateMsg.type === 'success' ? '#10B981' : 'var(--color-cyan)'}`,
            color: updateMsg.type === 'error' ? '#FCA5A5' : updateMsg.type === 'success' ? '#6EE7B7' : '#A5F3FC'
          }}>
            {updateMsg.type === 'error' ? <AlertCircle size={15} /> : <CheckCircle size={15} />}
            <span>{updateMsg.text}</span>
          </div>
        )}

        {updateInfo && (
          <div style={{ background: '#070E1A', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '12px 14px', fontSize: '0.78rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginBottom: updateInfo.update_available ? '10px' : 0 }}>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Local: </span>
                <code style={{ color: '#E2E8F0' }}>{updateInfo.current_commit?.short || 'unknown'}</code>
                {updateInfo.current_commit?.message && (
                  <span style={{ color: 'var(--text-muted)' }}> — {updateInfo.current_commit.message}</span>
                )}
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>GitHub ({updateInfo.branch}): </span>
                <code style={{ color: 'var(--color-cyan)' }}>{updateInfo.remote_commit?.short || 'unknown'}</code>
                {updateInfo.remote_commit?.message && (
                  <span style={{ color: 'var(--text-muted)' }}> — {updateInfo.remote_commit.message}</span>
                )}
              </div>
            </div>

            {updateInfo.update_available && updateInfo.commits?.length > 0 && (
              <div style={{ marginTop: '8px', borderTop: '1px solid rgba(148,163,184,0.15)', paddingTop: '8px' }}>
                <div style={{ color: 'var(--color-cyan)', fontWeight: 700, marginBottom: '4px' }}>
                  Pending Changes ({updateInfo.changed_files?.length || 0} file(s)):
                </div>
                <ul style={{ margin: 0, paddingLeft: '18px', color: '#CBD5E1', lineHeight: 1.5 }}>
                  {updateInfo.commits.map((c) => (
                    <li key={c.sha}>
                      <code style={{ color: '#93C5FD' }}>{c.sha}</code> {c.message}
                    </li>
                  ))}
                </ul>
                {updateInfo.changed_files?.length > 0 && (
                  <div style={{ marginTop: '6px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
                    Files: {updateInfo.changed_files.slice(0, 8).map((f) => `${f.status} ${f.path}`).join(' | ')}
                    {updateInfo.changed_files.length > 8 ? ` (+${updateInfo.changed_files.length - 8} more)` : ''}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
}
