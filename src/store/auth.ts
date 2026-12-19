import { create } from 'zustand';
import type { Business } from '@/lib/api';

export type User = { id: string; email: string; name?: string | null; picture?: string | null; role: string };

type AuthState = {
  token: string | null;
  user: User | null;
  businesses: Business[];
  activeBusinessId: string | null;
  hydrated: boolean;
  setAuth: (token: string, user: User) => void;
  setBusinesses: (items: Business[]) => void;
  setActiveBusiness: (id: string) => void;
  clear: () => void;
  hydrate: () => void;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  businesses: [],
  activeBusinessId: null,
  hydrated: false,
  setAuth: (token, user) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
      localStorage.setItem('auth_user', JSON.stringify(user));
    }
    set({ token, user, hydrated: true });
  },
  setBusinesses: (items) => {
    const current = get().activeBusinessId || (typeof window !== 'undefined' ? localStorage.getItem('active_business_id') : null);
    const next = items.find((b) => b.id === current)?.id || items[0]?.id || null;
    if (typeof window !== 'undefined') {
      if (next) localStorage.setItem('active_business_id', next); else localStorage.removeItem('active_business_id');
    }
    set({ businesses: items, activeBusinessId: next });
  },
  setActiveBusiness: (id) => {
    if (typeof window !== 'undefined') localStorage.setItem('active_business_id', id);
    set({ activeBusinessId: id });
  },
  clear: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      localStorage.removeItem('active_business_id');
    }
    set({ token: null, user: null, businesses: [], activeBusinessId: null, hydrated: true });
  },
  hydrate: () => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('auth_token');
    const raw = localStorage.getItem('auth_user');
    const activeBusinessId = localStorage.getItem('active_business_id');
    set({ token, user: raw ? JSON.parse(raw) : null, activeBusinessId, hydrated: true });
  },
}));
