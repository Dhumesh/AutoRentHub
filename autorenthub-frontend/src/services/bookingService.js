import api from './api';

export const bookingService = {
  // Create a new booking
  createBooking: async (bookingData) => {
    const response = await api.post('/bookings', bookingData);
    return response.data;
  },

  // Get a single booking
  getBooking: async (bookingId) => {
    const response = await api.get(`/bookings/${bookingId}`);
    return response.data;
  },

  // Get all bookings for the current user
  getUserBookings: async (params = {}) => {
    const response = await api.get('/bookings', { params });
    return response.data;
  },

  // Update a booking
  updateBooking: async (bookingId, updateData) => {
    const response = await api.put(`/bookings/${bookingId}`, updateData);
    return response.data;
  },

  // Cancel a non-paid booking
  cancelBooking: async (bookingId) => {
    const response = await api.put(`/bookings/${bookingId}/cancel`);
    return response.data;
  },

  // ✅ RENAMED & UPDATED: Request cancellation for a paid booking
  requestCancellation: async (bookingId) => {
    // Calls the updated backend route
    const response = await api.put(`/bookings/${bookingId}/request-cancellation`);
    return response.data;
  },

  // Check vehicle availability
  checkAvailability: async (vehicleId, startDate, endDate) => {
    try {
      const response = await api.get(`/vehicles/${vehicleId}/availability`, {
        params: { startDate, endDate }
      });
      return response.data;
    } catch (error) {
        console.error('API Error during checkAvailability:', error);
        throw error;
    }
  },
  // ✅ ADD THIS NEW FUNCTION
  updateAndPay: async (updateData) => {
    // We send the bookingId in the body now, not the URL
    const response = await api.put(`/bookings/update-and-pay`, updateData);
    return response.data;
  }
};