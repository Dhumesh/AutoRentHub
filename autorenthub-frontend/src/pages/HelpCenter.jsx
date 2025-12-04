import React from 'react';

const HelpCenter = () => {
  return (
    <div className="bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 bg-white p-8 rounded-lg shadow-md">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Help Center</h1>
        
        <div className="space-y-8">
          <div>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">How do I book a vehicle?</h2>
            <p className="text-gray-600">
              You can book a vehicle by navigating to our 'Browse Vehicles' page, selecting a vehicle, choosing your desired dates and times, and completing the payment process.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">What is the cancellation policy?</h2>
            <p className="text-gray-600">
              You can cancel your booking for a full refund up to 24 hours before your pickup time. Cancellations made within 24 hours of pickup are non-refundable. You can cancel a booking from your "My Bookings" page.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">What documents do I need for pickup?</h2>
            <p className="text-gray-600">
              Please bring a valid driver's license, your national ID or passport, and the credit card used for the booking.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpCenter;