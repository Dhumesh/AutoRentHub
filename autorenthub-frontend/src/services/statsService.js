import api from './api';

export const statsService = {
  getHomepageStats: async () => {
    try {
      const response = await api.get('/stats');
      return response.data;
    } catch (error) {
      // Re-throw the error to be handled by the component
      throw error.response?.data || error;
    }
  }
};