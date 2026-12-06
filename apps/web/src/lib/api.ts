import axios from 'axios';

const devHost = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
const defaultBaseUrl = import.meta.env.PROD ? '/api/v1' : `http://${devHost}:4000/api/v1`;

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? defaultBaseUrl,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hs_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const PROTECTED_PREFIXES = ['/dashboard', '/profile', '/designs', '/admin', '/sales'];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== 'undefined' && axios.isAxiosError(error) && error.response?.status === 401) {
      const url = error.config?.url ?? '';
      const isAuthSubmit = url.includes('/auth/login') || url.includes('/auth/register');
      if (!isAuthSubmit && localStorage.getItem('hs_token')) {
        localStorage.removeItem('hs_token');
        const path = window.location.pathname;
        if (PROTECTED_PREFIXES.some((prefix) => path.startsWith(prefix))) {
          window.location.assign('/login');
        }
      }
    }
    return Promise.reject(error);
  }
);
