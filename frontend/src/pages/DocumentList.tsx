import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileText, Search } from 'lucide-react';
import { ActionSplitButton, ReusablePagination } from '../components/ui';
import { getClientPaginatedData } from '../utils/pagination';

interface DocumentListProps {
  role: string;
  token: string;
}

export function DocumentList({ role, token }: DocumentListProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryTitle = searchParams.get('title') || '';
  const queryStatus = searchParams.get('status') || 'ALL';

  const [userDocuments, setUserDocuments] = useState<any[]>([]);
  const [searchDocQuery, setSearchDocQuery] = useState(queryTitle);
  const [filterDocStatus, setFilterDocStatus] = useState(queryStatus);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Sync inputs if query parameters are changed directly (e.g. from dashboard clicks)
  useEffect(() => {
    setSearchDocQuery(queryTitle);
    setFilterDocStatus(queryStatus);
    setCurrentPage(1);
  }, [queryTitle, queryStatus]);

  const fetchUserDocuments = async (title: string = '', status: string = 'ALL') => {
    setErrorMsg(null);
    try {
      let url = 'http://127.0.0.1:8000/api/documents';
      const params = [];
      if (title.trim()) {
        params.push(`title=${encodeURIComponent(title.trim())}`);
      }
      if (status && status !== 'ALL') {
        params.push(`status=${encodeURIComponent(status)}`);
      }
      if (params.length > 0) {
        url += `?${params.join('&')}`;
      }

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUserDocuments(data);
      } else {
        const errData = await res.json();
        setErrorMsg(errData.detail || 'Failed to fetch documents.');
        setUserDocuments([]);
      }
    } catch (err) {
      console.error('Failed to fetch documents:', err);
      setErrorMsg('Network error occurred.');
    }
  };

  useEffect(() => {
    if (token) {
      fetchUserDocuments(queryTitle, queryStatus);
    }
  }, [token, queryTitle, queryStatus]);

  const handleFilterSubmit = () => {
    const params: any = {};
    if (searchDocQuery.trim()) {
      params.title = searchDocQuery.trim();
    }
    if (filterDocStatus && filterDocStatus !== 'ALL') {
      params.status = filterDocStatus;
    }
    setSearchParams(params);
  };

  return (
    <div className="space-y-6 max-w-5xl animate-in fade-in duration-200">
      {/* Top Header Section */}
      <div className="bg-card-bg border border-border rounded-xl p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-text-dark font-sans">Business Documents</h3>
            <p className="text-xs text-text-muted font-sans">
              Manage uploaded compliance files and track their review status.
            </p>
          </div>
          <ActionSplitButton
            actions={[
              { label: 'Upload Document', to: '/document/upload' },
              { label: 'Review Document', to: '/document/review' }
            ]}
          />
        </div>

        {errorMsg && (
          <div className="bg-danger-light border border-danger/30 text-danger p-4 rounded-xl text-sm font-sans font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-3 bg-input-solid/40 border border-border/80 rounded-xl p-4 items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-3 w-4 h-4 text-text-muted" />
            <input
              type="text"
              placeholder="Search documents by title..."
              value={searchDocQuery}
              onChange={(e) => setSearchDocQuery(e.target.value)}
              className="w-full bg-input-solid border border-border rounded-lg py-2 pl-10 pr-4 text-text-gray outline-none focus:border-primary text-sm font-sans"
            />
          </div>
          <select
            value={filterDocStatus}
            onChange={(e) => setFilterDocStatus(e.target.value)}
            className="bg-input-solid border border-border rounded-lg px-4 py-2 text-text-gray outline-none focus:border-primary text-sm cursor-pointer font-sans w-full sm:w-auto"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending Approval</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <button
            onClick={handleFilterSubmit}
            className="bg-primary hover:bg-primary-hover text-text-dark font-semibold px-5 py-2 rounded-lg text-sm transition-all cursor-pointer w-full sm:w-auto font-sans"
          >
            Filter
          </button>
        </div>

        {/* Documents Table */}
        <div className="bg-card-bg border border-border rounded-xl overflow-hidden">
          {userDocuments.length === 0 ? (
            <div className="p-12 text-center text-text-muted text-sm font-sans">
              No documents found in your access scope.
            </div>
          ) : (() => {
            const { paginatedItems, totalItems, totalPages } = getClientPaginatedData(
              userDocuments,
              currentPage,
              itemsPerPage
            );

            return (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-input-solid/60 border-b border-border text-text-muted font-medium text-xs">
                        <th className="p-4 w-20">Sr. No.</th>
                        <th className="p-4">Document Title</th>
                        <th className="p-4">Version</th>
                        <th className="p-4">Current Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850 text-text-gray">
                      {paginatedItems.map((doc, index) => (
                        <tr key={doc.id}>
                          <td className="p-4 text-xs font-semibold text-text-muted">
                            {(currentPage - 1) * itemsPerPage + index + 1}
                          </td>
                          <td className="p-4 font-medium flex items-center gap-2">
                            <FileText className="w-4 h-4 text-text-muted shrink-0" />
                            <span className="truncate max-w-xs md:max-w-md">{doc.title}</span>
                          </td>
                          <td className="p-4 text-xs text-text-muted font-mono">
                            v{doc.version}
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                doc.status === 'APPROVED'
                                  ? 'bg-success-light/60 text-success border border-success/30'
                                  : doc.status === 'REJECTED'
                                  ? 'bg-danger-light/60 text-danger border border-danger/30'
                                  : 'bg-warning-light text-warning border border-warning/30'
                              }`}
                            >
                              {doc.status}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <Link
                              to={`/document/details/${doc.id}`}
                              className="bg-input-solid border border-border hover:bg-card-bg text-text-gray text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition-all inline-block font-sans"
                            >
                              View Details
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="p-4 border-t border-border bg-card-bg">
                  <ReusablePagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={(page) => setCurrentPage(page)}
                    totalItems={totalItems}
                    itemsPerPage={itemsPerPage}
                  />
                </div>
              </>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
