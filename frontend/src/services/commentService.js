import api from './api';

export const commentService = {
  getComments: async (taskId) => {
    const response = await api.get(`/comments/task/${taskId}`);
    return response.data;
  },

  addComment: async (taskId, content) => {
    const response = await api.post(`/comments/task/${taskId}`, { content });
    return response.data;
  },

  deleteComment: async (commentId) => {
    const response = await api.delete(`/comments/${commentId}`);
    return response.data;
  },
};
