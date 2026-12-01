import api from './api';

export const recipeService = {
  async getAll(params = {}) {
    const res = await api.get('/recipes', { params });
    return res.data.data;
  },

  async getById(id) {
    const res = await api.get(`/recipes/${id}`);
    return res.data.data;
  },

  async getByProductId(productId) {
    const res = await api.get(`/recipes/producto/${productId}`);
    return res.data.data;
  },

  async saveRecipe(productId, recipeData) {
    const res = await api.post(`/recipes/producto/${productId}`, recipeData);
    return res.data;
  },

  async delete(id) {
    const res = await api.delete(`/recipes/${id}`);
    return res.data;
  }
};
