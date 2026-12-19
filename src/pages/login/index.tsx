import Head from 'next/head';
import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth';

declare global { interface Window { google?: any; } }

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const setBusinesses = useAuthStore((s) => s.setBusinesses);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const codeClientRef = useRef<any>(null);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

  useEffect(() => {
    if (!ready || !window.google || !clientId) return;
    codeClientRef.current = window.google.accounts.oauth2.initCodeClient({
      client_id: clientId,
      scope: 'openid email profile',
      ux_mode: 'popup',
      callback: async (response: any) => {
        if (!response?.code) {
          setError(response?.error || 'Login Google dibatalkan.');
          setLoading(false);
          return;
        }
        try {
          const r = await api.googleLogin(response.code);
          setAuth(r.token, r.user);
          const businesses = await api.listBusinesses();
          setBusinesses(businesses);
          await router.replace('/dashboard');
        } catch (e: any) {
          setError(e?.response?.data?.message || e?.message || 'Login gagal. Coba lagi.');
        } finally {
          setLoading(false);
        }
      },
    });
  }, [ready, clientId, router, setAuth]);

  const onLogin = () => {
    setError('');
    if (!clientId) { setError('NEXT_PUBLIC_GOOGLE_CLIENT_ID belum diset.'); return; }
    if (!codeClientRef.current) { setError('Google Sign-In belum siap. Muat ulang halaman.'); return; }
    setLoading(true);
    codeClientRef.current.requestCode();
  };

  return (
    <>
      <Head><title>Login - Akuntansi</title></Head>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onLoad={() => setReady(true)} />
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-8">
          <div className="flex items-center gap-3 mb-6">
            <img src="/icon.svg" alt="Akuntansi" className="h-11 w-11 rounded-xl" />
            <div>
              <h1 className="text-xl font-semibold text-slate-900">Akuntansi</h1>
              <p className="text-sm text-slate-500">Masuk untuk melanjutkan</p>
            </div>
          </div>
          <p className="text-sm text-slate-600 mb-5">Gunakan akun Google untuk login atau daftar otomatis.</p>
          {!clientId && (
            <div className="mb-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              <code>NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> belum diset.
            </div>
          )}
          <button
            onClick={onLogin}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.654 32.657 29.223 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/><path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/><path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/><path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/></svg>
            {loading ? 'Memproses...' : 'Lanjutkan dengan Google'}
          </button>
          {error && <p className="mt-4 text-sm text-rose-600">{error}</p>}
          <p className="mt-6 text-xs text-slate-400">Login Google-only. Akun dibuat otomatis saat pertama masuk.</p>
        </div>
      </div>
    </>
  );
}
