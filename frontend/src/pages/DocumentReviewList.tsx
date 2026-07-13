import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileText, Clock } from 'lucide-react';
import { ReusablePagination } from '../components/ui';
import { getClientPaginatedData } from '../utils/pagination';

interface DocumentReviewListProps {
  role: string;
  token: string;
}

export function DocumentReviewList({ role, token }: DocumentReviewListProps) {
  const [searchParams] = useSearchParams();
  const reviewStatus = searchParams.get('status') || 'PENDING';
  
  const [pendingApprovals, setPendingApprovals] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchPendingApprovals = async () => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/documents/approvals/pending?status=${reviewStatus}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setPendingApprovals(data);
      } else {
        const errData = await res.json();
        setErrorMsg(errData.detail || 'Failed to fetch reviews queue.');
      }
    } catch (err) {
      setErrorMsg('Network error occurred.');
    }
  };

  useEffect(() => {
    if (token) {
      fetchPendingApprovals();
    }
    setCurrentPage(1);
  }, [token, reviewStatus]);

  return (
    <div className="space-y-6 max-w-5xl animate-in fade-in duration-200">
      <div>
        <h2 className="text-xl font-bold text-text-dark font-sans flex items-center gap-2">
          <Clock className="w-5 h-5 text-amber-500 shrink-0" />
          Document Reviews Queue
        </h2>
        <p className="text-xs text-text-muted mt-1">Review policy and compliance files submitted for your approval.</p>
      </div>

      {errorMsg && (
        <div className="bg-danger-light border border-danger/30 text-danger p-4 rounded-xl text-sm font-sans">
          {errorMsg}
        </div>
      )}

      <div className="bg-card-bg border border-border rounded-xl overflow-hidden font-sans">
        {pendingApprovals.length === 0 ? (
          <div className="p-12 text-center text-text-muted text-sm font-sans">
            You have no pending document review requests.
          </div>
        ) : (() => {
          const { paginatedItems, totalItems, totalPages } = getClientPaginatedData(
            pendingApprovals,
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
                      <th className="p-4">Submitted By</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850 text-text-gray">
                    {paginatedItems.map((app, index) => (
                      <tr key={app.id}>
                        <td className="p-4 text-xs font-semibold text-text-muted">
                          {(currentPage - 1) * itemsPerPage + index + 1}
                        </td>
                        <td className="p-4 font-medium flex items-center gap-2">
                          <FileText className="w-4 h-4 text-amber-500 shrink-0" />
                          <span className="truncate max-w-xs md:max-w-md">{app.document_title}</span>
                        </td>
                        <td className="p-4 text-xs text-text-muted">{app.uploader_name}</td>
                        <td className="p-4 text-right">
                          <Link
                            to={`/document/review/detail/${app.document_id}`}
                            className="bg-primary hover:bg-primary-hover text-text-dark text-xs font-semibold px-4 py-1.5 rounded-lg cursor-pointer transition-all inline-block font-sans"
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
  );
}
