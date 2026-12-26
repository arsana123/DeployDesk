import axios from 'axios';
export const http = axios.create({ baseURL: '/api' });
http.interceptors.request.use((c) => {
  const token = localStorage.getItem('token');
  if (token) c.headers.Authorization = `Bearer ${token}`;
  return c;
});
http.interceptors.response.use((r) => r.data.data, (e) => {
  if (e.response?.status === 401 && localStorage.getItem('token')) { localStorage.clear(); location.assign('/login'); }
  return Promise.reject(new Error(e.response?.data?.message || 'Cannot reach the server'));
});
