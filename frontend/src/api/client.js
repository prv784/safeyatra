import axios from 'axios';

export const TOKEN_KEY = 'safeyatra_token';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const api = axios.create({ baseURL: `${API_BASE}/api` });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// An expired or invalid token logs the user out everywhere.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const onAuthPage = ['/login', '/admin/login', '/register', '/forgot-password', '/reset-password'].includes(window.location.pathname);
    if (error.response?.status === 401 && !onAuthPage && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.assign('/login');
    }
    return Promise.reject(error);
  }
);

// Turns any request error into a sentence we can show on screen.
export const errorMessage = (error, fallback = 'Something went wrong. Please try again.') =>
  error?.response?.data?.message || (error?.request && !error?.response ? 'Cannot reach the server. Check that the backend is running.' : fallback);

export const mediaUrl = (path) => `${API_BASE}/api${path}`;

export default api;
