const API_URL = import.meta.env.DEV ? 'http://localhost:5000/api' : import.meta.env.VITE_API_URL || '/api';

import { popup } from './popup';

export async function api(path, method = 'GET', body) {
  const headers = { 'Content-Type': 'application/json' };

  const token = localStorage.getItem('token');
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(API_URL + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  // Expired or blocked session: go back to login
  if (res.status === 401 && path !== '/auth/login') {
    localStorage.removeItem('token');
    window.location.href = import.meta.env.BASE_URL + 'login';
  }
  const changes = method !== 'GET' && !path.startsWith('/auth');
  if (!res.ok) {
    if (changes) popup(data.message || 'Something went wrong');
    throw new Error(data.message || 'Something went wrong');
  }
  if (changes) popup(method === 'DELETE' ? 'Deleted' : 'Saved', 'success');
  return data;
}