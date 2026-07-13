/**
 * Standard client-side sorting and pagination helper.
 * Sorting is performed by 'id' descending (newest first).
 */
export interface PaginatedResult<T> {
  paginatedItems: T[];
  startSrNo: number;
  endSrNo: number;
  totalItems: number;
  totalPages: number;
}

export function getClientPaginatedData<T extends { id: number }>(
  items: T[],
  currentPage: number,
  itemsPerPage: number = 10
): PaginatedResult<T> {
  // 1. Sort by id descending
  const sorted = [...items].sort((a, b) => b.id - a.id);
  const totalItems = sorted.length;
  const totalPages = Math.max(Math.ceil(totalItems / itemsPerPage), 1);
  const safePage = Math.min(Math.max(currentPage, 1), totalPages);
  
  // 2. Slice for page
  const startIndex = (safePage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
  const paginatedItems = sorted.slice(startIndex, endIndex);
  
  // 3. Serial Number bounds
  const startSrNo = totalItems === 0 ? 0 : startIndex + 1;
  const endSrNo = endIndex;
  
  return {
    paginatedItems,
    startSrNo,
    endSrNo,
    totalItems,
    totalPages
  };
}
