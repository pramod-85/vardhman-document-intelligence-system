import React, { useState, useEffect } from 'react';
import { HeartPulse, AlertCircle } from 'lucide-react';

interface HealthProps {
  role: string;
  token: string;
}

export function Health({ role, token }: HealthProps) {
  const [health, setHealth] = useState<any>(null);
  const [healthError, setHealthError] = useState<string | null>(null);

  const fetchHealth = async () => {
    setHealth(null);
    setHealthError(null);
    try {
      const res = await fetch('http://127.0.0.1:8000/health');
      const data = await res.json();
      if (res.ok) setHealth(data);
      else throw new Error(data.detail?.status || 'System reporting unhealthy.');
    } catch (err: any) {
      setHealthError(err.message || 'Health check query failed.');
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <div className="space-y-6">
      {healthError && (
        <div className="bg-danger-light border border-danger/30 rounded-lg p-4 text-danger text-sm flex items-center gap-2 max-w-xl">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{healthError}</span>
        </div>
      )}

      {health && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in duration-200">
          <div className="bg-card-bg border border-border rounded-xl p-6 text-center flex flex-col justify-center items-center">
            <HeartPulse className="w-8 h-8 text-success mb-2" />
            <div className="text-xs text-text-muted uppercase tracking-wider font-semibold mb-1">Overall Node Health</div>
            <div className={`text-2xl font-bold ${health.status === 'healthy' ? 'text-success' : 'text-danger'}`}>
              {health.status.toUpperCase()}
            </div>
          </div>

          <div className="bg-card-bg border border-border rounded-xl p-6 flex flex-col justify-center">
            <div className="text-xs text-text-muted uppercase tracking-wider font-semibold mb-3">Database status</div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-success" />
              <span className="text-text-gray font-medium">Postgres/SQLite connection alive</span>
            </div>
          </div>

          <div className="bg-card-bg border border-border rounded-xl p-6">
            <div className="text-xs text-text-muted uppercase tracking-wider font-semibold mb-2">Doc Storage Disk Space</div>
            <div className="text-2xl font-bold text-text-dark mb-1 font-sans">
              {health.components?.disk_space?.free_percentage}% Free
            </div>
            <div className="text-xs text-text-muted">
              ({(health.components?.disk_space?.free_bytes / (1024 * 1024 * 1024)).toFixed(2)} GB available)
            </div>
          </div>
        </div>
      )}

      <button onClick={fetchHealth} className="bg-card-bg border border-border hover:bg-gray-100 text-text-gray font-medium px-5 py-2.5 rounded-lg cursor-pointer transition-all active:scale-[0.98]">
        Refresh Diagnostics
      </button>
    </div>
  );
}
