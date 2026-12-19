import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { Transaction, Contact } from '@/lib/types';
import { useAuthStore } from '@/store/auth';

export type DataCtx = {
  txs: Transaction[];
  contacts: Contact[];
  hydrated: boolean;
  loadError: string;
  reload: () => Promise<void>;
  setTxs: React.Dispatch<React.SetStateAction<Transaction[]>>;
  setContacts: React.Dispatch<React.SetStateAction<Contact[]>>;
};

const Ctx = createContext<DataCtx | null>(null);

export function useData() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useData must be used within DataProvider');
  return v;
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [loadError, setLoadError] = useState('');
  const token = useAuthStore((s) => s.token);
  const authHydrated = useAuthStore((s) => s.hydrated);

  const reload = useCallback(async () => {
    if (!token) {
      setTxs([]);
      setContacts([]);
      setLoadError('');
      setHydrated(true);
      return;
    }
    setLoadError('');
    try {
      const [t, c] = await Promise.all([api.transactions(), api.contacts()]);
      setTxs(t);
      setContacts(c);
    } catch (err: any) {
      if (err?.response?.status === 401) return;
      setLoadError('Tidak bisa konek ke server. Pastikan server berjalan.');
      setTxs([]);
      setContacts([]);
    } finally {
      setHydrated(true);
    }
  }, [token]);

  useEffect(() => {
    if (!authHydrated) return;
    void reload();
  }, [authHydrated, reload]);

  const value = useMemo(() => ({ txs, contacts, hydrated, loadError, reload, setTxs, setContacts }), [txs, contacts, hydrated, loadError, reload]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
