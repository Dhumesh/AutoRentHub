import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import ComplaintForm from '../complaint/ComplaintForm';

const BookingCard = ({ booking, onCancel, onUpdate }) => {

  // Helper function to assign color badges based on booking status
  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-blue-100 text-blue-800';
      case 'active': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-gray-200 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'cancellation-requested': return 'bg-orange-100 text-orange-800'; // Added for refund requests
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  // Extract vehicle info safely (fallback if null)
  const vehicle = booking.vehicleId || {};

  // React state hooks to manage complaint form visibility
  const [isComplaintOpen, setComplaintOpen] = useState(false);

  return (
    <>
    {/* === CARD WRAPPER === */}
    <div className="bg-white rounded-lg shadow-md overflow-hidden flex flex-col transition-all duration-300 hover:shadow-xl hover:-translate-y-1">

      {/* --- VEHICLE IMAGE --- */}
      <img
        src={vehicle.images?.[0]?.url || 'https://via.placeholder.com/400x300'}
        alt={`${vehicle.brand} ${vehicle.model}`}
        className="w-full h-48 object-cover"
      />

      {/* --- BOOKING DETAILS --- */}
      <div className="p-6 flex-grow flex flex-col">

        {/* Title & Status Badge */}
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-xl font-bold text-gray-900">
            {vehicle.brand} {vehicle.model}
          </h3>
          <span className={`px-3 py-1 text-xs font-semibold rounded-full capitalize ${getStatusColor(booking.bookingStatus)}`}>
            {booking.bookingStatus.replace('-', ' ')}
          </span>
        </div>

        {/* Booking ID */}
        <p className="text-sm text-gray-500 mb-4">Booking ID: {booking.bookingId}</p>

        {/* Pickup and Return Dates */}
        <div className="grid grid-cols-2 gap-4 text-sm text-gray-700 mb-4">
          <div>
            <p className="font-semibold">Pickup</p>
            <p>{new Date(booking.startDate).toLocaleDateString()}</p>
            <p className="text-xs text-gray-500">{new Date(booking.startDate).toLocaleTimeString()}</p>
          </div>
          <div>
            <p className="font-semibold">Return</p>
            <p>{new Date(booking.endDate).toLocaleDateString()}</p>
            <p className="text-xs text-gray-500">{new Date(booking.endDate).toLocaleTimeString()}</p>
          </div>
        </div>

        {/* --- AMOUNT + ACTION BUTTONS --- */}
        <div className="mt-auto pt-4 border-t">
          <p className="text-lg font-bold text-right text-gray-800">${booking.totalAmount.toFixed(2)}</p>

          <div className="mt-4 flex space-x-2">
            
            {/* ==================== CONDITIONAL BUTTON LOGIC ==================== */}

            {/* If booking is COMPLETED, allow Review & Complaint */}
            {booking.bookingStatus === 'completed' ? (
              <div className="w-full flex gap-2">
                {/* Review Link redirects to Vehicle page */}
                <Link
                  to={`/vehicles/${vehicle._id}`}
                  className="flex-1 text-center bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors text-sm font-medium"
                >
                  Write a Review
                </Link>

                {/* Open Complaint Form */}
                <button
                  onClick={() => setComplaintOpen(true)}
                  className="flex-1 text-center bg-amber-600 text-white px-4 py-2 rounded-md hover:bg-amber-700 transition-colors text-sm font-medium"
                >
                  File Complaint
                </button>
              </div>
            ) : (
              // For all other statuses, show View, Update, Cancel
              <>
                <Link
                  to={`/my-bookings/${booking._id}`}
                  className="flex-1 text-center bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors text-sm font-medium"
                >
                  View Details
                </Link>
                
                {/* Only allow Update and Cancel for editable bookings */}
                {['pending', 'confirmed', 'active', 'cancellation-requested'].includes(booking.bookingStatus) && (
                  <>
                    <button
                      onClick={() => onUpdate(booking._id)}
                      disabled={booking.bookingStatus === 'active' || booking.bookingStatus === 'cancellation-requested'}
                      className="flex-1 text-center bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Update
                    </button>

                    <button
                      onClick={() => onCancel(booking)} // Pass the whole booking object
                      disabled={booking.bookingStatus === 'cancellation-requested'}
                      className="flex-1 text-center bg-red-100 text-red-700 px-4 py-2 rounded-md hover:bg-red-200 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Cancel
                    </button>
                  </>
                )}
              </>
            )}
            {/* ==================== END CONDITIONAL LOGIC ==================== */}
          </div>
        </div>
      </div>
    </div>

    {/* === COMPLAINT FORM MODAL === */}
    {isComplaintOpen && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
        <div className="my-8">
          <ComplaintForm
            booking={booking}
            onClose={() => setComplaintOpen(false)}
            onSuccess={() => {
              setComplaintOpen(false);
            }}
          />
        </div>
      </div>
    )}
    </>
  );
};

export default BookingCard;