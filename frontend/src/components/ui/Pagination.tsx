import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems: number;
  itemsPerPage: number;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemsPerPage,
}) => {
  const [isMobile, setIsMobile] = React.useState(window.innerWidth < 768);

  React.useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const maxVisiblePages = isMobile ? 3 : 5;
  const showFirstLast = totalPages > maxVisiblePages;

  let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
  let endPage = startPage + maxVisiblePages - 1;
  if (endPage > totalPages) {
    endPage = totalPages;
    startPage = Math.max(1, endPage - maxVisiblePages + 1);
  }

  const pages: number[] = [];
  for (let i = startPage; i <= endPage; i++) pages.push(i);

  const startItemIdx = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItemIdx = Math.min(totalItems, currentPage * itemsPerPage);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between border-t border-border pt-4 gap-4 w-full">
      <span className="pagination-info">
        Showing {startItemIdx} to {endItemIdx} of {totalItems} entries
      </span>
      <ul className="pagination">
        {showFirstLast && (
          <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
            <button type="button" disabled={currentPage === 1} onClick={() => onPageChange(1)} className="page-link" title="First">
              <ChevronsLeft />
            </button>
          </li>
        )}
        <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
          <button type="button" disabled={currentPage === 1} onClick={() => onPageChange(currentPage - 1)} className="page-link" title="Previous">
            <ChevronLeft />
          </button>
        </li>
        {pages.map((p) => (
          <li key={p} className={`page-item ${p === currentPage ? 'active' : ''}`}>
            {p === currentPage ? (
              <span className="page-link">{p}</span>
            ) : (
              <button type="button" onClick={() => onPageChange(p)} className="page-link">{p}</button>
            )}
          </li>
        ))}
        <li className={`page-item ${currentPage === totalPages || totalPages === 0 ? 'disabled' : ''}`}>
          <button type="button" disabled={currentPage === totalPages || totalPages === 0} onClick={() => onPageChange(currentPage + 1)} className="page-link" title="Next">
            <ChevronRight />
          </button>
        </li>
        {showFirstLast && (
          <li className={`page-item ${currentPage === totalPages || totalPages === 0 ? 'disabled' : ''}`}>
            <button type="button" disabled={currentPage === totalPages || totalPages === 0} onClick={() => onPageChange(totalPages)} className="page-link" title="Last">
              <ChevronsRight />
            </button>
          </li>
        )}
      </ul>
    </div>
  );
};
