import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { Transaction, Contact, Account } from '@/lib/types';
import { useAuthStore } from '@/store/auth';

export type DataCtx = {
  txs: Transaction[];
  contacts: Contact[];
  accounts: Account[];
  hydrated: boolean;
  loadError: string;
  reload: () => Promise<void>;
  setTxs: React.Dispatch<React.SetStateAction<Transaction[]>>;
  setContacts: React.Dispatch<React.SetStateAction<Contact[]>>;
  setAccounts: React.Dispatch<React.SetStateAction<Account[]>>;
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
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [loadError, setLoadError] = useState('');
  const token = useAuthStore((s) => s.token);
  const authHydrated = useAuthStore((s) => s.hydrated);
  const activeBusinessId = useAuthStore((s) => s.activeBusinessId);

  const reload = useCallback(async () => {
    if (!token || !activeBusinessId) {
      setTxs([]);
      setContacts([]);
      setAccounts([]);
      setLoadError('');
      setHydrated(true);
      return;
    }
    setLoadError('');
    try {
      const [t, c, a] = await Promise.all([api.transactions(), api.contacts(), api.getAccounts()]);
      setTxs(t);
      setContacts(c);
      setAccounts(a);
    } catch (err: any) {
      if (err?.response?.status === 401) return;
      const msg = err?.response?.data?.message;
      setLoadError(typeof msg === 'string' ? msg : 'Tidak bisa konek ke server. Pastikan server berjalan.');
      setTxs([]);
      setContacts([]);
      setAccounts([]);
    } finally {
      setHydrated(true);
    }
  }, [token, activeBusinessId]);

  useEffect(() => {
    if (!authHydrated) return;
    void reload();
  }, [authHydrated, reload]);

  const value = useMemo(() => ({ txs, contacts, accounts, hydrated, loadError, reload, setTxs, setContacts, setAccounts }), [txs, contacts, accounts, hydrated, loadError, reload]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
