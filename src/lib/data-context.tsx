import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { Transaction, Contact } from '@/lib/types';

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

  const reload = useCallback(async () => {
    setLoadError('');
    try {
      const [t, c] = await Promise.all([api.transactions(), api.contacts()]);
      setTxs(t);
      setContacts(c);
    } catch {
      setLoadError('Tidak bisa konek ke server. Pastikan server berjalan.');
      setTxs([]);
      setContacts([]);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const value = useMemo(() => ({ txs, contacts, hydrated, loadError, reload, setTxs, setContacts }), [txs, contacts, hydrated, loadError, reload]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
