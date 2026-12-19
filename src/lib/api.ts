import axios from 'axios';
import type { Transaction, Contact, Account } from '@/lib/types';

export type ApiAccount = Account;
export type ApiTransaction = Transaction;
export type User = { id: string; email: string; name?: string | null; picture?: string | null; role: string };
export type Business = { id: string; name: string; type: string; createdAt?: string };

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === 'production' ? 'https://api.tunggu.id' : 'http://localhost:3001');

export const http = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token');
    const businessId = localStorage.getItem('active_business_id');
    config.headers = config.headers || {};
    if (token) config.headers.Authorization = `Bearer ${token}`;
    if (businessId) config.headers['X-Business-Id'] = businessId;
  }
  return config;
});

http.interceptors.response.use(
  (r) => r,
  (err) => {
    if (typeof window !== 'undefined' && err?.response?.status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      if (window.location.pathname !== '/login') window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

export const api = {
  googleLogin: (code: string, redirectUri = 'postmessage') =>
    http.post<{ token: string; user: User }>('/auth/google', { code, redirectUri }).then((r) => r.data),
  me: () => http.get<{ user: User }>('/auth/me').then((r) => r.data),
  logout: () => http.post('/auth/logout').then((r) => r.data).catch(() => null),

  listBusinesses: () => http.get<Business[]>('/businesses').then((r) => r.data),
  createBusiness: (body: { name: string; type?: string }) => http.post<Business>('/businesses', body).then((r) => r.data),
  updateBusiness: (id: string, body: { name?: string; type?: string }) => http.put<Business>(`/businesses/${id}`, body).then((r) => r.data),
  deleteBusiness: (id: string) => http.delete(`/businesses/${id}`).then((r) => r.data),

  getAccounts: () => http.get<ApiAccount[]>('/accounts').then((r) => r.data),
  createAccount: (body: Omit<ApiAccount, 'code'> & { code: string }) => http.post('/accounts', body).then((r) => r.data),
  updateAccount: (code: string, body: Partial<ApiAccount>) => http.put(`/accounts/${code}`, body).then((r) => r.data),
  deleteAccount: (code: string) => http.delete(`/accounts/${code}`).then((r) => r.data),

  getContacts: () => http.get<Contact[]>('/contacts').then((r) => r.data),
  contacts: () => http.get<Contact[]>('/contacts').then((r) => r.data),
  createContact: (body: Contact) => http.post('/contacts', body).then((r) => r.data),
  updateContact: (id: string, body: Partial<Contact>) => http.put(`/contacts/${id}`, body).then((r) => r.data),
  deleteContact: (id: string) => http.delete(`/contacts/${id}`).then((r) => r.data),

  getTransactions: () => http.get<ApiTransaction[]>('/transactions').then((r) => r.data),
  transactions: () => http.get<ApiTransaction[]>('/transactions').then((r) => r.data),
  createTransaction: (body: any) => http.post('/transactions', body).then((r) => r.data),
  updateTransaction: (id: string, body: any) => http.put(`/transactions/${id}`, body).then((r) => r.data),
  deleteTransaction: (id: string) => http.delete(`/transactions/${id}`).then((r) => r.data),

  aiParse: (text: string) => http.post('/ai/parse', { text }).then((r) => r.data),
  aiStatus: () => http.get('/ai/status').then((r) => r.data),

  listRecords: (module: string) => http.get(`/records/${module}`).then((r) => r.data as any[]),
  getRecord: (module: string, id: string) => http.get(`/records/${module}/${id}`).then((r) => r.data),
  createRecord: (module: string, data: any) => http.post(`/records/${module}`, { data }).then((r) => r.data),
  updateRecord: (module: string, id: string, data: any) => http.put(`/records/${module}/${id}`, { data }).then((r) => r.data),
  deleteRecord: (module: string, id: string) => http.delete(`/records/${module}/${id}`).then((r) => r.data),
};
