import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { bookingService } from '../services/bookingService';
import ComplaintForm from '../components/complaint/ComplaintForm';
import LoadingSpinner from '../components/common/LoadingSpinner';

const FileComplaintPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const bookingIdFromUrl = searchParams.get('bookingId');

  const [loading, setLoading] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchUserBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const fetchUserBookings = async () => {
    try {
      setLoading(true);
      const response = await bookingService.getUserBookings();
      const completedBookings = response.data.filter(
        (b) => b.bookingStatus === 'completed' || b.bookingStatus === 'active'
      );
      setBookings(completedBookings);

      // If bookingId in URL, auto-select that booking
      if (bookingIdFromUrl) {
        const booking = completedBookings.find((b) => b._id === bookingIdFromUrl);
        if (booking) {
          setSelectedBooking(booking);
          setShowForm(true);
        }
      }
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectBooking = (booking) => {
    setSelectedBooking(booking);
    setShowForm(true);
  };

  const handleSuccess = () => {
    setShowForm(false);
    setSelectedBooking(null);
    navigate('/dashboard');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {!showForm ? (
          <>
            {/* Header */}
            <div className="mb-8">
              <button
                onClick={() => navigate(-1)}
                className="text-blue-600 hover:text-blue-700 flex items-center mb-4"
              >
                <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back
              </button>
              <h1 className="text-3xl font-bold text-gray-900">File a Complaint</h1>
              <p className="text-gray-600 mt-2">
                Select a booking to file a complaint about
              </p>
            </div>

            {/* Bookings List */}
            {bookings.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <svg
                  className="w-16 h-16 text-gray-400 mx-auto mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  No Eligible Bookings
                </h3>
                <p className="text-gray-600 mb-6">
                  You don't have any completed or active bookings to file a complaint about.
                </p>
                <button
                  onClick={() => navigate('/vehicles')}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
                >
                  Browse Vehicles
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {bookings.map((booking) => (
                  <div
                    key={booking._id}
                    className="bg-white rounded-lg shadow hover:shadow-lg transition cursor-pointer"
                    onClick={() => handleSelectBooking(booking)}
                  >
                    <img
                      src={
                        booking.vehicleId?.images?.[0]?.url ||
                        'https://via.placeholder.com/400x300'
                      }
                      alt={`${booking.vehicleId?.brand} ${booking.vehicleId?.model}`}
                      className="w-full h-48 object-cover rounded-t-lg"
                    />
                    <div className="p-4">
                      <h3 className="font-bold text-lg text-gray-900">
                        {booking.vehicleId?.brand} {booking.vehicleId?.model}
                      </h3>
                      <p className="text-sm text-gray-500 mb-2">
                        Booking ID: {booking.bookingId}
                      </p>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600">
                          {new Date(booking.startDate).toLocaleDateString()}
                        </span>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            booking.bookingStatus === 'completed'
                              ? 'bg-gray-200 text-gray-800'
                              : 'bg-green-100 text-green-800'
                          }`}
                        >
                          {booking.bookingStatus}
                        </span>
                      </div>
                      <button className="w-full mt-4 bg-amber-600 text-white py-2 rounded-lg hover:bg-amber-700 transition">
                        File Complaint
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            {/* Back Button */}
            <button
              onClick={() => setShowForm(false)}
              className="text-blue-600 hover:text-blue-700 flex items-center mb-6"
            >
              <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Bookings
            </button>

            {/* Complaint Form */}
            <ComplaintForm
              booking={selectedBooking}
              onClose={() => setShowForm(false)}
              onSuccess={handleSuccess}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default FileComplaintPage;
