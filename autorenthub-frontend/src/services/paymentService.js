import api from './api';

const paymentService = {
  // Create payment intent (Unchanged)
  createPaymentIntent: async (bookingId, amount) => {
    try {
      const response = await api.post('/payments/create-intent', {
        bookingId,
        amount,
        currency: 'usd'
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Confirm payment (Unchanged)
  confirmPayment: async (paymentIntentId) => {
    try {
      const response = await api.post('/payments/confirm', {
        paymentIntentId
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Send payment OTP (Unchanged)
  sendPaymentOtp: async (bookingId) => {
    try {
      const response = await api.post(`/payments/send-otp/${bookingId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Verify OTP & confirm payment (Unchanged)
  confirmPaymentWithOtp: async (bookingId, otp, paymentIntentId) => {
    try {
      const response = await api.post('/payments/confirm-with-otp', {
        otp,
        paymentIntentId
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get current user's payment history (Unchanged)
  getPaymentHistory: async (page = 1, limit = 10) => {
    try {
      const response = await api.get(`/payments/history?page=${page}&limit=${limit}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get single payment details (Unchanged)
  getPaymentDetails: async (paymentId) => {
    try {
      const response = await api.get(`/payments/${paymentId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // --- ✅ NEW FUNCTIONS FOR ADMIN PANEL ---

  // Get all payments for the admin dashboard
  getAllPayments: async (params = {}) => {
    try {
      const response = await api.get('/payments/all', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Process a refund for a specific payment
  processRefund: async (paymentId, refundData) => {
    try {
      // refundData is an object, e.g., { reason: 'Customer request' }
      const response = await api.post(`/payments/${paymentId}/refund`, refundData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Generate payment report
getPaymentSummary: async () => {
    try {
      const response = await api.get('/payments/summary');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },
};

export default paymentService;