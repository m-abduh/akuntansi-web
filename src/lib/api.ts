export const API_BASE = process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === 'production' ? 'https://api.tunggu.id' : 'http://localhost:3001');

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(API_BASE + path, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export const api = {
  accounts: () => req<any[]>('/accounts'),
  transactions: () => req<any[]>('/transactions'),
  createTransaction: (body: any) => req<any>('/transactions', { method: 'POST', body: JSON.stringify(body) }),
  updateTransaction: (id: string, body: any) => req<any>('/transactions/' + id, { method: 'PUT', body: JSON.stringify(body) }),
  deleteTransaction: (id: string) => req<any>('/transactions/' + id, { method: 'DELETE' }),
  contacts: () => req<any[]>('/contacts'),
  createContact: (body: any) => req<any>('/contacts', { method: 'POST', body: JSON.stringify(body) }),
  deleteContact: (id: string) => req<any>('/contacts/' + id, { method: 'DELETE' }),
  aiParse: (text: string) => req<any>('/ai/parse', { method: 'POST', body: JSON.stringify({ text }) }),
  aiStatus: () => req<any>('/ai/status'),
};
