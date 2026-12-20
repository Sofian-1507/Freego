import axios from 'axios';

export const TOKEN_KEY = 'token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
});

// Runs before every request: attach the token if we have one
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Runs after every response. A 401 means we are no longer logged in (the token expired,
// or was removed in another tab), so tell AuthContext. The exception is the login
// request, where 401 just means a wrong password.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config.url !== '/auth/login') {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(error);
  }
);

// The server always answers errors as { success: false, message, errors }
export const getErrorMessage = (error) =>
  error.response?.data?.message || 'Cannot reach the server. Is it running?';

// Turns [{ field, message }] into { field: message }, keeping the first one per field
export const getFieldErrors = (error) => {
  const result = {};
  for (const { field, message } of error.response?.data?.errors || []) {
    if (!result[field]) result[field] = message;
  }
  return result;
};

export default api;
