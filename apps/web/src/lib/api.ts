import axios from 'axios';

const defaultBaseUrl = import.meta.env.PROD ? '/api/v1' : 'http://localhost:4000/api/v1';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? defaultBaseUrl,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hs_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
