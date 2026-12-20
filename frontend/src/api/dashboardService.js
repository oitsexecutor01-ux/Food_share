import axiosClient from './axiosClient';

const dashboardService = {
  async getStats(mode) {
    const { data } = await axiosClient.get('/dashboard/stats', {
      params: mode ? { mode } : undefined,
    });
    return data;
  },

  async getHistory(mode) {
    const { data } = await axiosClient.get('/dashboard/history', {
      params: mode ? { mode } : undefined,
    });
    return data;
  },

  async getAnalytics(mode) {
    const { data } = await axiosClient.get('/dashboard/analytics', {
      params: mode ? { mode } : undefined,
    });
    return data;
  },
};

export default dashboardService;
