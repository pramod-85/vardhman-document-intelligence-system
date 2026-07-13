import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FileText, Download, CheckCircle2, AlertCircle, XCircle } from 'lucide-react';

interface DocumentReviewDetailProps {
  role: string;
  token: string;
}

export function DocumentReviewDetail({ role, token }: DocumentReviewDetailProps) {
  const { document_id } = useParams();
  const navigate = useNavigate();
  
  const [docDetails, setDocDetails] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rejectionReasonCode, setRejectionReasonCode] = useState('PROHIBITED_CONTENT');
  const [rejectionReasonText, setRejectionReasonText] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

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

  // Securely download the document with auth header
  const handleDownload = async () => {
    if (!docDetails) return;
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/documents/${document_id}/download`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = docDetails.title;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      } else {
        const data = await res.json();
        alert(data.detail || 'Download failed.');
      }
    } catch (err) {
      alert('Network error occurred during download.');
    }
  };

  // Submit review action (Approve or Reject)
  const handleReviewDocument = async (status: 'APPROVED' | 'REJECTED') => {
    if (status === 'REJECTED' && !showRejectModal) {
      setShowRejectModal(true);
      return;
    }

    setSubmitMsg(null);
    try {
      const body: any = {
        document_id: parseInt(document_id || '0'),
        status: status
      };
      if (status === 'REJECTED') {
        body.reason = rejectionReasonCode;
        body.reason_text = rejectionReasonText;
      }

      const res = await fetch('http://127.0.0.1:8000/api/documents/approvals/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (res.ok) {
        setShowRejectModal(false);
        setRejectionReasonText('');
        setSubmitMsg({ type: 'success', text: `Document successfully reviewed as ${status}.` });
        setTimeout(() => {
          navigate('/document/review');
        }, 1500);
      } else {
        setSubmitMsg({ type: 'error', text: data.detail || 'Failed to submit review.' });
      }
    } catch (err) {
      setSubmitMsg({ type: 'error', text: 'Network error occurred during submission.' });
    }
  };

  if (errorMsg) {
    return (
      <div className="bg-card-bg border border-border rounded-xl p-6 text-center max-w-2xl mx-auto space-y-4 animate-in fade-in duration-200">
        <XCircle className="w-12 h-12 text-danger mx-auto" />
        <h3 className="text-base font-bold text-text-dark font-sans">Error</h3>
        <p className="text-xs text-text-muted">{errorMsg}</p>
        <Link
          to="/document/review"
          className="bg-primary hover:bg-primary-hover text-text-dark font-semibold px-4 py-2 rounded-lg text-xs transition-all inline-block"
        >
          Back to Queue
        </Link>
      </div>
    );
  }

  if (!docDetails) {
    return (
      <div className="text-center text-text-muted py-12 font-sans">
        Loading document review details...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl animate-in fade-in duration-200">
      {/* Header Section */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-text-dark font-sans flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-500" />
            Review Document Details
          </h2>
          <p className="text-xs text-text-muted mt-1">Review the document, read the AI summary, and submit your decision.</p>
        </div>
        <Link
          to="/document/review"
          className="bg-input-solid border border-border hover:bg-card-bg text-text-gray font-semibold px-4 py-2 rounded-lg text-xs transition-all cursor-pointer inline-block"
        >
          ← Back to Queue
        </Link>
      </div>

      {submitMsg && (
        <div className={`p-4 rounded-xl border text-sm flex gap-2 items-center font-sans ${submitMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="font-semibold">{submitMsg.text}</span>
        </div>
      )}

      {/* Main content grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-sans">
        {/* Document Details and Summary */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-card-bg border border-border rounded-xl p-6 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-base font-bold text-text-dark leading-snug break-all">{docDetails.title}</h3>
              <span className="bg-warning-light text-warning border border-warning/30 px-2 py-0.5 rounded text-[10px] font-bold uppercase shrink-0">
                PENDING REVIEW
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs border-y border-border py-3">
              <div>
                <span className="text-text-muted block font-medium">Uploader</span>
                <span className="text-text-dark font-semibold mt-0.5 block">{docDetails.owner_name}</span>
              </div>
              <div>
                <span className="text-text-muted block font-medium">Version</span>
                <span className="text-text-dark font-semibold mt-0.5 block font-mono">v{docDetails.version}</span>
              </div>
            </div>

            {/* AI Summary Section */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-text-muted uppercase tracking-wider">Summary</h4>
              <div className="bg-input-solid/40 border border-border/80 rounded-xl p-4 text-sm text-text-gray leading-relaxed">
                {docDetails.summary || 'Summary not available.'}
              </div>
            </div>

            {/* Download Secure File */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleDownload}
                className="bg-input-solid border border-border hover:bg-card-bg hover:text-text-dark text-text-gray text-xs font-semibold px-4 py-2.5 rounded-lg cursor-pointer transition-all inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4 text-text-muted" />
                Download Document for Review
              </button>
            </div>
          </div>
        </div>

        {/* Submit Review Panel */}
        <div className="bg-card-bg border border-border rounded-xl p-6 flex flex-col justify-between h-fit space-y-6">
          <div>
            <h4 className="text-sm font-bold text-text-dark font-sans">Submit Decision</h4>
            <p className="text-xs text-text-muted mt-1">Submit your final review decision for this compliance document.</p>
          </div>
          
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleReviewDocument('APPROVED')}
              className="w-full bg-success-light/60 text-success hover:bg-success hover:text-text-dark border border-success/30 font-bold px-4 py-2.5 rounded-lg cursor-pointer transition-all text-xs"
            >
              Approve Document
            </button>
            <button
              type="button"
              onClick={() => handleReviewDocument('REJECTED')}
              className="w-full bg-danger-light/60 text-danger hover:bg-danger hover:text-text-dark border border-danger/30 font-bold px-4 py-2.5 rounded-lg cursor-pointer transition-all text-xs"
            >
              Reject Document
            </button>
          </div>
        </div>
      </div>

      {/* REJECTION REASON MODAL OVERLAY */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-card-bg border border-border rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95 duration-200 font-sans">
            <div>
              <h3 className="text-base font-bold text-text-dark font-sans">Specify Rejection Reason</h3>
              <p className="text-xs text-text-muted mt-1">This context will be recorded in the security audit logs and sent to the document owner.</p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Reason Category</label>
                <select
                  value={rejectionReasonCode}
                  onChange={(e) => setRejectionReasonCode(e.target.value)}
                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm font-sans"
                >
                  <option value="PROHIBITED_CONTENT">Prohibited Content</option>
                  <option value="MALICIOUS_CODE">Malicious Injection / Script</option>
                  <option value="CONFIDENTIALITY_VIOLATION">Confidentiality Violation</option>
                  <option value="INCORRECT_METADATA">Incorrect Metadata / Formatting</option>
                  <option value="OTHER">Other / Non-compliance</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Additional Details (Optional)</label>
                <textarea
                  rows={3}
                  value={rejectionReasonText}
                  onChange={(e) => setRejectionReasonText(e.target.value)}
                  placeholder="Provide specific notes regarding the rejection..."
                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm resize-none font-sans"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowRejectModal(false);
                }}
                className="bg-input-solid hover:bg-card-bg border border-border text-text-muted text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handleReviewDocument('REJECTED');
                }}
                className="bg-danger hover:bg-danger-active text-text-dark text-xs font-bold px-4 py-2 rounded-lg cursor-pointer transition-all font-bold"
              >
                Reject Document
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
