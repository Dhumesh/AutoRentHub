import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { toast } from 'react-toastify';
import paymentService from '../../services/paymentService';
import LoadingSpinner from '../common/LoadingSpinner';

const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY);

const CheckoutForm = ({ booking, onPaymentSuccess, onPaymentError }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [clientSecret, setClientSecret] = useState('');
  
  // --- NEW STATE FOR OTP FLOW ---
  const [step, setStep] = useState('details'); // 'details' or 'otp'
  const [otp, setOtp] = useState('');
  const [paymentIntentId, setPaymentIntentId] = useState(null);
  
  // This useEffect remains the same
  useEffect(() => {
    if (booking) {
      createPaymentIntent();
    }
  }, [booking]);

  const createPaymentIntent = async () => {
    try {
      setLoading(true);
      const response = await paymentService.createPaymentIntent(booking._id, booking.totalAmount);
      setClientSecret(response.data.clientSecret);
    } catch (error) {
      toast.error(error.message || 'Failed to initialize payment');
      onPaymentError(error);
    } finally {
      setLoading(false);
    }
  };

  // --- MODIFIED: This now handles the FIRST step (Card Details) ---
  const handleCardSubmit = async (event) => {
    event.preventDefault();
    if (!stripe || !elements || !clientSecret) return;
    setLoading(true);

    const cardElement = elements.getElement(CardElement);
    try {
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            name: booking.userId?.name || 'Customer',
            email: booking.userId?.email || '',
          },
        },
      });

      if (error) {
        toast.error(error.message);
        onPaymentError(error);
      } else if (paymentIntent.status === 'succeeded') {
        // Payment succeeded with Stripe, now send OTP before confirming with our backend
        setPaymentIntentId(paymentIntent.id); // Save the payment intent ID
        await paymentService.sendPaymentOtp(booking._id); // Call backend to send OTP email
        toast.info('An OTP has been sent to your email.');
        setStep('otp'); // Move to the OTP entry screen
      }
    } catch (error) {
      toast.error(error.message || 'Payment failed');
      onPaymentError(error);
    } finally {
      setLoading(false);
    }
  };

  // --- NEW: This handles the SECOND step (OTP Verification) ---
  const handleOtpSubmit = async (event) => {
    event.preventDefault();
    if (!otp || !paymentIntentId) return;
    setLoading(true);

    try {
      // Call the new backend endpoint to verify OTP and confirm payment
      const confirmResponse = await paymentService.confirmPaymentWithOtp(booking._id, otp, paymentIntentId);
      
      toast.success('Payment successful! Confirmation email sent.');
      onPaymentSuccess({
        paymentDetails: confirmResponse.data.payment
      });
    } catch (error) {
      toast.error(error.message || 'OTP verification failed.');
      onPaymentError(error);
      // Optional: uncomment to go back to the card details view on failure
      // setStep('details');
    } finally {
      setLoading(false);
    }
  };

  const cardElementOptions = { /* ... your existing options ... */ };

  if (loading && !clientSecret) {
    return <LoadingSpinner message="Initializing payment..." />;
  }

  // --- RENDER UI BASED ON THE CURRENT STEP ---
  return (
    <>
      {step === 'details' && (
        <form onSubmit={handleCardSubmit} className="space-y-6">
          {/* ... Your existing JSX for card details, booking info, and 'Pay' button ... */}
           <div className="bg-gray-50 p-4 rounded-lg">
             <h3 className="text-lg font-semibold mb-2">Payment Details</h3>
             {/* ... */}
           </div>
           <div className="space-y-4">
             <label className="block text-sm font-medium text-gray-700">Card Information</label>
             <div className="border border-gray-300 rounded-md p-3 bg-white">
               <CardElement options={cardElementOptions} />
             </div>
           </div>
           <button type="submit" disabled={!stripe || loading} className="w-full py-3 px-4 rounded-md font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:bg-gray-400">
             {loading ? 'Processing...' : `Pay $${booking.totalAmount}`}
           </button>
        </form>
      )}

      {step === 'otp' && (
        <form onSubmit={handleOtpSubmit} className="space-y-6">
          <div className="text-center">
            <h3 className="text-lg font-semibold">Enter Verification Code</h3>
            <p className="text-sm text-gray-600 mt-2">A 6-digit OTP has been sent to your email.</p>
          </div>
          <div>
            <label htmlFor="otp" className="block text-sm font-medium text-gray-700 sr-only">OTP</label>
            <input
              id="otp"
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter 6-digit OTP"
              maxLength="6"
              className="mt-1 block w-full px-3 py-2 text-center text-2xl tracking-widest border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <button type="submit" disabled={loading} className="w-full py-3 px-4 rounded-md font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:bg-gray-400">
            {loading ? 'Verifying...' : 'Confirm & Complete Payment'}
          </button>
        </form>
      )}
    </>
  );
};

// This wrapper component remains the same
const StripePayment = ({ booking, onPaymentSuccess, onPaymentError }) => {
  return (
    <Elements stripe={stripePromise}>
      <CheckoutForm
        booking={booking}
        onPaymentSuccess={onPaymentSuccess}
        onPaymentError={onPaymentError}
      />
    </Elements>
  );
};

export default StripePayment;