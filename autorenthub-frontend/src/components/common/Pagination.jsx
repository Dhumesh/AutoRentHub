import React from 'react';

const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
  showInfo = true,
  totalItems = 0, // This is your totalDocs
  itemsPerPage = 10 // This is your limit
}) => {

  // Function to generate page numbers with ellipses (unchanged)
  const getVisiblePages = () => {
    const delta = 2;
    const range = [];
    const rangeWithDots = [];
    let l; // Keep track of last added number

    range.push(1); // Always include the first page
    for (let i = Math.max(2, currentPage - delta); i <= Math.min(totalPages - 1, currentPage + delta); i++) {
        range.push(i);
    }
    if(totalPages > 1) { // Always include the last page if there's more than one
      range.push(totalPages);
    }

    range.forEach((i) => {
        if (l) {
            if (i - l === 2) { // If there's one page between, add it
                rangeWithDots.push(l + 1);
            } else if (i - l !== 1) { // If there's more than one page between, add dots
                rangeWithDots.push('...');
            }
        }
        rangeWithDots.push(i);
        l = i;
    });

    return rangeWithDots;
  };

  const visiblePages = totalPages > 1 ? getVisiblePages() : [];

  // Calculate start and end item numbers (unchanged)
  let startItem = 0;
  let endItem = 0;
  if (totalItems > 0) {
    startItem = (currentPage - 1) * itemsPerPage + 1;
    endItem = Math.min(currentPage * itemsPerPage, totalItems);
  }

  // Hide component entirely if only one page and info is off,
  // OR if there are no items at all.
  if ((totalPages <= 1 && !showInfo) || totalItems === 0) {
      // Still show the "0 results" message if info is enabled and no items
      if (showInfo && totalItems === 0) {
           return (
               <div className="flex items-center justify-between bg-white px-4 py-3 border-t border-gray-200">
                   <p className="text-sm text-gray-700">
                       Showing 0 results
                   </p>
               </div>
           );
      }
      return null; // Otherwise, hide pagination completely
  }


  return (
    <div className="flex flex-col sm:flex-row items-center justify-between bg-white px-4 py-3 border-t border-gray-200">
      {/* Info Section */}
      {showInfo && (
        <div className="flex-1"> {/* Removed breakpoint specifics for simplicity */}
          <p className="text-sm text-gray-700">
            {/* ✅ CORRECTED LOGIC: Check if totalItems > 0 */}
            {totalItems > 0 ? (
              <>
                Showing <span className="font-medium">{startItem}</span> to{' '}
                <span className="font-medium">{endItem}</span> of{' '}
                <span className="font-medium">{totalItems}</span> results
              </>
            ) : (
              'Showing 0 results' // Display this when no items
            )}
          </p>
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && ( // Only show controls if more than one page
        <div className="mt-3 sm:mt-0">
          <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
            {/* Previous button */}
            <button
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="sr-only">Previous</span>
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </button>

            {/* Page numbers */}
            {visiblePages.map((page, index) => {
              if (page === '...') {
                return (
                  <span
                    key={`dots-${index}`}
                    className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700"
                  >
                    ...
                  </span>
                );
              }
              const isCurrentPage = page === currentPage;
              return (
                <button
                  key={page}
                  onClick={() => onPageChange(page)}
                  className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                    isCurrentPage
                      ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                      : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  {page}
                </button>
              );
            })}

            {/* Next button */}
            <button
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="sr-only">Next</span>
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
            </button>
          </nav>
        </div>
      )}
    </div>
  );
};

export default Pagination;