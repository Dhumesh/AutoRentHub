import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { bookingService } from '../services/bookingService';
import UpdateBookingForm from '../components/booking/UpdateBookingForm';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { toast } from 'react-toastify';
import { Elements } from '@stripe/react-stripe-js'; // ✅ 1. IMPORT STRIPE
import { loadStripe } from '@stripe/stripe-js';

// ✅ 2. INITIALIZE STRIPE OUTSIDE THE COMPONENT
const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY);

const UpdateBookingPage = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch the specific booking details when the page loads
    const fetchBooking = async () => {
      try {
        setLoading(true);
        const response = await bookingService.getBooking(bookingId);
        setBooking(response.data.booking);
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to fetch booking details.');
        navigate('/my-bookings'); // Go back if booking can't be fetched
      } finally {
        setLoading(false);
      }
    };

    fetchBooking();
  }, [bookingId, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <LoadingSpinner message="Loading booking details..." />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-xl text-gray-700">Booking not found.</p>
      </div>
    );
  }

  // Once loaded, render the form with the booking data
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      {/* ✅ 3. WRAP YOUR FORM WITH THE STRIPE ELEMENTS PROVIDER */}
      <Elements stripe={stripePromise}>
        <UpdateBookingForm booking={booking} />
      </Elements>
    </div>
  );
};

export default UpdateBookingPage;