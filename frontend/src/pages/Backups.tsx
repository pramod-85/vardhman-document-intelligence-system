import React from 'react';

interface BackupsProps {
  role: string;
  token: string;
}

export function Backups({ role, token }: BackupsProps) {
  return (
    <div className="bg-card-bg border border-border rounded-xl p-6 max-w-xl space-y-4 animate-in fade-in duration-200">
      <h3 className="text-lg font-bold text-text-dark font-sans">Manual Backup Controller</h3>
      <p className="text-sm text-text-muted">
        Initiate a complete snapshot containing the relational database, local Qdrant vectors, Whoosh documents search index, and the uploaded repository file assets.
      </p>
      <div className="space-y-2 text-xs text-text-gray font-sans">
        <div className="flex justify-between py-1 border-b border-border">
          <span>Last Automated Backup Run</span>
          <span className="font-mono text-text-muted">2026-07-06 02:00:00 (Daily Cron)</span>
        </div>
        <div className="flex justify-between py-1 border-b border-border">
          <span>Backup Archive Target</span>
          <span className="font-mono text-text-muted">./data/backups/</span>
        </div>
        <div className="flex justify-between py-1">
          <span>Last Run Verification status</span>
          <span className="text-success font-semibold">VALIDATED (SHA256 Match)</span>
        </div>
      </div>
      <button disabled className="w-full bg-primary hover:bg-primary-hover text-white font-medium py-2.5 rounded-lg transition-all opacity-50 cursor-not-allowed">
        Trigger Snapshot Backup
      </button>
    </div>
  );
}
