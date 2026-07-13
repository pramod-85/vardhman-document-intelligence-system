import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FileText, Search, CheckCircle2, AlertCircle } from 'lucide-react';

interface DocumentUploadProps {
  role: string;
  token: string;
}

export function DocumentUpload({ role, token }: DocumentUploadProps) {
  const navigate = useNavigate();
  const [allApprovers, setAllApprovers] = useState<any[]>([]);
  const [selectedApprovers, setSelectedApprovers] = useState<number[]>([]);
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  
  // Versioning state
  const [uploadType, setUploadType] = useState<'fresh' | 'version'>('fresh');
  const [myApprovedDocs, setMyApprovedDocs] = useState<any[]>([]);
  const [selectedParentId, setSelectedParentId] = useState<string>('');
  const [accessType, setAccessType] = useState<string>('organisation');
  
  const [uploadMsg, setUploadMsg] = useState<{ type: 'success' | 'error' | 'warning', text: string, data?: any } | null>(null);
  const [approverSearch, setApproverSearch] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // Fetch potential approvers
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

  // Fetch user's approved documents for version dropdown
  const fetchMyApprovedDocs = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/documents/my-approved', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMyApprovedDocs(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchAllApprovers();
      fetchMyApprovedDocs();
    }
  }, [token]);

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
    if (uploadType === 'version' && !selectedParentId) {
      setUploadMsg({ type: 'error', text: 'Please select the parent document for this version.' });
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', documentFile);
    formData.append('approver_ids', selectedApprovers.join(','));
    formData.append('force', force ? 'true' : 'false');
    formData.append('access_type', accessType);
    if (uploadType === 'version') {
      formData.append('parent_id', selectedParentId);
    }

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
          setIsUploading(false);
        } else {
          setUploadMsg({ type: 'success', text: data.message });
          setDocumentFile(null);
          setSelectedApprovers([]);
          setSelectedParentId('');
          setAccessType('organisation');
          setUploadType('fresh');
          setTimeout(() => {
            setIsUploading(false);
            navigate('/document/list');
          }, 1500);
        }
      } else {
        setUploadMsg({ type: 'error', text: data.detail || 'Upload failed.' });
        setIsUploading(false);
      }
    } catch (err) {
      setUploadMsg({ type: 'error', text: 'Network error occurred during upload.' });
      setIsUploading(false);
    }
  };

  const filteredApprovers = allApprovers.filter(app => 
    app.name.toLowerCase().includes(approverSearch.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-5xl animate-in fade-in duration-200">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-text-dark font-sans">Ingest Business Document</h2>
          <p className="text-xs text-text-muted mt-1">Upload compliance policy files into the secure knowledge base.</p>
        </div>
        <Link
          to="/document/list"
          className="bg-input-solid border border-border hover:bg-card-bg text-text-gray font-semibold px-4 py-2 rounded-lg text-xs transition-all cursor-pointer inline-block"
        >
          ← Back to List
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-sans">
        {/* Upload Form */}
        <form onSubmit={handleUploadDocument} className="md:col-span-2 bg-card-bg border border-border rounded-xl p-6 space-y-6">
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
                    disabled={isUploading}
                    onClick={(e) => handleUploadDocument(e, true)}
                    className={`text-text-dark text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${isUploading ? 'bg-amber-800 cursor-not-allowed' : 'bg-amber-600 hover:bg-amber-500 cursor-pointer'}`}
                  >
                    {isUploading ? 'Processing...' : 'Force Upload (Bypass)'}
                  </button>
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => setUploadMsg(null)}
                    className="bg-input-solid hover:bg-card-bg border border-border text-text-gray text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Document Ingestion Category */}
          <div className="space-y-3">
            <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Document Version Type</label>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 text-sm text-text-gray font-medium cursor-pointer select-none">
                <input
                  type="radio"
                  name="uploadType"
                  value="fresh"
                  checked={uploadType === 'fresh'}
                  onChange={() => setUploadType('fresh')}
                  className="w-4 h-4 accent-primary"
                />
                Fresh Document (Version 1)
              </label>
              <label className="flex items-center gap-2 text-sm text-text-gray font-medium cursor-pointer select-none">
                <input
                  type="radio"
                  name="uploadType"
                  value="version"
                  checked={uploadType === 'version'}
                  onChange={() => setUploadType('version')}
                  className="w-4 h-4 accent-primary"
                />
                New Version of Approved Document
              </label>
            </div>
          </div>

          {/* Document Access Type Selector */}
          <div className="space-y-2">
            <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Document Access Type (RAG Scope)</label>
            <select
              value={accessType}
              onChange={(e) => setAccessType(e.target.value)}
              className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm font-sans cursor-pointer"
            >
              <option value="organisation">Organisation Wide (Public to Org)</option>
              <option value="department">My Department (Restricted to Department)</option>
              <option value="team">My Team (Restricted to Team)</option>
              <option value="self">Only Me (Private to Owner)</option>
            </select>
            <p className="text-[10px] text-text-muted italic">This scope restricts who can query this document's contents inside the RAG assistant chatbot.</p>
          </div>

          {/* Parent Document Selection dropdown */}
          {uploadType === 'version' && (
            <div className="space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
              <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Select Parent Document</label>
              <select
                required
                value={selectedParentId}
                onChange={(e) => setSelectedParentId(e.target.value)}
                className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm font-sans cursor-pointer"
              >
                <option value="">-- Choose an approved document --</option>
                {myApprovedDocs.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.title} (v{d.version})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* File Selection */}
          <div className="space-y-2">
            <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Select Document File</label>
            <div className="border-2 border-dashed border-border hover:border-primary/50 rounded-xl p-8 text-center bg-input-solid/50 transition-all relative">
              <input
                type="file"
                required
                multiple={false}
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.html,.json,.xml,.md,.txt"
                onChange={(e) => {
                  if (e.target.files) {
                    if (e.target.files.length > 1) {
                      setUploadMsg({ type: 'error', text: 'You can only upload one document at a time.' });
                      setDocumentFile(null);
                      return;
                    }
                    const selectedFile = e.target.files[0];
                    if (selectedFile) {
                      const allowedExtensions = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.html', '.json', '.xml', '.md', '.txt'];
                      const fileExtension = selectedFile.name.substring(selectedFile.name.lastIndexOf('.')).toLowerCase();
                      if (!allowedExtensions.includes(fileExtension)) {
                        setUploadMsg({
                          type: 'error',
                          text: `Unsupported file format. Allowed formats are: ${allowedExtensions.join(', ').toUpperCase()}`
                        });
                        setDocumentFile(null);
                        e.target.value = '';
                        return;
                      }
                      setDocumentFile(selectedFile);
                    }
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
              disabled={isUploading || selectedApprovers.length < 2 || selectedApprovers.length > 5 || !documentFile || (uploadType === 'version' && !selectedParentId)}
              className={`font-semibold px-6 py-2.5 rounded-lg transition-all text-sm ${!isUploading && selectedApprovers.length >= 2 && selectedApprovers.length <= 5 && documentFile && (uploadType === 'fresh' || selectedParentId) ? 'bg-primary hover:bg-primary-hover text-text-dark cursor-pointer' : 'bg-input-solid text-text-muted cursor-not-allowed'}`}
            >
              {isUploading ? 'Processing...' : 'Submit'}
            </button>
          </div>
        </form>

        {/* Approver Select Panel */}
        <div className="bg-card-bg border border-border rounded-xl p-4 flex flex-col h-[500px]">
          <h4 className="text-xs font-bold text-text-dark uppercase tracking-wider mb-2">Select Approvers</h4>
          <div className="relative mb-3">
            <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-text-muted" />
            <input
              type="text"
              placeholder="Search users..."
              value={approverSearch}
              onChange={(e) => setApproverSearch(e.target.value)}
              className="w-full bg-input-solid border border-border rounded-lg py-1.5 pl-8 pr-3 text-text-gray outline-none focus:border-primary text-xs font-sans"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {filteredApprovers.length === 0 ? (
              <div className="text-center text-xs text-text-muted py-8 font-sans">
                No active users found.
              </div>
            ) : (
              filteredApprovers.map((u) => {
                const isChecked = selectedApprovers.includes(u.id);
                return (
                  <div
                    key={u.id}
                    onClick={() => {
                      if (isChecked) {
                        setSelectedApprovers(selectedApprovers.filter(id => id !== u.id));
                      } else {
                        setSelectedApprovers([...selectedApprovers, u.id]);
                      }
                    }}
                    className={`p-2.5 rounded-lg border text-xs flex items-center justify-between cursor-pointer transition-all ${isChecked ? 'bg-success-light/30 border-success/30 text-success' : 'bg-input-solid/30 border-border text-text-muted hover:bg-input-solid/60'}`}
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
    </div>
  );
}
