import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { complaintService } from '../../services/complaintService';
import { toast } from 'react-toastify';

const ComplaintForm = ({ booking, onClose, onSuccess }) => {
  const { user } = useAuth();
  
  // Form state
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    bookingId: booking?._id || '',
    category: '',
    details: '',
    evidence: null,
    preferredResolution: '',
    incidentDate: ''
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Complaint categories
  const categories = [
    'Vehicle Condition',
    'Billing Issue',
    'Staff Behavior',
    'Late Delivery',
    'Other'
  ];

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Handle file upload
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setErrors(prev => ({ ...prev, evidence: 'File size must be less than 5MB' }));
        return;
      }
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        setErrors(prev => ({ ...prev, evidence: 'Only JPG, PNG, and PDF files are allowed' }));
        return;
      }
      setFormData(prev => ({ ...prev, evidence: file }));
      setErrors(prev => ({ ...prev, evidence: '' }));
    }
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};

    if (!formData.category) {
      newErrors.category = 'Please select a complaint category';
    }

    if (!formData.details.trim()) {
      newErrors.details = 'Please provide complaint details';
    } else if (formData.details.trim().length < 20) {
      newErrors.details = 'Complaint details must be at least 20 characters';
    }

    if (!formData.incidentDate) {
      newErrors.incidentDate = 'Please select the date of incident';
    } else {
      const selectedDate = new Date(formData.incidentDate);
      const today = new Date();
      if (selectedDate > today) {
        newErrors.incidentDate = 'Incident date cannot be in the future';
      }
    }

    // Optional phone validation if provided
    if (formData.phone && !/^\+?[\d\s-()]{10,}$/.test(formData.phone)) {
      newErrors.phone = 'Please enter a valid phone number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    try {
      setSubmitting(true);

      // Prepare complaint data
      const complaintData = {
        bookingId: formData.bookingId,
        subject: `${formData.category} - Booking ${booking?.bookingId}`,
        message: `Category: ${formData.category}\n\nIncident Date: ${formData.incidentDate}\n\nDetails:\n${formData.details}${
          formData.phone ? `\n\nContact Phone: ${formData.phone}` : ''
        }${formData.preferredResolution ? `\n\nPreferred Resolution:\n${formData.preferredResolution}` : ''}`
      };

      // Note: File upload would require multipart/form-data and backend support
      // For now, we'll submit without the file
      // TODO: Implement file upload with FormData if backend supports it

      await complaintService.create(complaintData);

      toast.success('Complaint submitted successfully! We will review it shortly.');
      
      // Reset form
      setFormData({
        name: user?.name || '',
        email: user?.email || '',
        phone: '',
        bookingId: booking?._id || '',
        category: '',
        details: '',
        evidence: null,
        preferredResolution: '',
        incidentDate: ''
      });

      // Call success callback
      if (onSuccess) onSuccess();
      if (onClose) onClose();

    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit complaint. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg max-w-2xl mx-auto max-h-[90vh] flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 rounded-t-lg flex-shrink-0">
        <h2 className="text-2xl font-bold">Submit a Complaint</h2>
        <p className="text-blue-100 text-sm mt-1">
          We take your concerns seriously. Please provide detailed information.
        </p>
      </div>

      {/* Form - Scrollable */}
      <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
        
        {/* Name and Email (Read-only) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              readOnly
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Email Address <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              readOnly
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
            />
          </div>
        </div>

        {/* Phone Number (Optional) */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Phone Number <span className="text-gray-400 text-xs">(Optional)</span>
          </label>
          <input
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="e.g., +1 234 567 8900"
            className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
              errors.phone ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
        </div>

        {/* Booking ID (Read-only) */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Booking ID <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={booking?.bookingId || 'N/A'}
            readOnly
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
          />
        </div>

        {/* Complaint Category */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Complaint Category <span className="text-red-500">*</span>
          </label>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
              errors.category ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            <option value="">-- Select a category --</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category}</p>}
        </div>

        {/* Date of Incident */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Date of Incident <span className="text-red-500">*</span>
          </label>
          <input
            type="date"
            name="incidentDate"
            value={formData.incidentDate}
            onChange={handleChange}
            max={new Date().toISOString().split('T')[0]}
            className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
              errors.incidentDate ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.incidentDate && <p className="text-red-500 text-xs mt-1">{errors.incidentDate}</p>}
        </div>

        {/* Complaint Details */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Complaint Details <span className="text-red-500">*</span>
          </label>
          <textarea
            name="details"
            value={formData.details}
            onChange={handleChange}
            rows={6}
            placeholder="Please describe your complaint in detail. Include specific information about what happened, when, and any relevant circumstances..."
            maxLength={2000}
            className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none ${
              errors.details ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          <div className="flex justify-between items-center mt-1">
            {errors.details ? (
              <p className="text-red-500 text-xs">{errors.details}</p>
            ) : (
              <p className="text-gray-500 text-xs">Minimum 20 characters required</p>
            )}
            <p className="text-gray-400 text-xs">{formData.details.length}/2000</p>
          </div>
        </div>

        {/* Upload Evidence */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Upload Evidence <span className="text-gray-400 text-xs">(Optional - JPG, PNG, PDF, max 5MB)</span>
          </label>
          <div className="relative">
            <input
              type="file"
              accept="image/jpeg,image/png,image/jpg,application/pdf"
              onChange={handleFileChange}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
            />
          </div>
          {formData.evidence && (
            <p className="text-green-600 text-xs mt-1 flex items-center">
              <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              {formData.evidence.name}
            </p>
          )}
          {errors.evidence && <p className="text-red-500 text-xs mt-1">{errors.evidence}</p>}
        </div>

        {/* Preferred Resolution */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Preferred Resolution <span className="text-gray-400 text-xs">(Optional)</span>
          </label>
          <textarea
            name="preferredResolution"
            value={formData.preferredResolution}
            onChange={handleChange}
            rows={3}
            placeholder="What would you like us to do to resolve this issue? (e.g., refund, replacement, apology, etc.)"
            maxLength={500}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none"
          />
          <p className="text-gray-400 text-xs mt-1">{formData.preferredResolution.length}/500</p>
        </div>

        {/* Info Note */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex">
            <svg className="w-5 h-5 text-blue-600 mr-3 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div className="text-sm text-blue-800">
              <p className="font-semibold mb-1">What happens next?</p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li>Your complaint will be reviewed by our support team within 24-48 hours</li>
                <li>You'll receive updates via email and in your dashboard</li>
                <li>We'll work to resolve your issue as quickly as possible</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Buttons - Sticky at bottom */}
        <div className="flex gap-3 pt-4 border-t sticky bottom-0 bg-white pb-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex-1 px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-semibold hover:bg-gray-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {submitting ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Submitting...
              </>
            ) : (
              'Submit Complaint'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ComplaintForm;
