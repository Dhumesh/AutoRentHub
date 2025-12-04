import React, { useState, useEffect, useRef } from 'react'; // Import useRef
import { adminService } from '../../services/adminService';
import LoadingSpinner from '../common/LoadingSpinner';
import Pagination from '../common/Pagination';
import ConfirmationModal from '../common/ConfirmationModal'; // Import ConfirmationModal
import { toast } from 'react-toastify';
import { CSVLink } from 'react-csv'; // Import CSVLink

const BookingManagement = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    status: 'all'
    // Add search filter here if needed later
  });
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [statusUpdate, setStatusUpdate] = useState({ status: '', staffNotes: '' });

  // State for CSV Download Modal
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [csvData, setCsvData] = useState([]);
  const csvLinkRef = useRef(null); // Ref for the hidden CSVLink

  useEffect(() => {
    fetchBookings();
  }, [filters]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const response = await adminService.getAllBookings(filters);
      setBookings(response.data);
      setPagination(response.pagination);
      prepareCsvData(response.data); // Prepare CSV data on fetch
    } catch (error) {
      toast.error('Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  };

  // Status update logic
  const handleStatusUpdate = async (bookingId) => {
    try {
      setLoading(true); // Indicate loading during status update
      await adminService.updateBookingStatus(bookingId, statusUpdate.status, statusUpdate.staffNotes);
      toast.success('Booking status updated successfully');
      setSelectedBooking(null);
      setStatusUpdate({ status: '', staffNotes: '' });
      fetchBookings(); // Refetch bookings after update
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update booking status');
      setLoading(false); // Ensure loading stops even on error
    }
    // setLoading(false) is handled in fetchBookings' finally block
  };

  // Status color logic
  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-blue-100 text-blue-800';
      case 'active': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-purple-100 text-purple-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'cancellation-requested': return 'bg-orange-100 text-orange-800'; // Added new status color
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Function to format data for CSV
  const prepareCsvData = (bookingsData) => {
    const dataForCsv = bookingsData.map(b => ({
      'Booking ID': b.bookingId,
      'Customer Name': b.userId?.name || 'N/A',
      'Customer Email': b.userId?.email || 'N/A',
      'Vehicle': `${b.vehicleId?.brand || ''} ${b.vehicleId?.model || ''}`,
      'Plate Number': b.vehicleId?.plateNumber || 'N/A',
      'Start Date': new Date(b.startDate).toLocaleDateString(),
      'End Date': new Date(b.endDate).toLocaleDateString(),
      'Amount': b.totalAmount?.toFixed(2) || '0.00',
      'Status': b.bookingStatus,
      'Pickup Location': b.pickupLocation,
      'Return Location': b.returnLocation,
      'Cancellation Reason': b.cancellationReason || '',
      'Staff Notes': b.staffNotes || ''
    }));
    setCsvData(dataForCsv);
  };

  // Headers for CSV file
  const csvHeaders = [
    { label: "Booking ID", key: "Booking ID" },
    { label: "Customer Name", key: "Customer Name" },
    { label: "Customer Email", key: "Customer Email" },
    { label: "Vehicle", key: "Vehicle" },
    { label: "Plate Number", key: "Plate Number" },
    { label: "Start Date", key: "Start Date" },
    { label: "End Date", key: "End Date" },
    { label: "Amount ($)", key: "Amount" },
    { label: "Status", key: "Status" },
    { label: "Pickup Location", key: "Pickup Location" },
    { label: "Return Location", key: "Return Location" },
    { label: "Cancellation Reason", key: "Cancellation Reason" },
    { label: "Staff Notes", key: "Staff Notes" },
  ];

  // Function to trigger download after confirmation
  const handleConfirmDownload = () => {
    setIsCsvModalOpen(false);
    setTimeout(() => {
      if (csvLinkRef.current) {
        csvLinkRef.current.link.click();
      }
    }, 100);
  };

  // Show main loading spinner only on initial load or when refetching page 1
  if (loading && filters.page === 1) return <LoadingSpinner message="Loading bookings..." />;

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Booking Management</h1>
          <p className="text-gray-600 text-sm mt-1">Manage all vehicle bookings</p>
        </div>
        {/* Download CSV Button */}
        <button
          onClick={() => setIsCsvModalOpen(true)}
          className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-semibold hover:bg-green-700 whitespace-nowrap transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={loading || csvData.length === 0}
        >
          Download CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-gray-50 rounded-lg p-4 mb-6 border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="cancellation-requested">Cancellation Requested</option> {/* Added new status */}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Items per page</label>
            <select
              value={filters.limit}
              onChange={(e) => setFilters({ ...filters, limit: parseInt(e.target.value), page: 1 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
          {/* Add Search Input Here if needed */}
        </div>
      </div>

      {/* Bookings Table */}
      <div className="overflow-hidden border border-gray-200 rounded-lg">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Booking ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vehicle</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dates</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading && bookings.length === 0 ? ( // Show loading indicator within table body if fetching updates
                  <tr><td colSpan="7"><LoadingSpinner message="Loading..."/></td></tr>
              ) : bookings.length === 0 ? (
                  <tr><td colSpan="7" className="text-center py-10 text-gray-500">No bookings found matching criteria.</td></tr>
              ) : (
                bookings.map((booking) => (
                  <tr key={booking._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{booking.bookingId}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{booking.userId?.name}</div>
                        <div className="text-sm text-gray-500">{booking.userId?.email}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{booking.vehicleId?.brand} {booking.vehicleId?.model}</div>
                        <div className="text-sm text-gray-500">{booking.vehicleId?.plateNumber}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        <div>From: {new Date(booking.startDate).toLocaleDateString()}</div>
                        <div>To: {new Date(booking.endDate).toLocaleDateString()}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${booking.totalAmount?.toFixed(2) || 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(booking.bookingStatus)}`}>
                        {booking.bookingStatus.replace('-', ' ')} {/* Replace hyphen for display */}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => {
                          setSelectedBooking(booking);
                          setStatusUpdate({ status: booking.bookingStatus, staffNotes: booking.staffNotes || '' });
                        }}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        Update Status
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

         {/* Pagination */}
         {pagination && pagination.totalPages > 1 && !loading && (
           <div className="p-4 border-t border-gray-200">
             <Pagination
               currentPage={pagination.page}
               totalPages={pagination.totalPages}
               onPageChange={(page) => setFilters({ ...filters, page })}
               totalItems={pagination.totalDocs}
               itemsPerPage={filters.limit}
             />
           </div>
         )}
      </div>

      {/* Status Update Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Update Booking Status - {selectedBooking.bookingId}
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={statusUpdate.status}
                  onChange={(e) => setStatusUpdate({ ...statusUpdate, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="cancellation-requested">Cancellation Requested</option> {/* Added status */}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Staff Notes (Optional)</label>
                <textarea
                  value={statusUpdate.staffNotes}
                  onChange={(e) => setStatusUpdate({ ...statusUpdate, staffNotes: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Add notes about this status update..."
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                type="button" // Important for forms
                onClick={() => {
                  setSelectedBooking(null);
                  setStatusUpdate({ status: '', staffNotes: '' });
                }}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
              >
                Cancel
              </button>
              <button
                type="button" // Important for forms
                onClick={() => handleStatusUpdate(selectedBooking._id)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                disabled={loading} // Disable button while updating
              >
                {loading ? 'Updating...' : 'Update Status'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSV Download Confirmation Modal */}
      <ConfirmationModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        onConfirm={handleConfirmDownload}
        title="Confirm Download"
        message={`Download a CSV report of the ${csvData.length} bookings currently displayed?`}
        confirmText="Yes, Download CSV"
        cancelText="Cancel"
      />

      {/* Hidden CSVLink for programmatic download */}
      <div style={{ display: 'none' }}>
        <CSVLink
          ref={csvLinkRef}
          data={csvData}
          headers={csvHeaders}
          filename={`bookings-report-${new Date().toISOString().split('T')[0]}.csv`}
          target="_blank"
        />
      </div>
    </div>
  );
};

export default BookingManagement;