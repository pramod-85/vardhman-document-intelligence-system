import React, { useState, useEffect } from 'react';
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { ActionSplitButton, ReusablePagination } from '../components/ui';

interface DesignationsProps {
  role: string;
  token: string;
}

export function Designations({ role, token }: DesignationsProps) {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // Subview resolution based on URL path
  let desigSubView: 'list' | 'add' | 'edit' = 'list';
  if (location.pathname.endsWith('/add')) desigSubView = 'add';
  else if (location.pathname.includes('/edit/')) desigSubView = 'edit';

  const selectedDesigId = id ? parseInt(id) : null;

  // State lists
  const [designations, setDesignations] = useState<any[]>([]);

  // Form states
  const [desigName, setDesigName] = useState('');
  const [desigEditName, setDesigEditName] = useState('');
  const [desigEditActive, setDesigEditActive] = useState(true);
  const [desigCreateMsg, setDesigCreateMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [desigEditMsg, setDesigEditMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const [desigPage, setDesigPage] = useState(1);
  const [desigSearchInput, setDesigSearchInput] = useState('');
  const [desigSearchText, setDesigSearchText] = useState('');

  // Fetch metadata lists
  const fetchMetadata = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/designations', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const desigs = await res.json();
        setDesignations(desigs);
        if (selectedDesigId) {
          const d = desigs.find((x: any) => x.id === selectedDesigId);
          if (d) {
            setDesigEditName(d.name);
            setDesigEditActive(d.is_active);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load designations metadata:', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchMetadata();
    }
  }, [token, selectedDesigId]);

  // Handle designation creation submit
  const handleCreateDesignation = async (e: React.FormEvent) => {
    e.preventDefault();
    setDesigCreateMsg(null);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/designations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: desigName })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not create designation.');
      }
      setDesigCreateMsg({ type: 'success', text: 'Designation created successfully.' });
      setDesigName('');
      fetchMetadata();
      setTimeout(() => {
        navigate('/designations');
        setDesigCreateMsg(null);
      }, 1500);
    } catch (err: any) {
      setDesigCreateMsg({ type: 'error', text: err.message });
    }
  };

  // Handle designation update submit
  const handleUpdateDesignation = async (e: React.FormEvent) => {
    e.preventDefault();
    setDesigEditMsg(null);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/designations/${selectedDesigId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: desigEditName,
          is_active: desigEditActive
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not update designation.');
      }
      setDesigEditMsg({ type: 'success', text: 'Designation updated successfully.' });
      fetchMetadata();
      setTimeout(() => {
        navigate('/designations');
        setDesigEditMsg(null);
      }, 1500);
    } catch (err: any) {
      setDesigEditMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      {desigSubView === 'list' && (
        <div className="bg-card-bg border border-border rounded-xl p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-text-dark font-sans">Corporate Designations</h3>
              <p className="text-xs text-text-muted font-sans">Manage employee designations, job titles, and active statuses.</p>
            </div>
            <Link
              to="/designations/add"
              className="bg-primary hover:bg-primary-hover text-text-dark font-medium px-4 py-2.5 rounded-lg text-sm text-center transition-all cursor-pointer inline-block"
            >
              Add Designation
            </Link>
          </div>

          {/* Filters Section */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              setDesigSearchText(desigSearchInput);
              setDesigPage(1);
            }}
            className="flex gap-4 items-center bg-input-solid/40 p-4 border border-border/80 rounded-xl"
          >
            <div className="flex-1">
              <input
                type="text"
                value={desigSearchInput}
                onChange={(e) => setDesigSearchInput(e.target.value)}
                placeholder="Search designation by name..."
                className="w-full bg-input-solid border border-border focus:border-primary outline-none rounded-lg px-3 py-2 text-sm text-text-dark placeholder-text-muted"
              />
            </div>
            <button
              type="submit"
              className="bg-card-bg border border-border hover:bg-input-solid hover:text-text-dark text-text-gray px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer shrink-0"
            >
              Search
            </button>
          </form>

          {/* Designations Table */}
          <div className="overflow-x-auto lg:overflow-x-visible space-y-4 pb-24 lg:pb-0">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-border text-xs text-text-muted uppercase tracking-wider">
                  <th className="py-3.5 px-4 font-semibold">Sr. No.</th>
                  <th className="py-3.5 px-4 font-semibold">Designation Name</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const filteredDesigs = designations
                    .filter((d) => (d.name || '').toLowerCase().includes(desigSearchText.toLowerCase()))
                    .sort((a, b) => b.id - a.id);

                  const pagedDesigs = filteredDesigs.slice((desigPage - 1) * 10, desigPage * 10);

                  return (
                    <>
                      {pagedDesigs.map((d, idx) => (
                        <tr key={d.id}>
                          <td className="font-mono text-xs text-text-muted">{(desigPage - 1) * 10 + idx + 1}</td>
                          <td className="font-medium text-text-dark">{d.name}</td>
                          <td>
                            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ${d.is_active ? 'bg-success-light/40 text-success border border-success/30' : 'bg-card-bg text-text-muted border border-border'}`}>
                              {d.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="text-right">
                            <ActionSplitButton
                              actions={[
                                { label: 'Edit Details', to: `/designations/edit/${d.id}` }
                              ]}
                            />
                          </td>
                        </tr>
                      ))}
                      {filteredDesigs.length === 0 && (
                        <tr>
                          <td colSpan={4} className="text-center py-8 text-text-muted">
                            No designations found in the system.
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })()}
              </tbody>
            </table>

            {/* Pagination bar */}
            {(() => {
              const filteredDesigs = designations
                .filter((d) => (d.name || '').toLowerCase().includes(desigSearchText.toLowerCase()));

              const totalCount = filteredDesigs.length;
              const totalPages = Math.max(Math.ceil(totalCount / 10), 1);

              return (
                <ReusablePagination
                  currentPage={desigPage}
                  totalPages={totalPages}
                  onPageChange={setDesigPage}
                  totalItems={totalCount}
                  itemsPerPage={10}
                />
              );
            })()}
          </div>
        </div>
      )}

      {/* View: Add Designation */}
      {desigSubView === 'add' && (
        <div className="bg-card-bg border border-border rounded-xl p-6 max-w-xl space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <h3 className="text-lg font-bold text-text-dark">Add New Designation</h3>
            <Link
              to="/designations"
              className="text-xs text-text-muted hover:text-text-dark transition-all cursor-pointer"
            >
              ← Back to List
            </Link>
          </div>

          {desigCreateMsg && (
            <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${desigCreateMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{desigCreateMsg.text}</span>
            </div>
          )}

          <form onSubmit={handleCreateDesignation} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Designation Name</label>
              <input
                type="text"
                required
                value={desigName}
                onChange={(e) => setDesigName(e.target.value)}
                className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                placeholder="e.g. Sales Manager, Senior Software Engineer"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm"
            >
              Save Designation
            </button>
          </form>
        </div>
      )}

      {/* View: Edit Designation */}
      {desigSubView === 'edit' && (
        <div className="bg-card-bg border border-border rounded-xl p-6 max-w-xl space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <h3 className="text-lg font-bold text-text-dark">Edit Designation</h3>
            <Link
              to="/designations"
              className="text-xs text-text-muted hover:text-text-dark transition-all cursor-pointer"
            >
              ← Back to List
            </Link>
          </div>

          {desigEditMsg && (
            <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${desigEditMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{desigEditMsg.text}</span>
            </div>
          )}

          <form onSubmit={handleUpdateDesignation} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Designation Name</label>
              <input
                type="text"
                required
                value={desigEditName}
                onChange={(e) => setDesigEditName(e.target.value)}
                className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Designation Status</label>
              <select
                value={desigEditActive ? 'true' : 'false'}
                onChange={(e) => setDesigEditActive(e.target.value === 'true')}
                className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm"
            >
              Save Designation Changes
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
