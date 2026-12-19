import type { AppProps } from 'next/app';
import Head from 'next/head';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import '@/styles/globals.css';
import { DataProvider } from '@/lib/data-context';
import { useAuthStore } from '@/store/auth';
import { api } from '@/lib/api';

const PUBLIC = ['/', '/login'];

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  const { token, user, hydrated, hydrate, setAuth, clear, setBusinesses, activeBusinessId } = useAuthStore();
  const [checking, setChecking] = useState(true);

  useEffect(() => { hydrate(); }, [hydrate]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const isPublic = PUBLIC.includes(router.pathname);
    if (!token) {
      setChecking(false);
      if (!isPublic) void router.replace('/login');
      return;
    }
    (async () => {
      try {
        const r = await api.me();
        setAuth(token, r.user);
        const businesses = await api.listBusinesses();
        setBusinesses(businesses);
        if (isPublic) void router.replace('/dashboard');
      } catch {
        clear();
        if (!isPublic) void router.replace('/login');
      } finally {
        setChecking(false);
      }
    })();
  }, [hydrated]); // eslint-disable-line react-hooks/exhaustive-deps

  const isPublic = PUBLIC.includes(router.pathname);
  const ready = hydrated && !checking && (isPublic ? !token : !!token && !!user && !!activeBusinessId);

  return (
    <>
      <Head>
        <title>Akuntansi</title>
        <meta name="description" content="Aplikasi akuntansi bisnis" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <DataProvider>
        {ready ? <Component {...pageProps} /> : (
          <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">Memuat...</div>
        )}
      </DataProvider>
    </>
  );
}
