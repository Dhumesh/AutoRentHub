import React from 'react';

const ContactUs = () => {
  return (
    <div className="bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 bg-white p-8 rounded-lg shadow-md">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Contact Us</h1>
        <p className="text-gray-600 mb-8">
          Have questions? We're here to help! Reach out to us through any of the channels below.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">Email Support</h2>
            <p className="text-gray-600">For general inquiries and support, please email us at:</p>
            <a href="mailto:support@autorenthub.com" className="text-blue-600 hover:underline">support@autorenthub.com</a>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">Phone Support</h2>
            <p className="text-gray-600">You can call our support line 24/7:</p>
            <a href="tel:+94112233445" className="text-blue-600 hover:underline">+94 (11) 223-3445</a>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">Our Office</h2>
            <p className="text-gray-600">
              AutoRentHub HQ<br />
              123 Galle Road,<br />
              Colombo 03, Sri Lanka
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactUs;