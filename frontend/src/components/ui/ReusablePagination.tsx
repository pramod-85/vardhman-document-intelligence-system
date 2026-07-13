import React, { useState, useEffect } from 'react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems: number;
  itemsPerPage: number;
}

export const ReusablePagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemsPerPage
}) => {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const maxVisiblePages = isMobile ? 3 : 5;
  const showFirstLast = totalPages > maxVisiblePages;

  // Calculate the window of numbered pages to show
  let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
  let endPage = startPage + maxVisiblePages - 1;

  if (endPage > totalPages) {
    endPage = totalPages;
    startPage = Math.max(1, endPage - maxVisiblePages + 1);
  }

  const pages: number[] = [];
  for (let i = startPage; i <= endPage; i++) {
    pages.push(i);
  }

  const startItemIdx = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItemIdx = Math.min(totalItems, currentPage * itemsPerPage);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between border-t border-border pt-4 text-sm text-text-muted font-sans gap-4 w-full">
      <span>
        Showing {startItemIdx} to {endItemIdx} of {totalItems} entries
      </span>
      <div className="flex items-center gap-1.5 select-none text-xs animate-in fade-in duration-200">
        {/* First Page Button */}
        {showFirstLast && (
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => onPageChange(1)}
            className="bg-card-bg border border-border hover:border-primary hover:text-text-dark px-2 py-1.5 rounded disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-text-muted transition-all cursor-pointer font-semibold"
            title="First Page"
          >
            |&lt;
          </button>
        )}

        {/* Previous Page Button */}
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="bg-card-bg border border-border hover:border-primary hover:text-text-dark px-2.5 py-1.5 rounded disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-text-muted transition-all cursor-pointer font-semibold"
          title="Previous Page"
        >
          &lt;
        </button>

        {/* Numbered Page Buttons */}
        {pages.map((p) => {
          const isCurrent = p === currentPage;
          return isCurrent ? (
            <span
              key={p}
              className="bg-primary border border-primary text-text-dark font-bold px-3 py-1.5 rounded select-none cursor-default"
            >
              {p}
            </span>
          ) : (
            <button
              type="button"
              key={p}
              onClick={() => onPageChange(p)}
              className="bg-card-bg border border-border hover:border-primary hover:text-text-dark px-3 py-1.5 rounded transition-all cursor-pointer font-semibold"
            >
              {p}
            </button>
          );
        })}

        {/* Next Page Button */}
        <button
          type="button"
          disabled={currentPage === totalPages || totalPages === 0}
          onClick={() => onPageChange(currentPage + 1)}
          className="bg-card-bg border border-border hover:border-primary hover:text-text-dark px-2.5 py-1.5 rounded disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-text-muted transition-all cursor-pointer font-semibold"
          title="Next Page"
        >
          &gt;
        </button>

        {/* Last Page Button */}
        {showFirstLast && (
          <button
            type="button"
            disabled={currentPage === totalPages || totalPages === 0}
            onClick={() => onPageChange(totalPages)}
            className="bg-card-bg border border-border hover:border-primary hover:text-text-dark px-2 py-1.5 rounded disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-text-muted transition-all cursor-pointer font-semibold"
            title="Last Page"
          >
            &gt;|
          </button>
        )}
      </div>
    </div>
  );
};
