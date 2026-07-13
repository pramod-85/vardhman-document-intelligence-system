import React, { useState, useEffect } from 'react';
import { FileText, Search, Plus, CheckCircle2, AlertCircle } from 'lucide-react';

interface DocumentsProps {
  role: string;
  token: string;
}

export function Documents({ role, token }: DocumentsProps) {
  // Documents and Approvals states
  const [activeDocumentTab, setActiveDocumentTab] = useState<'my-docs' | 'upload' | 'pending-reviews'>('my-docs');
  const [userDocuments, setUserDocuments] = useState<any[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<any[]>([]);
  const [allApprovers, setAllApprovers] = useState<any[]>([]);
  const [selectedApprovers, setSelectedApprovers] = useState<number[]>([]);
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [uploadMsg, setUploadMsg] = useState<{ type: 'success' | 'error' | 'warning', text: string, data?: any } | null>(null);
  const [searchDocQuery, setSearchDocQuery] = useState('');
  const [filterDocStatus, setFilterDocStatus] = useState('ALL');
  const [rejectionReasonCode, setRejectionReasonCode] = useState('PROHIBITED_CONTENT');
  const [rejectionReasonText, setRejectionReasonText] = useState('');
  const [reviewingDocId, setReviewingDocId] = useState<number | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);

  // Fetch user's documents
  const fetchUserDocuments = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/documents', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUserDocuments(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch pending review requests
  const fetchPendingApprovals = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/documents/approvals/pending', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setPendingApprovals(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch list of all potential approvers
  const fetchAllApprovers = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/documents/approvers', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAllApprovers(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Upload document
  const handleUploadDocument = async (e: React.FormEvent, force: boolean = false) => {
    e.preventDefault();
    setUploadMsg(null);

    if (!documentFile) {
      setUploadMsg({ type: 'error', text: 'Please select a file to upload.' });
      return;
    }
    if (selectedApprovers.length < 2 || selectedApprovers.length > 5) {
      setUploadMsg({ type: 'error', text: 'You must select between 2 and 5 approvers.' });
      return;
    }

    const formData = new FormData();
    formData.append('file', documentFile);
    formData.append('approver_ids', selectedApprovers.join(','));
    formData.append('force', force ? 'true' : 'false');

    try {
      const res = await fetch('http://127.0.0.1:8000/api/documents/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
        if (data.warning === 'DUPLICATE_FOUND') {
          setUploadMsg({
            type: 'warning',
            text: data.message,
            data: data
          });
        } else {
          setUploadMsg({ type: 'success', text: data.message });
          setDocumentFile(null);
          setSelectedApprovers([]);
          fetchUserDocuments();
          setActiveDocumentTab('my-docs');
        }
      } else {
        setUploadMsg({ type: 'error', text: data.detail || 'Upload failed.' });
      }
    } catch (err) {
      setUploadMsg({ type: 'error', text: 'Network error occurred during upload.' });
    }
  };

  // Submit review action (Approve or Reject)
  const handleReviewDocument = async (docId: number, status: 'APPROVED' | 'REJECTED') => {
    if (status === 'REJECTED' && !showRejectModal) {
      setReviewingDocId(docId);
      setShowRejectModal(true);
      return;
    }

    try {
      const body: any = {
        document_id: docId,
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

      if (res.ok) {
        setShowRejectModal(false);
        setRejectionReasonText('');
        setReviewingDocId(null);
        fetchPendingApprovals();
        fetchUserDocuments();
      } else {
        const data = await res.json();
        alert(data.detail || 'Failed to submit review.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchUserDocuments();
      fetchPendingApprovals();
      fetchAllApprovers();
    }
  }, [token]);

  return (
    <div className="space-y-6 max-w-5xl animate-in fade-in duration-200">
      {/* Document Sub-Tabs */}
      <div className="flex border-b border-border gap-6">
        <button
          type="button"
          onClick={() => setActiveDocumentTab('my-docs')}
          className={`pb-3 text-sm font-semibold transition-all cursor-pointer border-b-2 ${activeDocumentTab === 'my-docs' ? 'border-primary text-success' : 'border-transparent text-text-muted hover:text-text-gray'}`}
        >
          My Documents
        </button>
        <button
          type="button"
          onClick={() => setActiveDocumentTab('upload')}
          className={`pb-3 text-sm font-semibold transition-all cursor-pointer border-b-2 flex items-center gap-1.5 ${activeDocumentTab === 'upload' ? 'border-primary text-success' : 'border-transparent text-text-muted hover:text-text-gray'}`}
        >
          <Plus className="w-4 h-4" />
          Upload Document
        </button>
        <button
          type="button"
          onClick={() => setActiveDocumentTab('pending-reviews')}
          className={`pb-3 text-sm font-semibold transition-all cursor-pointer border-b-2 flex items-center gap-2 ${activeDocumentTab === 'pending-reviews' ? 'border-primary text-success' : 'border-transparent text-text-muted hover:text-text-gray'}`}
        >
          Pending Reviews
          {pendingApprovals.length > 0 && (
            <span className="bg-amber-600 text-text-dark text-[10px] font-bold px-1.5 py-0.5 rounded-full animate-pulse">
              {pendingApprovals.length}
            </span>
          )}
        </button>
      </div>

      {/* VIEW 1: MY DOCUMENTS */}
      {activeDocumentTab === 'my-docs' && (
        <div className="space-y-4 font-sans">
          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-3 bg-card-bg border border-border rounded-xl p-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 w-4 h-4 text-text-muted" />
              <input
                type="text"
                placeholder="Search documents by title..."
                value={searchDocQuery}
                onChange={(e) => setSearchDocQuery(e.target.value)}
                className="w-full bg-input-solid border border-border rounded-lg py-2 pl-10 pr-4 text-text-gray outline-none focus:border-primary text-sm"
              />
            </div>
            <select
              value={filterDocStatus}
              onChange={(e) => setFilterDocStatus(e.target.value)}
              className="bg-input-solid border border-border rounded-lg px-4 py-2 text-text-gray outline-none focus:border-primary text-sm cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending Approval</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          {/* Documents List */}
          <div className="bg-card-bg border border-border rounded-xl overflow-hidden">
            {userDocuments.filter(d => 
              (filterDocStatus === 'ALL' || d.status === filterDocStatus) &&
              d.title.toLowerCase().includes(searchDocQuery.toLowerCase())
            ).length === 0 ? (
              <div className="p-12 text-center text-text-muted text-sm">
                No documents found in your access scope.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-input-solid/60 border-b border-border text-text-muted font-medium text-xs">
                      <th className="p-4">Document Title</th>
                      <th className="p-4">Created Date</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Owner ID</th>
                      <th className="p-4 font-mono text-xs">Content Hash</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850 text-text-gray">
                    {userDocuments
                      .filter((d) =>
                        (filterDocStatus === 'ALL' || d.status === filterDocStatus) &&
                        d.title.toLowerCase().includes(searchDocQuery.toLowerCase())
                      )
                      .map((doc) => (
                        <tr key={doc.id}>
                          <td className="p-4 font-medium flex items-center gap-2">
                            <FileText className="w-4 h-4 text-text-muted shrink-0" />
                            <span className="truncate max-w-xs">{doc.title}</span>
                          </td>
                          <td className="p-4 text-xs text-text-muted">
                            {new Date(doc.created_at).toLocaleDateString()}
                          </td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${doc.status === 'APPROVED' ? 'bg-success-light/60 text-success border border-success/30' : doc.status === 'REJECTED' ? 'bg-danger-light/60 text-danger border border-danger/30' : 'bg-warning-light text-warning border border-warning/30'}`}>
                              {doc.status}
                            </span>
                          </td>
                          <td className="p-4 text-xs text-text-muted">User #{doc.owner_id}</td>
                          <td className="p-4 font-mono text-[10px] text-text-muted">{doc.file_hash.substring(0, 16)}...</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: UPLOAD DOCUMENT */}
      {activeDocumentTab === 'upload' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-sans">
          {/* Upload Form (Left 2 cols) */}
          <form onSubmit={handleUploadDocument} className="md:col-span-2 bg-card-bg border border-border rounded-xl p-6 space-y-6">
            <div>
              <h3 className="text-lg font-bold text-text-dark font-sans">Ingest Business Document</h3>
              <p className="text-xs text-text-muted mt-1">Upload files to the secure local knowledge base. Select between 2 and 5 approvers to review your file.</p>
            </div>

            {uploadMsg && (
              <div className={`p-4 rounded-xl border text-sm space-y-3 ${uploadMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : uploadMsg.type === 'warning' ? 'bg-warning-light/50 border-amber-900 text-warning' : 'bg-danger-light border-danger/30 text-danger'}`}>
                <div className="flex gap-2 items-center">
                  {uploadMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                  <span className="font-semibold">{uploadMsg.text}</span>
                </div>
                {uploadMsg.type === 'warning' && (
                  <div className="flex gap-2 pt-2 border-t border-amber-900/40 justify-end">
                    <button
                      type="button"
                      onClick={(e) => handleUploadDocument(e, true)}
                      className="bg-amber-600 hover:bg-amber-500 text-text-dark text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-all"
                    >
                      Force Upload (Bypass)
                    </button>
                    <button
                      type="button"
                      onClick={() => setUploadMsg(null)}
                      className="bg-input-solid hover:bg-card-bg border border-border text-text-gray text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* File Selection */}
            <div className="space-y-2">
              <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Select Document File</label>
              <div className="border-2 border-dashed border-border hover:border-primary/50 rounded-xl p-8 text-center bg-input-solid/50 transition-all relative">
                <input
                  type="file"
                  required
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      setDocumentFile(e.target.files[0]);
                    }
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <FileText className="w-10 h-10 placeholder-text-muted mx-auto mb-2" />
                {documentFile ? (
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-success truncate max-w-md mx-auto">{documentFile.name}</div>
                    <div className="text-xs text-text-muted font-mono">Size: {(documentFile.size / 1024 / 1024).toFixed(2)} MB</div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-text-muted">Drag and drop file here or click to browse</div>
                    <div className="text-xs text-text-muted font-sans">Allowed formats: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, HTML, JSON, XML, MD, TXT</div>
                  </div>
                )}
              </div>
            </div>

            {/* Submit Section */}
            <div className="pt-4 border-t border-border flex justify-between items-center gap-4">
              <div className="text-xs text-text-muted font-semibold">
                Approvers Selected: <span className={selectedApprovers.length >= 2 && selectedApprovers.length <= 5 ? 'text-success' : 'text-text-muted'}>{selectedApprovers.length}</span> (Requires 2-5)
              </div>
              <button
                type="submit"
                disabled={selectedApprovers.length < 2 || selectedApprovers.length > 5 || !documentFile}
                className={`font-semibold px-6 py-2.5 rounded-lg cursor-pointer transition-all text-sm ${selectedApprovers.length >= 2 && selectedApprovers.length <= 5 && documentFile ? 'bg-primary hover:bg-primary-hover text-text-dark' : 'bg-input-solid text-text-muted cursor-not-allowed'}`}
              >
                Ingest and Submit
              </button>
            </div>
          </form>

          {/* Approver Select Panel (Right 1 col) */}
          <div className="bg-card-bg border border-border rounded-xl p-4 flex flex-col h-[500px]">
            <h4 className="text-xs font-bold text-text-dark uppercase tracking-wider mb-2">Select Approvers</h4>
            <div className="relative mb-3">
              <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-text-muted" />
              <input
                type="text"
                placeholder="Search users..."
                className="w-full bg-input-solid border border-border rounded-lg py-1.5 pl-8 pr-3 text-text-gray outline-none focus:border-primary text-xs font-sans"
                onChange={(e) => {
                  const query = e.target.value.toLowerCase();
                  const items = document.querySelectorAll('.approver-item');
                  items.forEach((item: any) => {
                    const name = item.getAttribute('data-name').toLowerCase();
                    if (name.includes(query)) {
                      item.style.display = 'flex';
                    } else {
                      item.style.display = 'none';
                    }
                  });
                }}
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {allApprovers.length === 0 ? (
                <div className="text-center text-xs text-text-muted py-8 font-sans">
                  No other active users found.
                </div>
              ) : (
                allApprovers.map((u) => {
                  const isChecked = selectedApprovers.includes(u.id);
                  return (
                    <div
                      key={u.id}
                      data-name={u.name}
                      onClick={() => {
                        if (isChecked) {
                          setSelectedApprovers(selectedApprovers.filter(id => id !== u.id));
                        } else {
                          setSelectedApprovers([...selectedApprovers, u.id]);
                        }
                      }}
                      className={`approver-item p-2.5 rounded-lg border text-xs flex items-center justify-between cursor-pointer transition-all ${isChecked ? 'bg-success-light/30 border-success/30 text-success' : 'bg-input-solid/30 border-border text-text-muted hover:bg-input-solid/60 hover:text-text-muted'}`}
                    >
                      <div className="space-y-0.5 truncate flex-1 mr-2">
                        <div className="font-semibold truncate">{u.name}</div>
                        <div className="text-[10px] text-text-muted font-mono truncate uppercase">{u.role} {u.department_name && `• ${u.department_name}`}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}}
                        className="w-3.5 h-3.5 accent-primary pointer-events-none"
                      />
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: PENDING REVIEWS */}
      {activeDocumentTab === 'pending-reviews' && (
        <div className="bg-card-bg border border-border rounded-xl overflow-hidden font-sans">
          <div className="p-4 border-b border-border">
            <h3 className="text-sm font-bold text-text-dark uppercase tracking-wider">Document Reviews Queue</h3>
          </div>
          {pendingApprovals.length === 0 ? (
            <div className="p-12 text-center text-text-muted text-sm font-sans">
              You have no pending document review requests.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-input-solid/60 border-b border-border text-text-muted font-medium text-xs">
                    <th className="p-4">Document Title</th>
                    <th className="p-4">Submitted By</th>
                    <th className="p-4 text-right">Review Decisions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 text-text-gray">
                  {pendingApprovals.map((app) => (
                    <tr key={app.id}>
                      <td className="p-4 font-medium flex items-center gap-2">
                        <FileText className="w-4 h-4 text-amber-500 shrink-0" />
                        <span className="truncate max-w-sm">{app.document_title}</span>
                      </td>
                      <td className="p-4 text-xs text-text-muted">{app.uploader_name}</td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleReviewDocument(app.document_id, 'APPROVED')}
                          className="text-xs bg-success-light/60 text-success border border-success/30 hover:bg-primary px-3.5 py-1.5 rounded-lg cursor-pointer transition-all font-semibold font-sans"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewDocument(app.document_id, 'REJECTED')}
                          className="text-xs bg-danger-light/60 text-danger border border-danger/30 hover:bg-danger px-3.5 py-1.5 rounded-lg cursor-pointer transition-all font-semibold font-sans"
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* REJECTION REASON MODAL OVERLAY */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-card-bg border border-border rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95 duration-200 font-sans">
            <div>
              <h3 className="text-base font-bold text-text-dark font-sans">Specify Rejection Reason</h3>
              <p className="text-xs text-text-muted mt-1">This context will be recorded in the security audit logs and sent to the document owner.</p>
            </div>

            <div className="space-y-4 font-sans">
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

              <div className="space-y-1 font-sans">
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

            <div className="flex justify-end gap-2 pt-2 font-sans">
              <button
                type="button"
                onClick={() => {
                  setShowRejectModal(false);
                  setReviewingDocId(null);
                }}
                className="bg-input-solid hover:bg-card-bg border border-border text-text-muted text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (reviewingDocId !== null) {
                    handleReviewDocument(reviewingDocId, 'REJECTED');
                  }
                }}
                className="bg-danger hover:bg-danger-active text-text-dark text-xs font-bold px-4 py-2 rounded-lg cursor-pointer transition-all font-sans font-bold"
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
