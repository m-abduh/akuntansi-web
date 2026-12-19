import Head from 'next/head';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth';
import { ArrowRight, BarChart3, BookOpen, Building2, Calculator, CheckCircle2, ChevronDown, FileSpreadsheet, Landmark, PieChart, Shield, Users, Wallet, Briefcase, UserCheck, Building, LineChart, Receipt, Scale, FolderKanban, BadgeDollarSign } from 'lucide-react';
import { useState } from 'react';

function MockBar({ h, color }: { h: number; color: string }) {
  return <div className="w-full rounded-t-sm" style={{ height: h, background: color }} />;
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-slate-200 rounded-xl bg-white">
      <button onClick={() => setOpen(!open)} className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left">
        <span className="font-medium text-slate-900">{q}</span>
        <ChevronDown className={`h-5 w-5 text-slate-500 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">{a}</div>}
    </div>
  );
}

export default function Home() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const authed = !!token && !!user;
  const primaryHref = authed ? '/dashboard' : '/login';
  const primaryLabel = authed ? 'Buka Dashboard' : 'Mulai Gratis';

  const features = [
    { icon: Receipt, title: 'Manajemen Transaksi', desc: 'Catat pemasukan dan pengeluaran dengan cepat, rapi, dan terdokumentasi.' },
    { icon: BookOpen, title: 'Jurnal Umum', desc: 'Pencatatan double-entry otomatis untuk setiap transaksi bisnis.' },
    { icon: FileSpreadsheet, title: 'Buku Besar', desc: 'Pantau mutasi dan saldo setiap akun secara detail dan real-time.' },
    { icon: Scale, title: 'Neraca Saldo', desc: 'Pastikan keseimbangan debit dan kredit sebelum menyusun laporan.' },
    { icon: BarChart3, title: 'Laporan Keuangan', desc: 'Laporan laba rugi, neraca, arus kas, dan perubahan ekuitas siap pakai.' },
    { icon: FolderKanban, title: 'Manajemen Akun', desc: 'Kelola chart of accounts (COA) sesuai kebutuhan bisnis Anda.' },
    { icon: Building2, title: 'Manajemen Aset', desc: 'Lacak aset bisnis dan nilainya dalam satu sistem terpusat.' },
    { icon: Wallet, title: 'Utang & Piutang', desc: 'Pantau tagihan, jatuh tempo, dan saldo utang/piutang per kontak.' },
  ];

  const reports = [
    { icon: LineChart, title: 'Laporan Laba Rugi', desc: 'Lihat pendapatan, beban, dan laba bersih per periode.' },
    { icon: Landmark, title: 'Neraca', desc: 'Posisi aset, liabilitas, dan ekuitas bisnis Anda.' },
    { icon: Wallet, title: 'Arus Kas', desc: 'Lacak kas masuk dan keluar dari aktivitas operasi, investasi, dan pendanaan.' },
    { icon: PieChart, title: 'Perubahan Ekuitas', desc: 'Pantau perubahan modal dan laba ditahan dari waktu ke waktu.' },
    { icon: FileSpreadsheet, title: 'Laporan Lainnya', desc: 'Neraca saldo, buku besar, dan ringkasan transaksi sesuai kebutuhan.' },
  ];

  const audiences = [
    { icon: Building, title: 'UMKM', desc: 'Kelola keuangan usaha tanpa ribet, cocok untuk pemilik bisnis yang ingin rapi sejak awal.' },
    { icon: Briefcase, title: 'Perusahaan Kecil & Menengah', desc: 'Skalakan pencatatan keuangan seiring pertumbuhan tim dan transaksi.' },
    { icon: Building2, title: 'Perusahaan Besar', desc: 'Kontrol multi-akun dan laporan keuangan yang terstruktur untuk kebutuhan kompleks.' },
    { icon: Calculator, title: 'Akuntan', desc: 'Bekerja lebih cepat dengan jurnal, buku besar, dan laporan yang siap audit.' },
    { icon: Users, title: 'Tim Keuangan', desc: 'Kolaborasi dalam satu sistem dengan data yang aman dan terpusat.' },
  ];

  const plans = [
    { name: 'Free', price: 'Rp 0', period: '/selamanya', desc: 'Untuk memulai pencatatan dasar.', cta: 'Mulai Gratis', highlight: false, features: ['1 pengguna', 'Pencatatan transaksi', 'Jurnal & buku besar', 'Laporan dasar', 'Data aman per akun'] },
    { name: 'Starter', price: 'Rp 49.000', period: '/bulan', desc: 'Untuk UMKM yang mulai berkembang.', cta: 'Pilih Starter', highlight: false, features: ['Hingga 3 pengguna', 'Semua fitur Free', 'Laporan keuangan lengkap', 'Manajemen kontak & COA', 'Ekspor laporan'] },
    { name: 'Business', price: 'Rp 149.000', period: '/bulan', desc: 'Untuk tim yang butuh kontrol penuh.', cta: 'Pilih Business', highlight: true, features: ['Hingga 10 pengguna', 'Semua fitur Starter', 'Utang/piutang & aging', 'Manajemen aset', 'Prioritas dukungan'] },
    { name: 'Enterprise', price: 'Custom', period: '', desc: 'Untuk perusahaan dengan kebutuhan khusus.', cta: 'Hubungi Kami', highlight: false, features: ['Pengguna tanpa batas', 'Semua fitur Business', 'Onboarding & pelatihan', 'Kustomisasi workflow', 'SLA & dukungan dedicated'] },
  ];

  const faqs = [
    { q: 'Apakah bisa digunakan gratis?', a: 'Ya. Paket Free bisa digunakan tanpa biaya untuk kebutuhan pencatatan dasar. Anda bisa upgrade kapan saja saat bisnis berkembang.' },
    { q: 'Apakah data keuangan aman?', a: 'Aman. Setiap pengguna login dengan akun Google dan data disimpan terpisah per akun (multi-user). Akses API dilindungi autentikasi sesi.' },
    { q: 'Apakah mendukung banyak pengguna?', a: 'Ya. Sistem mendukung multi-user. Setiap pengguna memiliki data sendiri. Paket berbayar mendukung kolaborasi tim dengan lebih banyak pengguna.' },
    { q: 'Apakah bisa ekspor laporan?', a: 'Bisa. Laporan keuangan dapat dilihat langsung di aplikasi dan disiapkan untuk kebutuhan ekspor/cetak sesuai paket yang digunakan.' },
    { q: 'Apakah cocok untuk perusahaan?', a: 'Cocok untuk UMKM, perusahaan kecil-menengah, hingga tim keuangan perusahaan besar yang membutuhkan pencatatan terstruktur dan laporan yang jelas.' },
  ];

  return (
    <>
      <Head>
        <title>Akuntansi - Kelola Keuangan Bisnis dengan Lebih Terstruktur</title>
        <meta name="description" content="Aplikasi akuntansi untuk mencatat transaksi, jurnal, buku besar, dan laporan keuangan. Aman, multi-user, dan mudah digunakan." />
      </Head>
      <div className="min-h-screen bg-white text-slate-900">
        {/* Nav */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-100">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-teal-700 text-white flex items-center justify-center font-bold">A</div>
              <span className="font-semibold text-lg">Akuntansi</span>
            </div>
            <nav className="hidden md:flex items-center gap-6 text-sm text-slate-600">
              <a href="#fitur" className="hover:text-slate-900">Fitur</a>
              <a href="#laporan" className="hover:text-slate-900">Laporan</a>
              <a href="#harga" className="hover:text-slate-900">Harga</a>
              <a href="#faq" className="hover:text-slate-900">FAQ</a>
            </nav>
            <div className="flex items-center gap-3">
              <Link href={authed ? '/dashboard' : '/login'} className="text-sm font-medium text-slate-700 hover:text-slate-900 hidden sm:inline">{authed ? 'Dashboard' : 'Masuk'}</Link>
              <Link href={primaryHref} className="inline-flex items-center rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">{primaryLabel}</Link>
            </div>
          </div>
        </header>

        {/* 1. Hero */}
        <section className="bg-gradient-to-b from-teal-50/70 to-white">
          <div className="max-w-6xl mx-auto px-6 pt-16 pb-10 lg:pt-24 lg:pb-16">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <p className="inline-flex items-center gap-2 text-sm font-medium text-teal-700 bg-teal-50 border border-teal-100 rounded-full px-3 py-1 mb-5">
                  <Shield className="h-4 w-4" /> Aman, rapi, multi-user
                </p>
                <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-tight text-slate-900">
                  Kelola keuangan bisnis dengan lebih terstruktur.
                </h1>
                <p className="mt-5 text-lg text-slate-600 max-w-xl leading-relaxed">
                  Catat transaksi, susun jurnal, pantau buku besar, hingga hasilkan laporan keuangan — semua dalam satu aplikasi akuntansi yang mudah digunakan.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href={primaryHref} className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-medium text-white hover:bg-teal-800">
                    {primaryLabel} <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a href="#preview" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
                    Lihat Demo
                  </a>
                </div>
                <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
                  <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-teal-600" /> Gratis untuk mulai</span>
                  <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-teal-600" /> Login Google</span>
                  <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-teal-600" /> Data per pengguna</span>
                </div>
              </div>

              {/* Dashboard preview mock */}
              <div id="preview" className="bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2 bg-slate-50">
                  <div className="flex gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-rose-300" /><span className="h-2.5 w-2.5 rounded-full bg-amber-300" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-300" /></div>
                  <span className="text-xs text-slate-500 ml-2">Dashboard Keuangan</span>
                </div>
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { l: 'Pendapatan', v: 'Rp 24.500.000', c: 'text-emerald-700', bg: 'bg-emerald-50' },
                      { l: 'Pengeluaran', v: 'Rp 12.300.000', c: 'text-rose-700', bg: 'bg-rose-50' },
                      { l: 'Laba Bersih', v: 'Rp 12.200.000', c: 'text-teal-700', bg: 'bg-teal-50' },
                    ].map(k => (
                      <div key={k.l} className={`${k.bg} rounded-xl p-3`}>
                        <div className="text-[11px] text-slate-500">{k.l}</div>
                        <div className={`mt-1 text-sm font-semibold ${k.c}`}>{k.v}</div>
                      </div>
                    ))}
                  </div>
                  <div className="border border-slate-100 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-slate-800">Arus Kas</span>
                      <span className="text-xs text-slate-500">6 bulan terakhir</span>
                    </div>
                    <div className="flex items-end gap-2 h-28">
                      {[40,55,48,70,62,82].map((h,i)=>(
                        <div key={i} className="flex-1 flex flex-col items-center gap-1">
                          <div className="w-full flex gap-0.5 items-end h-24">
                            <MockBar h={h} color="#0f766e" />
                            <MockBar h={Math.max(18, h-18)} color="#fda4af" />
                          </div>
                          <span className="text-[10px] text-slate-400">{['Jul','Agu','Sep','Okt','Nov','Des'][i]}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-4 mt-3 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-teal-700" />Masuk</span>
                      <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-300" />Keluar</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="border border-slate-100 rounded-xl p-3">
                      <div className="text-xs text-slate-500 mb-2">Transaksi Terbaru</div>
                      {[['Penjualan jasa','#0f766e'],['Bayar listrik','#e11d48'],['Pelunasan piutang','#0f766e']].map(([t,c])=>(
                        <div key={t} className="flex items-center justify-between py-1.5 text-xs">
                          <span className="text-slate-700">{t}</span>
                          <span className="h-1.5 w-1.5 rounded-full" style={{background:c}} />
                        </div>
                      ))}
                    </div>
                    <div className="border border-slate-100 rounded-xl p-3">
                      <div className="text-xs text-slate-500 mb-2">Ringkasan</div>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between"><span className="text-slate-600">Piutang</span><span className="font-medium text-slate-800">Rp 4.200.000</span></div>
                        <div className="flex justify-between"><span className="text-slate-600">Utang</span><span className="font-medium text-slate-800">Rp 1.800.000</span></div>
                        <div className="flex justify-between"><span className="text-slate-600">Saldo Kas</span><span className="font-medium text-teal-700">Rp 18.900.000</span></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* 2. Dashboard Preview / value props */}
        <section className="border-y border-slate-100 bg-slate-50/60">
          <div className="max-w-6xl mx-auto px-6 py-16">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-teal-700 mb-2">Gambaran nyata</p>
              <h2 className="text-3xl font-semibold tracking-tight text-slate-900">Semua angka penting, terlihat jelas.</h2>
              <p className="mt-3 text-slate-600">Dashboard ringkas yang menampilkan kondisi keuangan bisnis Anda tanpa perlu buka banyak file.</p>
            </div>
            <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { icon: BarChart3, title: 'Ringkasan Keuangan', desc: 'Pendapatan, pengeluaran, dan laba bersih dalam satu layar.' },
                { icon: LineChart, title: 'Grafik Keuangan', desc: 'Visual tren kas masuk dan keluar dari waktu ke waktu.' },
                { icon: Wallet, title: 'Arus Kas', desc: 'Pantau pergerakan kas agar keputusan lebih tepat.' },
                { icon: PieChart, title: 'Laporan Bisnis', desc: 'Akses laporan siap pakai untuk evaluasi dan perencanaan.' },
              ].map(f => (
                <div key={f.title} className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="h-10 w-10 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center mb-3"><f.icon className="h-5 w-5" /></div>
                  <div className="font-medium text-slate-900">{f.title}</div>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Fitur Utama */}
        <section id="fitur" className="max-w-6xl mx-auto px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-teal-700 mb-2">Fitur utama</p>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900">Semua yang dibutuhkan untuk akuntansi harian.</h2>
            <p className="mt-3 text-slate-600">Dari pencatatan transaksi sampai laporan keuangan — terintegrasi dalam satu alur kerja.</p>
          </div>
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {features.map(f => (
              <div key={f.title} className="border border-slate-200 rounded-xl p-5 hover:border-teal-200 hover:shadow-sm transition">
                <div className="h-10 w-10 rounded-lg bg-slate-100 text-teal-700 flex items-center justify-center mb-3"><f.icon className="h-5 w-5" /></div>
                <div className="font-medium text-slate-900">{f.title}</div>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Financial Reporting */}
        <section id="laporan" className="bg-slate-900 text-white">
          <div className="max-w-6xl mx-auto px-6 py-20">
            <div className="grid lg:grid-cols-2 gap-12 items-start">
              <div>
                <p className="text-sm font-medium text-teal-300 mb-2">Laporan keuangan</p>
                <h2 className="text-3xl font-semibold tracking-tight">Laporan siap pakai, kapan pun dibutuhkan.</h2>
                <p className="mt-3 text-slate-300 leading-relaxed">Hasilkan laporan keuangan standar dari data transaksi yang sudah tercatat — akurat, rapi, dan mudah dipahami.</p>
                <div className="mt-8 space-y-4">
                  {reports.map(r => (
                    <div key={r.title} className="flex gap-4">
                      <div className="h-10 w-10 rounded-lg bg-white/10 text-teal-300 flex items-center justify-center shrink-0"><r.icon className="h-5 w-5" /></div>
                      <div>
                        <div className="font-medium text-white">{r.title}</div>
                        <p className="text-sm text-slate-400 mt-0.5">{r.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white rounded-2xl text-slate-900 p-6 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="font-semibold">Laporan Laba Rugi</div>
                    <div className="text-xs text-slate-500">Periode: Desember 2026</div>
                  </div>
                  <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-1 rounded-full font-medium">Contoh</span>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-600">Pendapatan jasa</span><span>Rp 18.500.000</span></div>
                  <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-600">Pendapatan penjualan</span><span>Rp 6.000.000</span></div>
                  <div className="flex justify-between py-2 border-b border-slate-200 font-medium"><span>Total Pendapatan</span><span className="text-emerald-700">Rp 24.500.000</span></div>
                  <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-600">Beban operasional</span><span>Rp 7.300.000</span></div>
                  <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-600">Beban gaji</span><span>Rp 5.000.000</span></div>
                  <div className="flex justify-between py-2 border-b border-slate-200 font-medium"><span>Total Beban</span><span className="text-rose-700">Rp 12.300.000</span></div>
                  <div className="flex justify-between py-3 font-semibold text-base"><span>Laba Bersih</span><span className="text-teal-700">Rp 12.200.000</span></div>
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* 5. Target pengguna */}
        <section className="max-w-6xl mx-auto px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-teal-700 mb-2">Untuk siapa</p>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900">Dibuat untuk berbagai skala bisnis.</h2>
            <p className="mt-3 text-slate-600">Dari usaha kecil sampai tim keuangan perusahaan — alurnya tetap sederhana.</p>
          </div>
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {audiences.map(a => (
              <div key={a.title} className="border border-slate-200 rounded-xl p-5 bg-white">
                <div className="h-10 w-10 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center mb-3"><a.icon className="h-5 w-5" /></div>
                <div className="font-medium text-slate-900">{a.title}</div>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{a.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Pricing */}
        <section id="harga" className="bg-slate-50 border-y border-slate-100">
          <div className="max-w-6xl mx-auto px-6 py-20">
            <div className="max-w-2xl mx-auto text-center">
              <p className="text-sm font-medium text-teal-700 mb-2">Harga</p>
              <h2 className="text-3xl font-semibold tracking-tight text-slate-900">Paket yang tumbuh bersama bisnis Anda.</h2>
              <p className="mt-3 text-slate-600">Mulai gratis, upgrade saat kebutuhan bertambah. Tanpa biaya tersembunyi.</p>
            </div>
            <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {plans.map(p => (
                <div key={p.name} className={`rounded-2xl p-6 border ${p.highlight ? 'border-teal-600 bg-white shadow-lg shadow-teal-100 ring-1 ring-teal-600' : 'border-slate-200 bg-white'}`}>
                  {p.highlight && <div className="text-xs font-semibold text-teal-700 mb-3">Paling populer</div>}
                  <div className="font-semibold text-slate-900 text-lg">{p.name}</div>
                  <p className="text-sm text-slate-500 mt-1 min-h-[40px]">{p.desc}</p>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-semibold text-slate-900">{p.price}</span>
                    <span className="text-sm text-slate-500">{p.period}</span>
                  </div>
                  <Link href={p.name === 'Enterprise' ? 'mailto:hello@tunggu.id' : primaryHref} className={`mt-5 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium ${p.highlight ? 'bg-teal-700 text-white hover:bg-teal-800' : 'border border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                    {p.cta}
                  </Link>
                  <ul className="mt-5 space-y-2.5">
                    {p.features.map(f => (
                      <li key={f} className="flex gap-2 text-sm text-slate-600">
                        <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" /> <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. FAQ */}
        <section id="faq" className="max-w-3xl mx-auto px-6 py-20">
          <div className="text-center mb-10">
            <p className="text-sm font-medium text-teal-700 mb-2">FAQ</p>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900">Pertanyaan yang sering ditanyakan.</h2>
          </div>
          <div className="space-y-3">
            {faqs.map(f => <FaqItem key={f.q} q={f.q} a={f.a} />)}
          </div>
        </section>

        {/* 8. Final CTA */}
        <section className="bg-teal-700">
          <div className="max-w-4xl mx-auto px-6 py-16 text-center">
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">Mulai kelola keuangan bisnis dengan lebih terstruktur.</h2>
            <p className="mt-4 text-teal-100 text-lg max-w-2xl mx-auto">Catat transaksi, pantau arus kas, dan hasilkan laporan keuangan — semuanya dari satu tempat.</p>
            <div className="mt-8">
              <Link href={primaryHref} className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-teal-800 hover:bg-teal-50">
                {primaryLabel} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* 9. Footer */}
        <footer className="bg-slate-950 text-slate-300">
          <div className="max-w-6xl mx-auto px-6 py-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-teal-700 text-white flex items-center justify-center font-bold">A</div>
                <span className="font-semibold text-lg text-white">Akuntansi</span>
              </div>
              <p className="mt-4 text-sm text-slate-400 max-w-sm leading-relaxed">Aplikasi akuntansi untuk membantu bisnis mencatat transaksi, mengelola keuangan, dan membuat laporan dengan rapi dan aman.</p>
            </div>
            <div>
              <div className="text-sm font-semibold text-white mb-3">Product</div>
              <ul className="space-y-2 text-sm">
                <li><a href="#fitur" className="hover:text-white">Fitur</a></li>
                <li><a href="#laporan" className="hover:text-white">Laporan</a></li>
                <li><a href="#harga" className="hover:text-white">Harga</a></li>
                <li><Link href={primaryHref} className="hover:text-white">{primaryLabel}</Link></li>
              </ul>
            </div>
            <div>
              <div className="text-sm font-semibold text-white mb-3">Company</div>
              <ul className="space-y-2 text-sm">
                <li><a href="#faq" className="hover:text-white">FAQ</a></li>
                <li><a href="mailto:hello@tunggu.id" className="hover:text-white">Contact</a></li>
                <li><span className="text-slate-500">Resources (segera)</span></li>
              </ul>
            </div>
            <div>
              <div className="text-sm font-semibold text-white mb-3">Legal</div>
              <ul className="space-y-2 text-sm">
                <li><span className="text-slate-400">Privacy Policy</span></li>
                <li><span className="text-slate-400">Terms of Service</span></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800">
            <div className="max-w-6xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
              <span>© {new Date().getFullYear()} Akuntansi. All rights reserved.</span>
              <span>Dibuat untuk bisnis Indonesia.</span>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
