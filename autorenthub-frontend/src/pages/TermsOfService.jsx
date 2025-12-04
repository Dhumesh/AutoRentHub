import React from 'react';

const TermsOfService = () => {
  return (
    <div className="bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 bg-white p-8 rounded-lg shadow-md">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Terms of Service</h1>
        <div className="prose max-w-none text-gray-600">
          <p>Last Updated: October 22, 2025</p>
          
          <h2 className="text-xl font-semibold text-gray-800 mt-6 mb-2">1. Acceptance of Terms</h2>
          <p>By accessing and using the AutoRentHub website and services, you accept and agree to be bound by the terms and provision of this agreement.</p>
          
          <h2 className="text-xl font-semibold text-gray-800 mt-6 mb-2">2. Booking and Payment</h2>
          <p>All bookings are subject to vehicle availability. A valid payment method is required for all reservations. You agree to pay all fees and charges incurred in connection with your bookings.</p>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;