import React from 'react';

const PrivacyPolicy = () => {
  return (
    <div className="bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 bg-white p-8 rounded-lg shadow-md">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Privacy Policy</h1>
        <div className="prose max-w-none text-gray-600">
          <p>Last Updated: October 22, 2025</p>
          <p>Your privacy is important to us. It is AutoRentHub's policy to respect your privacy regarding any information we may collect from you across our website.</p>
          
          <h2 className="text-xl font-semibold text-gray-800 mt-6 mb-2">1. Information We Collect</h2>
          <p>We only ask for personal information when we truly need it to provide a service to you. We collect it by fair and lawful means, with your knowledge and consent. We also let you know why we’re collecting it and how it will be used.</p>
          
          <h2 className="text-xl font-semibold text-gray-800 mt-6 mb-2">2. How We Use Your Information</h2>
          <p>We use the information we collect to operate, maintain, and provide our services, including processing your transactions, sending you confirmations and updates, and responding to your comments, questions, and requests for customer service.</p>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;