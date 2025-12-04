import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import BookingCard from './BookingCard';
import LoadingSpinner from '../common/LoadingSpinner';
import Pagination from '../common/Pagination';
import ConfirmationModal from '../common/ConfirmationModal';
import { bookingService } from '../../services/bookingService';

const BookingList = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({
    page: 1,
    limit: 9,
    status: 'all'
  });
  const navigate = useNavigate();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    fetchBookings();
  }, [filters]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const response = await bookingService.getUserBookings(filters);
      setBookings(response.data);
      setPagination(response.pagination);
    } catch (error) {
      toast.error('Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusFilter = (status) => {
    setFilters({ ...filters, status, page: 1 });
  };

  const handlePageChange = (page) => {
    setFilters({ ...filters, page });
  };

  const handleUpdateBooking = (bookingId) => {
    navigate(`/my-bookings/${bookingId}/edit`);
  };

  const handleCancelBooking = (booking) => {
    setBookingToCancel(booking);
    setIsModalOpen(true);
  };

  // ✅ MODIFIED: Calls the correct service function based on payment status
  const confirmAndProcessCancellation = async () => {
    if (!bookingToCancel) return;

    setIsCancelling(true);
    const isPaid = ['confirmed', 'active'].includes(bookingToCancel.bookingStatus);

    try {
      if (isPaid) {
        // If paid, call the NEW request service
        await bookingService.requestCancellation(bookingToCancel._id);
        toast.info('Cancellation requested. Refund will be processed by admin.'); // Inform user
      } else {
        // If not paid, call the simple cancel service
        await bookingService.cancelBooking(bookingToCancel._id);
        toast.success('Booking cancelled successfully');
      }
      fetchBookings(); // Refresh the list
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to process cancellation request');
    } finally {
      setIsCancelling(false);
      setIsModalOpen(false);
      setBookingToCancel(null);
    }
  };

  if (loading && filters.page === 1) {
    return (
      <div className="flex justify-center items-center h-96">
        <LoadingSpinner />
      </div>
    );
  }

  const isPaidBooking = bookingToCancel && ['confirmed', 'active'].includes(bookingToCancel.bookingStatus);
  const modalMessage = isPaidBooking
    ? 'This is a paid booking. This action will submit a cancellation request to the admin for review and refund processing. Are you sure?' // Updated message
    : 'Are you sure you want to cancel this booking? This action cannot be undone.';
  const confirmButtonText = isPaidBooking ? 'Yes, Request Cancellation' : 'Yes, Cancel Booking';

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      {/* Header Section */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent mb-2">
              My Bookings
            </h1>
            <p className="text-gray-600 text-sm">
              Manage and track all your vehicle reservations
            </p>
          </div>
        </div>
        {/* Status Filter Pills */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <div className="flex flex-wrap gap-2">
            {['all', 'pending', 'confirmed', 'active', 'completed', 'cancelled', 'cancellation-requested'].map((status) => ( // Added new status
              <button
                key={status}
                onClick={() => handleStatusFilter(status)}
                className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 transform hover:scale-105 ${
                  filters.status === status
                    ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-500/30'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                {status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' ')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bookings Grid */}
      {bookings.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {bookings.map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                onCancel={() => handleCancelBooking(booking)}
                onUpdate={() => handleUpdateBooking(booking._id)}
              />
            ))}
          </div>
          {pagination.totalPages > 1 && (
            <div className="mt-10">
              <Pagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={handlePageChange}
              />
            </div>
          )}
        </>
      ) : (
        !loading && (
          <div className="text-center py-20 bg-gradient-to-br from-gray-50 to-white rounded-3xl shadow-sm border border-gray-100">
             {/* ... No Bookings Found content ... */}
          </div>
        )
      )}
      
      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirm={confirmAndProcessCancellation}
        title="Confirm Cancellation"
        message={modalMessage}
        confirmText={confirmButtonText} // Dynamic button text
        isLoading={isCancelling}
      />
    </div>
  );
};

export default BookingList;