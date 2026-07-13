import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Play, RefreshCw } from 'lucide-react';
import { ErrorBoundary } from '../components/ErrorBoundary';

interface ConfigurationsProps {
  role: string;
  token: string;
}

export function Configurations({ role, token }: ConfigurationsProps) {
  // Config parameters state
  const [maxUploadSize, setMaxUploadSize] = useState('10');
  const [minApprovers, setMinApprovers] = useState('2');
  const [maxApprovers, setMaxApprovers] = useState('5');
  const [escalationDays, setEscalationDays] = useState('14');
  const [autoEscalationDays, setAutoEscalationDays] = useState('21');
  const [configSaveMsg, setConfigSaveMsg] = useState<{ type: 'success' | 'error', texts: string[] } | null>(null);

  // Heuristics and Notifications states
  const [subConfigTab, setSubConfigTab] = useState<'thresholds' | 'heuristics' | 'alerts' | 'crons'>('thresholds');
  const [heuristicRules, setHeuristicRules] = useState<any[]>([]);
  const [newRuleType, setNewRuleType] = useState('KEYWORD');
  const [newRulePattern, setNewRulePattern] = useState('');
  const [ruleMsg, setRuleMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Cron states
  const [cronStatus, setCronStatus] = useState<any>(null);
  const [cronLoading, setCronLoading] = useState(false);
  const [cronMsg, setCronMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Fetch configurations
  const fetchConfigurations = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/configurations', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        data.forEach((c: any) => {
          if (c.key === 'max_file_size_mb') {
            setMaxUploadSize(c.value);
          } else if (c.key === 'min_approvers') {
            setMinApprovers(c.value);
          } else if (c.key === 'max_approvers') {
            setMaxApprovers(c.value);
          } else if (c.key === 'approval_reminder_days') {
            setEscalationDays(c.value);
          } else if (c.key === 'approval_escalation_days') {
            setAutoEscalationDays(c.value);
          }
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch security rules
  const fetchHeuristicRules = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/heuristics', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setHeuristicRules(Array.isArray(data) ? data : []);
      } else {
        setHeuristicRules([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/documents/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch cron status
  const fetchCronStatus = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/cron/status', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setCronStatus(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Trigger manual cron run
  const handleTriggerCron = async (type: 'ingest' | 'retire') => {
    setCronLoading(true);
    setCronMsg(null);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/cron/${type}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.status === 'COMPLETED') {
          setCronMsg({
            type: 'success',
            text: `Cron run complete! Processed: ${data.processed}, Failed: ${data.failed}`
          });
        } else if (data.status === 'RUNNING') {
          setCronMsg({
            type: 'error',
            text: data.message || `Cron is already running.`
          });
        } else {
          setCronMsg({
            type: 'success',
            text: `Triggered successfully: ${JSON.stringify(data)}`
          });
        }
        fetchCronStatus();
      } else {
        const errData = await res.json();
        setCronMsg({ type: 'error', text: errData.detail || 'Failed to trigger cron.' });
      }
    } catch (err) {
      setCronMsg({ type: 'error', text: 'Network error occurred.' });
    } finally {
      setCronLoading(false);
    }
  };

  // Toggle LLM chunk refinement pass
  const handleToggleRefinement = async (enabled: boolean) => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/cron/refinement', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ enabled }),
      });
      if (res.ok) {
        fetchCronStatus();
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchConfigurations();
      fetchHeuristicRules();
      fetchNotifications();
      fetchCronStatus();
    }
  }, [token]);

  // Handle configuration updates
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigSaveMsg(null);

    const errors: string[] = [];
    const sizeVal = parseFloat(maxUploadSize);
    if (isNaN(sizeVal) || sizeVal <= 0.5) {
      errors.push('Max Upload File Size must be greater than 0.5 MB.');
    }

    const minApp = parseInt(minApprovers);
    if (isNaN(minApp) || minApp < 2 || minApp > 10) {
      errors.push('Minimum Approvers Requirement must be between 2 and 10.');
    }

    const maxApp = parseInt(maxApprovers);
    if (isNaN(maxApp) || maxApp < 2 || maxApp > 10) {
      errors.push('Maximum Approvers Allowed must be between 2 and 10.');
    }

    if (!isNaN(maxApp) && !isNaN(minApp) && maxApp >= 2 && maxApp <= 10 && minApp >= 2 && minApp <= 10) {
      if (maxApp <= minApp) {
        errors.push('Maximum Approvers Allowed must be greater than Minimum Approvers Requirement.');
      }
    }

    const remDays = parseInt(escalationDays);
    if (isNaN(remDays) || remDays < 1) {
      errors.push('Escalation Reminders Threshold must be at least 1 day.');
    }

    const escDays = parseInt(autoEscalationDays);
    if (isNaN(escDays) || escDays < 1) {
      errors.push('Auto-Escalation Threshold must be at least 1 day.');
    }

    if (!isNaN(escDays) && !isNaN(remDays) && escDays >= 1 && remDays >= 1) {
      if (escDays <= remDays) {
        errors.push('Auto-Escalation Threshold must be greater than Escalation Reminders Threshold.');
      }
    }

    if (errors.length > 0) {
      setConfigSaveMsg({
        type: 'error',
        texts: errors
      });
      return;
    }

    try {
      const updatePromises = [
        fetch(`http://127.0.0.1:8000/api/admin/configurations/max_file_size_mb`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ value: maxUploadSize }),
        }),
        fetch(`http://127.0.0.1:8000/api/admin/configurations/min_approvers`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ value: minApprovers }),
        }),
        fetch(`http://127.0.0.1:8000/api/admin/configurations/max_approvers`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ value: maxApprovers }),
        }),
        fetch(`http://127.0.0.1:8000/api/admin/configurations/approval_reminder_days`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ value: escalationDays }),
        }),
        fetch(`http://127.0.0.1:8000/api/admin/configurations/approval_escalation_days`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ value: autoEscalationDays }),
        }),
      ];
      
      const responses = await Promise.all(updatePromises);
      const serverErrors: string[] = [];

      for (const r of responses) {
        if (!r.ok) {
          const d = await r.json();
          if (d.detail) {
            serverErrors.push(d.detail);
          } else {
            serverErrors.push('Could not update configuration parameters.');
          }
        }
      }

      if (serverErrors.length > 0) {
        const uniqueErrors = Array.from(new Set(serverErrors));
        setConfigSaveMsg({
          type: 'error',
          texts: uniqueErrors
        });
        return;
      }
      
      setConfigSaveMsg({ type: 'success', texts: ['System configuration saved successfully.'] });
      fetchConfigurations();
    } catch (err: any) {
      setConfigSaveMsg({ type: 'error', texts: [err.message || 'Network error occurred.'] });
    }
  };

  // Create new security rule
  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setRuleMsg(null);
    if (!newRulePattern.trim()) {
      setRuleMsg({ type: 'error', text: 'Rule pattern cannot be empty.' });
      return;
    }
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/heuristics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ rule_type: newRuleType, pattern: newRulePattern }),
      });
      if (res.ok) {
        setRuleMsg({ type: 'success', text: 'Heuristic rule added successfully.' });
        setNewRulePattern('');
        fetchHeuristicRules();
      } else {
        const errData = await res.json();
        setRuleMsg({ type: 'error', text: errData.detail || 'Failed to add rule.' });
      }
    } catch (err) {
      setRuleMsg({ type: 'error', text: 'Network error occurred.' });
    }
  };

  // Update rule status (Active / Pending Review)
  const handleUpdateRuleStatus = async (id: number, status: string) => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/heuristics/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        fetchHeuristicRules();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Mark notification as read
  const handleMarkNotificationRead = async (id: number) => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/documents/notifications/${id}/read`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        fetchNotifications();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Configurations Sub-Tabs */}
      <div className="flex border-b border-border gap-6">
        <button
          type="button"
          onClick={() => setSubConfigTab('thresholds')}
          className={`pb-3 text-sm font-semibold transition-all cursor-pointer border-b-2 ${subConfigTab === 'thresholds' ? 'border-primary text-success' : 'border-transparent text-text-muted hover:text-text-gray'}`}
        >
          Threshold Parameters
        </button>
        <button
          type="button"
          onClick={() => setSubConfigTab('heuristics')}
          className={`pb-3 text-sm font-semibold transition-all cursor-pointer border-b-2 ${subConfigTab === 'heuristics' ? 'border-primary text-success' : 'border-transparent text-text-muted hover:text-text-gray'}`}
        >
          Security Heuristic Rules
        </button>
        <button
          type="button"
          onClick={() => setSubConfigTab('alerts')}
          className={`pb-3 text-sm font-semibold transition-all cursor-pointer border-b-2 flex items-center gap-2 ${subConfigTab === 'alerts' ? 'border-primary text-success' : 'border-transparent text-text-muted hover:text-text-gray'}`}
        >
          System Alerts
          {notifications.filter(n => !n.is_read).length > 0 && (
            <span className="bg-danger text-text-dark text-[10px] font-bold px-1.5 py-0.5 rounded-full animate-pulse">
              {notifications.filter(n => !n.is_read).length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setSubConfigTab('crons')}
          className={`pb-3 text-sm font-semibold transition-all cursor-pointer border-b-2 flex items-center gap-2 ${subConfigTab === 'crons' ? 'border-primary text-success' : 'border-transparent text-text-muted hover:text-text-gray'}`}
        >
          Cron Jobs
        </button>
      </div>

      {/* View 1: Thresholds Form */}
      {subConfigTab === 'thresholds' && (
        <form onSubmit={handleSaveConfig} className="bg-card-bg border border-border rounded-xl p-6 max-w-2xl space-y-6 animate-in fade-in duration-200">
          <div>
            <h3 className="text-lg font-bold text-text-dark">System Threshold Parameters</h3>
            <p className="text-xs text-text-muted mt-1">Configure parameters that govern ingestion and escalation thresholds.</p>
          </div>

          {configSaveMsg && (
            <div className={`p-3 rounded-lg border text-sm flex gap-2 items-start ${configSaveMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
              {configSaveMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" /> : <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />}
              <div className="flex-1">
                {configSaveMsg.texts.length > 1 ? (
                  <ul className="list-disc pl-4 space-y-1">
                    {configSaveMsg.texts.map((text, idx) => (
                      <li key={idx}>{text}</li>
                    ))}
                  </ul>
                ) : (
                  <span>{configSaveMsg.texts[0]}</span>
                )}
              </div>
            </div>
          )}

          <div className="space-y-4 font-sans">
            <div className="flex justify-between items-center py-3 border-b border-border gap-4">
              <div className="flex-1">
                <div className="font-medium text-text-gray">Max Upload File Size</div>
                <div className="text-xs text-text-muted">Restricts maximum document size allowed for ingestion</div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-input-solid border border-border rounded-lg overflow-hidden focus-within:border-primary">
                  <button
                    type="button"
                    onClick={() => setMaxUploadSize(Math.max(1, parseInt(maxUploadSize || '0') - 10).toString())}
                    className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-r border-border transition-all select-none cursor-pointer text-sm"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    value={maxUploadSize}
                    onChange={(e) => setMaxUploadSize(e.target.value)}
                    className="bg-transparent w-16 text-text-dark text-center outline-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield] font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setMaxUploadSize((parseInt(maxUploadSize || '0') + 10).toString())}
                    className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-l border-border transition-all select-none cursor-pointer text-sm"
                  >
                    +
                  </button>
                </div>
                <span className="text-xs text-text-muted w-10">MB</span>
              </div>
            </div>

            <div className="flex justify-between items-center py-3 border-b border-border gap-4">
              <div className="flex-1">
                <div className="font-medium text-text-gray">Minimum Approvers Requirement</div>
                <div className="text-xs text-text-muted">Minimum approvers required to authorize a document</div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-input-solid border border-border rounded-lg overflow-hidden focus-within:border-primary">
                  <button
                    type="button"
                    onClick={() => setMinApprovers(Math.max(1, parseInt(minApprovers || '0') - 1).toString())}
                    className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-r border-border transition-all select-none cursor-pointer text-sm"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    value={minApprovers}
                    onChange={(e) => setMinApprovers(e.target.value)}
                    className="bg-transparent w-16 text-text-dark text-center outline-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield] font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setMinApprovers((parseInt(minApprovers || '0') + 1).toString())}
                    className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-l border-border transition-all select-none cursor-pointer text-sm"
                  >
                    +
                  </button>
                </div>
                <span className="text-xs text-text-muted w-10">Users</span>
              </div>
            </div>

            <div className="flex justify-between items-center py-3 border-b border-border gap-4">
              <div className="flex-1">
                <div className="font-medium text-text-gray">Maximum Approvers Allowed</div>
                <div className="text-xs text-text-muted">Limit on selected approvers during ingestion setup</div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-input-solid border border-border rounded-lg overflow-hidden focus-within:border-primary">
                  <button
                    type="button"
                    onClick={() => setMaxApprovers(Math.max(1, parseInt(maxApprovers || '0') - 1).toString())}
                    className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-r border-border transition-all select-none cursor-pointer text-sm"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    value={maxApprovers}
                    onChange={(e) => setMaxApprovers(e.target.value)}
                    className="bg-transparent w-16 text-text-dark text-center outline-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield] font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setMaxApprovers((parseInt(maxApprovers || '0') + 1).toString())}
                    className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-l border-border transition-all select-none cursor-pointer text-sm"
                  >
                    +
                  </button>
                </div>
                <span className="text-xs text-text-muted w-10">Users</span>
              </div>
            </div>

            <div className="flex justify-between items-center py-3 border-b border-border gap-4">
              <div className="flex-1">
                <div className="font-medium text-text-gray">Escalation Reminders Threshold</div>
                <div className="text-xs text-text-muted">Days before sending pending document review reminders</div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-input-solid border border-border rounded-lg overflow-hidden focus-within:border-primary">
                  <button
                    type="button"
                    onClick={() => setEscalationDays(Math.max(1, parseInt(escalationDays || '0') - 1).toString())}
                    className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-r border-border transition-all select-none cursor-pointer text-sm"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    value={escalationDays}
                    onChange={(e) => setEscalationDays(e.target.value)}
                    className="bg-transparent w-16 text-text-dark text-center outline-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield] font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setEscalationDays((parseInt(escalationDays || '0') + 1).toString())}
                    className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-l border-border transition-all select-none cursor-pointer text-sm"
                  >
                    +
                  </button>
                </div>
                <span className="text-xs text-text-muted w-10">Days</span>
              </div>
            </div>

            <div className="flex justify-between items-center py-3 gap-4">
              <div className="flex-1">
                <div className="font-medium text-text-gray">Auto-Escalation Threshold</div>
                <div className="text-xs text-text-muted">Days before pending approval scales up to Reporting Manager</div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-input-solid border border-border rounded-lg overflow-hidden focus-within:border-primary">
                  <button
                    type="button"
                    onClick={() => setAutoEscalationDays(Math.max(1, parseInt(autoEscalationDays || '0') - 1).toString())}
                    className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-r border-border transition-all select-none cursor-pointer text-sm"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    value={autoEscalationDays}
                    onChange={(e) => setAutoEscalationDays(e.target.value)}
                    className="bg-transparent w-16 text-text-dark text-center outline-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield] font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setAutoEscalationDays((parseInt(autoEscalationDays || '0') + 1).toString())}
                    className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-l border-border transition-all select-none cursor-pointer text-sm"
                  >
                    +
                  </button>
                </div>
                <span className="text-xs text-text-muted w-10">Days</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex justify-end">
            <button
              type="submit"
              className="bg-primary hover:bg-primary-hover text-text-dark font-medium px-6 py-2 rounded-lg cursor-pointer transition-all active:scale-[0.98]"
            >
              Save Configurations
            </button>
          </div>
        </form>
      )}

      {/* View 2: Heuristics Manager */}
      {subConfigTab === 'heuristics' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Add New Rule Form */}
          <form onSubmit={handleCreateRule} className="bg-card-bg border border-border rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-text-dark uppercase tracking-wider">Add Security Heuristic Rule</h3>
            {ruleMsg && (
              <div className={`p-3 rounded-lg border text-xs flex gap-2 items-center ${ruleMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{ruleMsg.text}</span>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div className="space-y-1">
                <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Rule Type</label>
                <select
                  value={newRuleType}
                  onChange={(e) => setNewRuleType(e.target.value)}
                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm font-sans"
                >
                  <option value="KEYWORD">Keyword Match</option>
                  <option value="REGEX">Regular Expression (Regex)</option>
                  <option value="BASE64">Base64 Signature Check</option>
                </select>
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Pattern / Keyword</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newRulePattern}
                    onChange={(e) => setNewRulePattern(e.target.value)}
                    placeholder={newRuleType === 'REGEX' ? 'e.g. (?i)(?:union\\s+select)' : 'e.g. TEST_ATTACK_STRING'}
                    className="flex-1 bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                  />
                  <button
                    type="submit"
                    className="bg-primary hover:bg-primary-hover text-text-dark px-5 rounded-lg text-sm font-semibold transition-all cursor-pointer shrink-0"
                  >
                    Add Rule
                  </button>
                </div>
              </div>
            </div>
          </form>

          {/* Rules list */}
          <ErrorBoundary>
            <div className="bg-card-bg border border-border rounded-xl overflow-hidden">
              <div className="p-4 border-b border-border">
                <h3 className="text-sm font-bold text-text-dark uppercase tracking-wider">Active Security Heuristics</h3>
              </div>
              {heuristicRules.length === 0 ? (
                <div className="p-8 text-center text-text-muted text-sm">
                  No safety heuristic rules configured in the database.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-input-solid/60 border-b border-border text-text-muted font-medium text-xs">
                        <th className="p-4">Type</th>
                        <th className="p-4">Pattern</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850 text-text-gray">
                      {heuristicRules.map((rule) => (
                        <tr key={rule.id}>
                          <td className="p-4">
                            <span className={`font-mono text-xs px-2 py-0.5 rounded text-[10px] font-bold ${rule.rule_type === 'REGEX' ? 'bg-indigo-950 text-indigo-400' : rule.rule_type === 'BASE64' ? 'bg-amber-950 text-warning' : 'bg-teal-950 text-success'}`}>
                              {rule.rule_type}
                            </span>
                          </td>
                          <td className="font-mono text-xs break-all max-w-xs p-4">{rule.pattern}</td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${rule.status === 'ACTIVE' ? 'bg-success-light/60 text-success border border-success/30' : 'bg-danger-light/60 text-danger border border-danger/30'}`}>
                              {rule.status === 'ACTIVE' ? 'Active' : 'Pending Review'}
                            </span>
                          </td>
                          <td className="text-right p-4">
                            {rule.status === 'PENDING_REVIEW' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateRuleStatus(rule.id, 'ACTIVE')}
                                className="text-xs text-success hover:text-success bg-success-light/60 border border-success/30 hover:bg-primary px-3 py-1 rounded-lg cursor-pointer transition-all"
                              >
                                Approve
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </ErrorBoundary>
        </div>
      )}

      {/* View 3: Safety Alerts and System Notifications */}
      {subConfigTab === 'alerts' && (
        <div className="bg-card-bg border border-border rounded-xl overflow-hidden space-y-4 p-6 animate-in fade-in duration-200">
          <div>
            <h3 className="text-sm font-bold text-text-dark uppercase tracking-wider">Unresolved Safety Alerts</h3>
            <p className="text-xs text-text-muted mt-1">Automatic alert logs generated by the prompt security model feedback learning loop.</p>
          </div>
          
          {notifications.length === 0 ? (
            <div className="py-8 text-center text-text-muted text-sm border border-dashed border-border rounded-xl">
              No safety alerts or unresolved system notifications.
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-4 rounded-xl border flex items-start justify-between gap-4 transition-all ${notif.is_read ? 'bg-input-solid/40 border-border' : 'bg-danger-light/10 border-danger/30'}`}
                >
                  <div className="space-y-1">
                    <div className="text-sm text-text-gray">{notif.message}</div>
                    <div className="text-[10px] text-text-muted font-mono">
                      Logged: {new Date(notif.created_at).toLocaleString()}
                    </div>
                  </div>
                  {!notif.is_read && (
                    <button
                      type="button"
                      onClick={() => handleMarkNotificationRead(notif.id)}
                      className="text-[10px] bg-card-bg hover:bg-gray-100 border border-border hover:border-gray-400 text-text-muted hover:text-text-gray font-semibold px-2.5 py-1 rounded cursor-pointer transition-all shrink-0"
                    >
                      Dismiss Alert
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* View 4: Cron Monitoring and Controls */}
      {subConfigTab === 'crons' && (
        <div className="bg-card-bg border border-border rounded-xl p-6 space-y-6 animate-in fade-in duration-200">
          <div>
            <h3 className="text-lg font-bold text-text-dark">Cron Job Management</h3>
            <p className="text-xs text-text-muted mt-1">Monitor background ingestion and retirement cron tasks, configure LLM refinement, or trigger runs manually.</p>
          </div>

          {cronMsg && (
            <div className={`p-4 rounded-xl border text-sm flex gap-2 items-start ${cronMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
              {cronMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" /> : <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />}
              <span>{cronMsg.text}</span>
            </div>
          )}

          {/* LLM Refinement Toggle */}
          <div className="flex justify-between items-center py-4 border-b border-border">
            <div>
              <div className="font-semibold text-text-gray">LLM Chunk Boundary Refinement Pass</div>
              <div className="text-xs text-text-muted font-sans">If enabled, runs an additional LLM verification pass during chunking to prevent broken sentences.</div>
            </div>
            <button
              onClick={() => handleToggleRefinement(!cronStatus?.enable_llm_chunk_refinement)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${cronStatus?.enable_llm_chunk_refinement ? 'bg-success' : 'bg-border'}`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-text-dark shadow ring-0 transition duration-200 ease-in-out ${cronStatus?.enable_llm_chunk_refinement ? 'translate-x-5' : 'translate-x-0'}`}
              />
            </button>
          </div>

          {/* Cron Jobs List */}
          <div className="space-y-4">
            <div className="flex justify-between items-center p-4 border border-border rounded-xl bg-input-solid/20">
              <div className="space-y-1">
                <div className="font-semibold text-text-gray">Document Ingestion Cron (APPROVED → INGESTED)</div>
                <div className="text-xs text-text-muted flex gap-4 font-sans">
                  <span>Status: <strong className={cronStatus?.ingestion?.status === 'RUNNING' ? 'text-success animate-pulse' : 'text-text-muted'}>{cronStatus?.ingestion?.status || 'UNKNOWN'}</strong></span>
                  <span>Last Run: <strong>{!cronStatus?.ingestion?.last_run || cronStatus.ingestion.last_run === 'Never' ? 'Never' : new Date(cronStatus.ingestion.last_run).toLocaleString()}</strong></span>
                </div>
              </div>
              <button
                type="button"
                disabled={cronLoading || cronStatus?.ingestion?.status === 'RUNNING'}
                onClick={() => handleTriggerCron('ingest')}
                className="flex items-center gap-2 bg-success text-text-dark font-semibold px-4 py-2 rounded-lg cursor-pointer hover:bg-success/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                {cronLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                Run Ingest
              </button>
            </div>

            <div className="flex justify-between items-center p-4 border border-border rounded-xl bg-input-solid/20">
              <div className="space-y-1">
                <div className="font-semibold text-text-gray">Document Retirement Cron (RETIRED → REMOVED)</div>
                <div className="text-xs text-text-muted flex gap-4 font-sans">
                  <span>Status: <strong className={cronStatus?.retirement?.status === 'RUNNING' ? 'text-success animate-pulse' : 'text-text-muted'}>{cronStatus?.retirement?.status || 'UNKNOWN'}</strong></span>
                  <span>Last Run: <strong>{!cronStatus?.retirement?.last_run || cronStatus.retirement.last_run === 'Never' ? 'Never' : new Date(cronStatus.retirement.last_run).toLocaleString()}</strong></span>
                </div>
              </div>
              <button
                type="button"
                disabled={cronLoading || cronStatus?.retirement?.status === 'RUNNING'}
                onClick={() => handleTriggerCron('retire')}
                className="flex items-center gap-2 bg-danger text-text-dark font-semibold px-4 py-2 rounded-lg cursor-pointer hover:bg-danger/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                {cronLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                Run Retire
              </button>
            </div>
          </div>

          <button
            onClick={fetchCronStatus}
            className="flex items-center gap-2 bg-card-bg border border-border hover:bg-gray-100 text-text-gray font-medium px-4 py-2 rounded-lg cursor-pointer transition-all text-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh Cron Status
          </button>
        </div>
      )}
    </div>
  );
}
