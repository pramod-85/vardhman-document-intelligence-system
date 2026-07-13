import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FileText, CheckCircle2, XCircle, Clock } from 'lucide-react';

interface DocumentDetailsProps {
  role: string;
  token: string;
}

export function DocumentDetails({ role, token }: DocumentDetailsProps) {
  const { document_id } = useParams();
  const [docDetails, setDocDetails] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchDocumentDetails = async () => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/documents/${document_id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setDocDetails(data);
      } else {
        setErrorMsg(data.detail || 'Failed to retrieve document details.');
      }
    } catch (err) {
      setErrorMsg('Network error occurred while fetching details.');
    }
  };

  useEffect(() => {
    if (token && document_id) {
      fetchDocumentDetails();
    }
  }, [token, document_id]);

  if (errorMsg) {
    return (
      <div className="bg-card-bg border border-border rounded-xl p-6 text-center max-w-2xl mx-auto space-y-4 animate-in fade-in duration-200">
        <XCircle className="w-12 h-12 text-danger mx-auto" />
        <h3 className="text-base font-bold text-text-dark font-sans">Error</h3>
        <p className="text-xs text-text-muted">{errorMsg}</p>
        <Link
          to="/document/list"
          className="bg-primary hover:bg-primary-hover text-text-dark font-semibold px-4 py-2 rounded-lg text-xs transition-all inline-block"
        >
          Back to List
        </Link>
      </div>
    );
  }

  if (!docDetails) {
    return (
      <div className="text-center text-text-muted py-12 font-sans">
        Loading document details...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl animate-in fade-in duration-200">
      {/* Header and Back Link */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-text-dark font-sans flex items-center gap-2">
            <FileText className="w-5 h-5 text-text-muted" />
            Document Information
          </h2>
          <p className="text-xs text-text-muted mt-1">Review the meta data, approval status, and AI-generated summary.</p>
        </div>
        <Link
          to="/document/list"
          className="bg-input-solid border border-border hover:bg-card-bg text-text-gray font-semibold px-4 py-2 rounded-lg text-xs transition-all cursor-pointer inline-block"
        >
          ← Back to List
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-sans">
        {/* Main Details Panel */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-card-bg border border-border rounded-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-base font-bold text-text-dark leading-snug break-all">{docDetails.title}</h3>
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase shrink-0 ${
                docDetails.status === 'APPROVED'
                  ? 'bg-success-light/60 text-success border border-success/30'
                  : docDetails.status === 'REJECTED'
                  ? 'bg-danger-light/60 text-danger border border-danger/30'
                  : 'bg-warning-light text-warning border border-warning/30'
              }`}>
                {docDetails.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs border-y border-border py-3">
              <div>
                <span className="text-text-muted block font-medium">Uploaded By</span>
                <span className="text-text-dark font-semibold mt-0.5 block">{docDetails.owner_name} (ID: #{docDetails.owner_id})</span>
              </div>
              <div>
                <span className="text-text-muted block font-medium">Version</span>
                <span className="text-text-dark font-semibold mt-0.5 block font-mono">v{docDetails.version}</span>
              </div>
            </div>

            {/* AI Summary Section */}
            <div className="space-y-2 pt-2">
              <h4 className="text-xs font-bold text-text-muted uppercase tracking-wider">Summary</h4>
              <div className="bg-input-solid/40 border border-border/80 rounded-xl p-4 text-sm text-text-gray leading-relaxed font-sans">
                {docDetails.summary || 'Summary is not available.'}
              </div>
            </div>
          </div>
        </div>

        {/* Approvals Tracking Panel */}
        <div className="bg-card-bg border border-border rounded-xl p-4 flex flex-col h-fit space-y-4">
          <h4 className="text-xs font-bold text-text-dark uppercase tracking-wider">Approval Progress</h4>
          
          <div className="space-y-3">
            {docDetails.approvers.map((app: any, idx: number) => (
              <div key={idx} className="p-3 bg-input-solid/30 border border-border rounded-lg space-y-2 text-xs">
                <div className="flex justify-between items-center gap-2">
                  <div className="font-semibold text-text-dark truncate flex-1">{app.name}</div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 uppercase ${
                    app.status === 'APPROVED'
                      ? 'bg-success-light/60 text-success border border-success/30'
                      : app.status === 'REJECTED'
                      ? 'bg-danger-light/60 text-danger border border-danger/30'
                      : 'bg-warning-light text-warning border border-warning/30'
                  }`}>
                    {app.status === 'APPROVED' && <CheckCircle2 className="w-3 h-3" />}
                    {app.status === 'REJECTED' && <XCircle className="w-3 h-3" />}
                    {app.status === 'PENDING' && <Clock className="w-3 h-3 animate-pulse" />}
                    {app.status}
                  </span>
                </div>
                
                {app.status === 'REJECTED' && (
                  <div className="pt-2 border-t border-danger/20 text-danger-active font-sans">
                    <div className="font-bold">Reason: {app.rejection_reason?.replace('_', ' ')}</div>
                    {app.rejection_text && <div className="mt-0.5 italic">"{app.rejection_text}"</div>}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
