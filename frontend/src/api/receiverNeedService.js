import axiosClient from './axiosClient';

const receiverNeedService = {
  async getNeeds(params = {}) {
    const { data } = await axiosClient.get('/receiver-needs', { params });
    return data;
  },

  async createNeed(payload) {
    const { data } = await axiosClient.post('/receiver-needs', payload);
    return data;
  },

  async donateToNeed(id, payload = {}) {
    const { data } = await axiosClient.patch(`/receiver-needs/${id}/donate`, payload);
    return data;
  },

  async reviewNeed(id, payload) {
    const { data } = await axiosClient.patch(`/receiver-needs/${id}/review`, payload);
    return data;
  },

  async cancelNeed(id) {
    const { data } = await axiosClient.patch(`/receiver-needs/${id}/cancel`);
    return data;
  },
};

export default receiverNeedService;
