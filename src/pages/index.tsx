import Head from 'next/head';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth';

export default function Home() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const authed = !!token && !!user;
  return (
    <>
      <Head><title>Akuntansi - Kelola keuangan bisnis</title></Head>
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <header className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-teal-700 text-white flex items-center justify-center font-bold">A</div>
            <span className="font-semibold text-lg">Akuntansi</span>
          </div>
          <Link href={authed ? '/dashboard' : '/login'} className="inline-flex items-center rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">
            {authed ? 'Buka Dashboard' : 'Masuk'}
          </Link>
        </header>
        <main className="max-w-5xl mx-auto px-6 pt-16 pb-24">
          <p className="text-sm font-medium text-teal-700 mb-3">Aplikasi akuntansi bisnis</p>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight max-w-2xl leading-tight">
            Catat transaksi. Pantau keuangan. Satu tempat.
          </h1>
          <p className="mt-5 text-lg text-slate-600 max-w-2xl">
            Kelola jurnal, buku besar, kontak, dan laporan keuangan dengan aman. Login pakai Google, data tersimpan per akun.
          </p>
          <div className="mt-8 flex gap-3">
            <Link href={authed ? '/dashboard' : '/login'} className="inline-flex items-center rounded-xl bg-teal-700 px-5 py-3 text-sm font-medium text-white hover:bg-teal-800">
              {authed ? 'Lanjut ke Dashboard' : 'Mulai dengan Google'}
            </Link>
          </div>
          <div className="mt-16 grid gap-4 sm:grid-cols-3">
            {[
              ['Jurnal & Buku Besar', 'Pencatatan double-entry yang rapi dan otomatis.'],
              ['Laporan Keuangan', 'Laba rugi, neraca, arus kas, dan saldo siap lihat.'],
              ['Multi-user Aman', 'Login Google, data tiap pengguna terpisah.'],
            ].map(([t,d]) => (
              <div key={t} className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="font-medium text-slate-900">{t}</div>
                <div className="mt-1 text-sm text-slate-600">{d}</div>
              </div>
            ))}
          </div>
        </main>
      </div>
    </>
  );
}
