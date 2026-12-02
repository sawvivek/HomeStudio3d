import axios from 'axios';

const devHost = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
const defaultBaseUrl = import.meta.env.PROD ? '/api/v1' : `http://${devHost}:4000/api/v1`;

export const api = axios.create({
  baseURL: import.meta.env.PROD ? defaultBaseUrl : import.meta.env.VITE_API_URL ?? defaultBaseUrl,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hs_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
