import api from './api';

const userService = {
  async getAll(params = {}) {
    const response = await api.get('/users', { params });
    return response.data;
  },

  async getById(id) {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },

  async create(data) {
    const response = await api.post('/users', data);
    return response.data;
  },

  async update(id, data) {
    const response = await api.put(`/users/${id}`, data);
    return response.data;
  },

  async toggleActive(id) {
    const response = await api.patch(`/users/${id}/toggle-active`);
    return response.data;
  },

  async changePassword(id, password) {
    const response = await api.patch(`/users/${id}/password`, { password });
    return response.data;
  },

  async getRoles() {
    const response = await api.get('/users/roles');
    return response.data;
  },
};

export default userService;
