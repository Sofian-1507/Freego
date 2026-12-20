import api from './api';

// Both answer with { success, message }. The reset link works once and expires in an hour.
export const requestPasswordReset = (email) => api.post('/auth/forgot-password', { email }).then((res) => res.data);
export const resetPassword = (token, password) =>
  api.post('/auth/reset-password', { token, password }).then((res) => res.data);
