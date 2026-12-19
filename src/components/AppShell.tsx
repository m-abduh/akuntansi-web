import React, { useEffect, useMemo, useState } from 'react';
import debounce from 'lodash/debounce';
import { ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, Line, BarChart, Bar, Cell } from 'recharts';
import { useRouter } from 'next/router';
import {
  LayoutDashboard, BookOpen, BarChart3, Mic, MicOff, Plus, Trash2,
  Sparkles, Wallet, TrendingUp, TrendingDown, Landmark, CheckCircle2, AlertCircle,
  BookMarked, Users, ListTree, Search, Calendar, Printer,
  ArrowDownLeft, Database, FileText, Pencil, X, LogOut, BadgeDollarSign, Building2
} from 'lucide-react';
import { api } from '@/lib/api';
import { Transaction, ACCOUNTS, Contact, JournalLine, Account } from '@/lib/types';
import {
  formatIDR, todayISO, sumByType, incomeStatement, balanceSheet, cashFlow, trialBalance,
  accountBalance, ledgerForAccount, equityChanges, receivables, payables, nextRef, inPeriod, monthLabel
} from '@/lib/accounting';
import { parseVoiceCommand, ParseResult } from '@/lib/ai';
import { useData } from '@/lib/data-context';
import { useAuthStore } from '@/store/auth';

export type Tab = 'dashboard' | 'transaksi' | 'jurnal' | 'buku-besar' | 'laporan' | 'kontak' | 'akun' | 'company';
type ReportTab = 'laba' | 'neraca' | 'modal' | 'arus' | 'saldo';

function uid() { return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

export const tabPath: Record<Tab, string> = {
  dashboard: '/dashboard',
  transaksi: '/input',
  jurnal: '/journal',
  'buku-besar': '/ledger',
  laporan: '/reports',
  kontak: '/contacts',
  akun: '/accounts',
  company: '/company',
};

const nav: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transaksi', label: 'Input Transaksi (AI)', icon: Sparkles },
  { id: 'jurnal', label: 'Jurnal Umum', icon: BookOpen },
  { id: 'buku-besar', label: 'Buku Besar', icon: BookMarked },
  { id: 'laporan', label: 'Laporan Keuangan', icon: BarChart3 },
  { id: 'kontak', label: 'Kontak & Piutang/Utang', icon: Users },
  { id: 'akun', label: 'Daftar Akun (COA)', icon: ListTree },
];



type JournalFormValue = {
  date: string;
  description: string;
  contact: string;
  contactId?: string;
  debit: string;
  credit: string;
  amount: string;
};

function ContactPicker({
  contacts, value, valueId, onChange, onAddContact,
}: {
  contacts: Contact[];
  value: string;
  valueId?: string;
  onChange: (name: string, id?: string) => void;
  onAddContact: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value || '');
  const [search, setSearch] = useState(value || '');
  const debounced = useMemo(() => debounce((v: string) => setSearch(v), 500), []);
  useEffect(() => () => { debounced.cancel(); }, [debounced]);
  useEffect(() => { setQuery(value || ''); setSearch(value || ''); }, [value, valueId]);

  const q = search.toLowerCase().trim();
  const filtered = contacts.filter(c => !q || c.name.toLowerCase().includes(q) || (c.type||'').toLowerCase().includes(q) || ((c as any).company||'').toLowerCase().includes(q)).slice(0, 5);
  const total = contacts.filter(c => !q || c.name.toLowerCase().includes(q) || (c.type||'').toLowerCase().includes(q) || ((c as any).company||'').toLowerCase().includes(q)).length;

  return (
    <div className="relative">
      <div className="flex items-center justify-between mb-1">
        <label className="block text-sm font-medium text-slate-700">Kontak (opsional)</label>
        <button type="button" onClick={onAddContact} className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800">
          <Plus className="h-3.5 w-3.5" /> Kontak baru
        </button>
      </div>
      <input
        type="text"
        value={query}
        onChange={e => { const v = e.target.value; setQuery(v); if (!v) onChange('', ''); debounced(v); setOpen(true); }}
        onFocus={() => { setOpen(true); setSearch(query); }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Cari / pilih kontak..."
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
      />
      {value && <p className="mt-1 text-xs text-teal-700">Dipilih: {value}</p>}
      {open && (
        <div className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-auto">
          <button type="button" onMouseDown={() => { onChange('', ''); setQuery(''); setSearch(''); setOpen(false); }} className="w-full text-left px-3 py-2 text-sm text-slate-500 hover:bg-slate-50">-- Tanpa kontak --</button>
          {filtered.map(c => (
            <button key={c.id} type="button" onMouseDown={() => { onChange(c.name, c.id); setQuery(c.name); setSearch(c.name); setOpen(false); }} className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 flex items-center justify-between gap-2">
              <span className="text-slate-800 truncate">{c.name}</span>
              <span className={`text-[11px] px-2 py-0.5 rounded-full shrink-0 ${c.type === 'customer' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{c.type === 'customer' ? 'Customer' : 'Supplier'}</span>
            </button>
          ))}
          {filtered.length === 0 && <div className="px-3 py-2 text-sm text-slate-500">Kontak tidak ditemukan.</div>}
          {q && total > 5 && <div className="px-3 py-2 text-xs text-slate-400 border-t border-slate-100">Menampilkan 5 hasil teratas. Persempit pencarian.</div>}
        </div>
      )}
    </div>
  );
}

function JournalQuickForm({
  value, onChange, onSubmit, submitLabel, error, accounts, contacts, onAddContact, busy,
}: {
  value: JournalFormValue;
  onChange: (v: JournalFormValue) => void;
  onSubmit: (e: React.FormEvent) => void;
  submitLabel: string;
  error: string;
  accounts: Account[];
  contacts: Contact[];
  onAddContact: () => void;
  busy?: boolean;
}) {
  const set = (patch: Partial<JournalFormValue>) => onChange({ ...value, ...patch });
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tanggal</label>
          <input type="date" value={value.date} onChange={e => set({ date: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nominal (Rp)</label>
          <input type="text" value={value.amount} onChange={e => set({ amount: e.target.value })} placeholder="contoh: 1500000" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Deskripsi</label>
          <input type="text" value={value.description} onChange={e => set({ description: e.target.value })} placeholder="Contoh: Pembelian ATK" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
        </div>
        <ContactPicker contacts={contacts} value={value.contact} valueId={value.contactId} onChange={(name, id) => set({ contact: name, contactId: id || '' })} onAddContact={onAddContact} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Akun Debit</label>
          <select value={value.debit} onChange={e => set({ debit: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
            {accounts.map(a => <option key={a.code} value={a.code}>{a.code} - {a.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Akun Kredit</label>
          <select value={value.credit} onChange={e => set({ credit: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
            {accounts.map(a => <option key={a.code} value={a.code}>{a.code} - {a.name}</option>)}
          </select>
        </div>
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <button type="submit" disabled={busy} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-60">
        <Plus className="h-4 w-4" /> {submitLabel}
      </button>
    </form>
  );
}
function StatCard({ label, value, icon: Icon, tone, sub }: { label: string; value: string; icon: React.ElementType; tone: string; sub?: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm min-w-0">
      <div className="flex items-center gap-2 min-w-0">
        <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${tone}`}>
          <Icon className="h-4 w-4" />
        </div>
        <p className="text-sm text-slate-500 truncate" title={label}>{label}</p>
      </div>
      <p className="mt-3 text-xl font-semibold text-slate-900 truncate" title={value}>{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500 truncate" title={sub}>{sub}</p>}
    </div>
  );
}

function Badge({ source }: { source: string }) {
  const cls = source === 'ai' ? 'bg-violet-50 text-violet-700' : source === 'voice' ? 'bg-teal-50 text-teal-700' : 'bg-slate-100 text-slate-600';
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>
      {source === 'ai' ? <Sparkles className="h-3 w-3" /> : source === 'voice' ? <Mic className="h-3 w-3" /> : null}
      {source}
    </span>
  );
}

function formatDate(iso: string) {
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function AppShell({ tab }: { tab: Tab }) {
  const router = useRouter();
  const go = (t: Tab) => { void router.push(tabPath[t]); };
  const { txs, setTxs, contacts, setContacts, accounts, setAccounts, hydrated, loadError, reload } = useData();
  const ACCOUNTS_LIST = accounts.length ? accounts : ACCOUNTS;
  const user = useAuthStore((s) => s.user);
  const businesses = useAuthStore((s) => s.businesses);
  const activeBusinessId = useAuthStore((s) => s.activeBusinessId);
  const setBusinesses = useAuthStore((s) => s.setBusinesses);
  const setActiveBusiness = useAuthStore((s) => s.setActiveBusiness);
  const clearAuth = useAuthStore((s) => s.clear);
  const [newBizName, setNewBizName] = useState('');
  const [bizBusy, setBizBusy] = useState(false);
  const [bizErr, setBizErr] = useState('');
  const [bizEdit, setBizEdit] = useState<{ id: string; name: string } | null>(null);
  const activeBiz = businesses.find((b) => b.id === activeBusinessId) || businesses[0] || null;
  const onLogout = async () => { try { await api.logout(); } finally { clearAuth(); await router.replace('/login'); } };
  const onSwitchBusiness = (id: string) => { setActiveBusiness(id); void reload(); };
  const onCreateBusiness = async () => {
    const name = newBizName.trim();
    if (!name) return;
    setBizBusy(true); setBizErr('');
    try {
      const b = await api.createBusiness({ name, type: 'business' });
      const next = [...businesses, b];
      setBusinesses(next);
      setActiveBusiness(b.id);
      setNewBizName('');
      await reload();
    } catch (e: any) {
      setBizErr(e?.response?.data?.message || 'Gagal membuat bisnis.');
    } finally { setBizBusy(false); }
  };
  const openEditBusiness = (b: { id: string; name: string }) => { setBizErr(''); setBizEdit({ id: b.id, name: b.name }); };
  const saveBusiness = async () => {
    if (!bizEdit) return;
    const name = bizEdit.name.trim();
    if (!name) { setBizErr('Nama bisnis wajib diisi.'); return; }
    setBizBusy(true); setBizErr('');
    try {
      const updated = await api.updateBusiness(bizEdit.id, { name });
      const next = businesses.map((x) => x.id === bizEdit.id ? { ...x, ...updated, name } : x);
      setBusinesses(next);
      setBizEdit(null);
    } catch (e: any) {
      setBizErr(e?.response?.data?.message || 'Gagal menyimpan bisnis.');
    } finally { setBizBusy(false); }
  };
  const onDeleteBusiness = async (b: { id: string; name: string }) => {
    if (!window.confirm('Hapus bisnis "' + b.name + '"? Data bisnis ini bisa ikut terhapus.')) return;
    setBizBusy(true); setBizErr('');
    try {
      await api.deleteBusiness(b.id);
      const list = await api.listBusinesses();
      setBusinesses(list);
      if (activeBusinessId === b.id && list[0]) setActiveBusiness(list[0].id);
      await reload();
    } catch (e: any) {
      setBizErr(e?.response?.data?.message || 'Gagal menghapus bisnis.');
    } finally { setBizBusy(false); }
  };

  const [reportTab, setReportTab] = useState<ReportTab>('laba');
  const [period, setPeriod] = useState('2026-12');
  const [trendRange, setTrendRange] = useState<'1m'|'3m'|'6m'|'1y'>('1m');
  const [search, setSearch] = useState('');

  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [aiResult, setAiResult] = useState<ParseResult | null>(null);
  const [voiceSupported, setVoiceSupported] = useState(true);
  const recognitionRef = React.useRef<any>(null);
  const [aiLog, setAiLog] = useState<{ time: string; text: string; ok: boolean }[]>([]);

  const [mDate, setMDate] = useState(todayISO());
  const [mDesc, setMDesc] = useState('');
  const [mContact, setMContact] = useState('');
  const [mContactId, setMContactId] = useState('');
  const [mContactOpen, setMContactOpen] = useState(false);
  const [mContactQuery, setMContactQuery] = useState('');
  const [mContactSearch, setMContactSearch] = useState('');
  const debouncedContactSearch = useMemo(() => debounce((v: string) => setMContactSearch(v), 500), []);
  useEffect(() => () => { debouncedContactSearch.cancel(); }, [debouncedContactSearch]);
  const [mDebit, setMDebit] = useState('111');
  const [mCredit, setMCredit] = useState('411');
  const [mAmount, setMAmount] = useState('');
  const [mError, setMError] = useState('');

  const [ledgerAccount, setLedgerAccount] = useState('111');
  const [editTx, setEditTx] = useState<Transaction | null>(null);
  const [editErr, setEditErr] = useState('');

  const [cForm, setCForm] = useState<Contact>({ id:'', name:'', type:'customer', phone:'', email:'', address:'', company:'', notes:'' } as any);
  const [cEditing, setCEditing] = useState<string | null>(null);
  const [cErr, setCErr] = useState('');
  const [cBusy, setCBusy] = useState(false);
  const [cModal, setCModal] = useState(false);

  const [aForm, setAForm] = useState<Account>({ code:'', name:'', type:'asset', normal:'debit', subgroup:'' });
  const [aEditing, setAEditing] = useState<string | null>(null);
  const [aErr, setAErr] = useState('');
  const [aBusy, setABusy] = useState(false);
  const [aModal, setAModal] = useState(false);

  const cryptoRandom = () => 'c' + Math.random().toString(36).slice(2,10);


  const saveContact = async () => {
    setCErr('');
    if (!cForm.name.trim()) { setCErr('Nama wajib diisi.'); return; }
    setCBusy(true);
    try {
      if (cEditing) {
        const updated = await api.updateContact(cEditing, cForm);
        setContacts(prev => prev.map(x => x.id === cEditing ? { ...x, ...updated } : x));
      } else {
        const created = await api.createContact({ ...cForm, id: cForm.id || cryptoRandom() });
        setContacts(prev => [...prev, created].sort((a,b)=>a.name.localeCompare(b.name)));
      }
      setCForm({ id:'', name:'', type:'customer', phone:'', email:'', address:'', company:'', notes:'' } as any);
      setCEditing(null);
      setCModal(false);
    } catch (e:any) { setCErr(e?.response?.data?.message || 'Gagal menyimpan kontak.'); }
    finally { setCBusy(false); }
  };
  const startEditContact = (c: Contact) => { setCEditing(c.id); setCForm({ ...c }); setCErr(''); setCModal(true); };
  const openAddContact = () => { setCEditing(null); setCForm({ id:'', name:'', type:'customer', phone:'', email:'', address:'', company:'', notes:'' } as any); setCErr(''); setCModal(true); };
  const cancelEditContact = () => { setCEditing(null); setCForm({ id:'', name:'', type:'customer', phone:'', email:'', address:'', company:'', notes:'' } as any); setCErr(''); setCModal(false); };
  const deleteContact = async (id: string) => {
    if (!confirm('Hapus kontak ini?')) return;
    try { await api.deleteContact(id); setContacts(prev => prev.filter(x => x.id !== id)); if (cEditing===id) cancelEditContact(); }
    catch (e:any) { alert(e?.response?.data?.message || 'Gagal menghapus kontak.'); }
  };

  const saveAccount = async () => {
    setAErr('');
    if (!aForm.code.trim() || !aForm.name.trim()) { setAErr('Kode dan nama akun wajib diisi.'); return; }
    setABusy(true);
    try {
      if (aEditing) {
        const updated = await api.updateAccount(aEditing, aForm);
        setAccounts(prev => prev.map(x => x.code === aEditing ? { ...x, ...updated } : x).sort((x,y)=>x.code.localeCompare(y.code)));
      } else {
        const created = await api.createAccount(aForm);
        setAccounts(prev => [...prev.filter(x=>x.code!==created.code), created].sort((x,y)=>x.code.localeCompare(y.code)));
      }
      setAForm({ code:'', name:'', type:'asset', normal:'debit', subgroup:'' });
      setAEditing(null);
      setAModal(false);
    } catch (e:any) { setAErr(e?.response?.data?.message || 'Gagal menyimpan akun.'); }
    finally { setABusy(false); }
  };
  const startEditAccount = (a: Account) => { setAEditing(a.code); setAForm({ ...a }); setAErr(''); setAModal(true); };
  const openAddAccount = () => { setAEditing(null); setAForm({ code:'', name:'', type:'asset', normal:'debit', subgroup:'' }); setAErr(''); setAModal(true); };
  const cancelEditAccount = () => { setAEditing(null); setAForm({ code:'', name:'', type:'asset', normal:'debit', subgroup:'' }); setAErr(''); setAModal(false); };
  const deleteAccount = async (code: string) => {
    if (!confirm('Hapus akun ini?')) return;
    try { await api.deleteAccount(code); setAccounts(prev => prev.filter(x => x.code !== code)); if (aEditing===code) cancelEditAccount(); }
    catch (e:any) { alert(e?.response?.data?.message || 'Gagal menghapus akun.'); }
  };

  const openEdit = (t: Transaction) => {
    setEditErr('');
    setEditTx(JSON.parse(JSON.stringify(t)));
  };
  const deriveCategory = (lines: JournalLine[]) => {
    const main = lines.find(l => l.debit > 0 && l.accountCode !== '111' && l.accountCode !== '112')
      || lines.find(l => l.credit > 0 && l.accountCode !== '111' && l.accountCode !== '112')
      || lines[0];
    const acc = ACCOUNTS_LIST.find(a => a.code === main?.accountCode);
    return acc?.name || 'Umum';
  };

  const saveEdit = async () => {
    if (!editTx) return;
    const totalD = editTx.lines.reduce((s,l)=>s+Number(l.debit||0),0);
    const totalC = editTx.lines.reduce((s,l)=>s+Number(l.credit||0),0);
    if (!editTx.description.trim()) { setEditErr('Deskripsi wajib diisi.'); return; }
    if (totalD <= 0 || totalD !== totalC) { setEditErr('Total debit dan kredit harus seimbang.'); return; }
    if (editTx.lines.some(l => !l.accountCode)) { setEditErr('Akun wajib dipilih.'); return; }
    try {
      const payload = { ...editTx, category: deriveCategory(editTx.lines) };
      const saved = await api.updateTransaction(editTx.id, payload);
      setTxs(prev => prev.map(x => x.id === saved.id ? saved : x));
      setEditTx(null);
    } catch {
      setEditErr('Gagal menyimpan perubahan ke server.');
    }
  };
  const setEditLine = (idx: number, patch: Partial<JournalLine>) => {
    if (!editTx) return;
    const lines = editTx.lines.map((l,i) => i===idx ? { ...l, ...patch } : l);
    setEditTx({ ...editTx, lines, category: deriveCategory(lines) });
  };
  const setEditLineAccount = (idx: number, code: string) => {
    const a = ACCOUNTS_LIST.find(x=>x.code===code);
    setEditLine(idx, { accountCode: code, accountName: a?.name || code });
  };

  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) setVoiceSupported(false);
  }, []);

  const filteredTxs = useMemo(() => {
    return txs.filter(t => inPeriod(t.date, period)).filter(t => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return t.description.toLowerCase().includes(q) || (t.ref || '').toLowerCase().includes(q) || (t.contact || '').toLowerCase().includes(q) || t.lines.some(l => l.accountName.toLowerCase().includes(q) || l.accountCode.includes(q));
    });
  }, [txs, period, search]);

  const allForReports = useMemo(() => txs.filter(t => inPeriod(t.date, period)), [txs, period]);

  const is = incomeStatement(allForReports, ACCOUNTS_LIST);
  const bs = balanceSheet(allForReports, ACCOUNTS_LIST);
  const cf = cashFlow(allForReports);
  const tb = trialBalance(allForReports, ACCOUNTS_LIST);
  const eq = equityChanges(allForReports, period === 'all' ? 'Semua Periode' : monthLabel(period + '-01'));
  const ar = receivables(allForReports, contacts);
  const ap = payables(allForReports);
  const totalAsset = sumByType('asset', allForReports);
  const recent = [...filteredTxs].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 8);
  const ledger = ledgerForAccount(ledgerAccount, allForReports, ACCOUNTS_LIST);

  const periods = useMemo(() => {
    const set = new Set<string>();
    txs.forEach(t => set.add(t.date.slice(0, 7)));
    set.add('2026-12');
    return Array.from(set).sort().reverse();
  }, [txs]);

  const dailySeries = useMemo(() => {
    const now = new Date();
    const from = new Date(now);
    if (trendRange === '1m') from.setMonth(from.getMonth() - 1);
    else if (trendRange === '3m') from.setMonth(from.getMonth() - 3);
    else if (trendRange === '6m') from.setMonth(from.getMonth() - 6);
    else from.setFullYear(from.getFullYear() - 1);
    from.setHours(0,0,0,0);
    const map = new Map<string, { date: string; label: string; pendapatan: number; beban: number; laba: number }>();
    for (const t of txs) {
      const d = t.date;
      if (!d) continue;
      const dt = new Date(d + 'T00:00:00');
      if (isNaN(dt.getTime()) || dt < from) continue;
      if (!map.has(d)) {
        const label = dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
        map.set(d, { date: d, label, pendapatan: 0, beban: 0, laba: 0 });
      }
      const row = map.get(d)!;
      for (const l of t.lines) {
        const acc = ACCOUNTS_LIST.find(a => a.code === l.accountCode);
        if (!acc) continue;
        if (acc.type === 'revenue') row.pendapatan += Number(l.credit || 0) - Number(l.debit || 0);
        if (acc.type === 'expense') row.beban += Number(l.debit || 0) - Number(l.credit || 0);
      }
      row.laba = row.pendapatan - row.beban;
    }
    return Array.from(map.values()).sort((a,b)=>a.date.localeCompare(b.date));
  }, [txs, ACCOUNTS_LIST, trendRange]);

  const expenseBreakdown = useMemo(() => {
    return ACCOUNTS_LIST
      .filter(a => a.type === 'expense')
      .map(a => ({ name: a.name, value: accountBalance(a.code, allForReports, ACCOUNTS_LIST) }))
      .filter(x => x.value > 0)
      .sort((a,b)=>b.value-a.value)
      .slice(0, 6);
  }, [allForReports, ACCOUNTS_LIST]);

  const cashPosition = accountBalance('111', allForReports, ACCOUNTS_LIST) + accountBalance('112', allForReports, ACCOUNTS_LIST);
  const receivableBal = accountBalance('113', allForReports, ACCOUNTS_LIST);
  const payableBal = accountBalance('211', allForReports, ACCOUNTS_LIST);
  const margin = is.totalRevenue > 0 ? (is.netIncome / is.totalRevenue) * 100 : 0;
  const txCount = allForReports.length;

  const parseWithAI = async (text: string): Promise<ParseResult> => {
    try {
      const r = await api.aiParse(text);
      if (r && typeof r === 'object') {
        // fallback to local parser when server has no key or AI fails
        if (!r.ok && typeof r.explanation === 'string' && r.explanation.includes('GROQ_API_KEY')) {
          return parseVoiceCommand(text);
        }
        if (r.ok || r.explanation) return r as ParseResult;
      }
    } catch {}
    return parseVoiceCommand(text);
  };

  const finalHandledRef = React.useRef(false);
  const startListening = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setVoiceSupported(false); return; }
    const rec = new SR();
    rec.lang = 'id-ID';
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = async (e: any) => {
      let text = '';
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      setTranscript(text);
      if (e.results[0].isFinal && !finalHandledRef.current) {
        finalHandledRef.current = true;
        recognitionRef.current?.stop?.();
        setListening(false);
        const res = await parseWithAI(text);
        setAiResult(res);
        setAiLog(prev => [{ time: new Date().toLocaleTimeString('id-ID'), text, ok: res.ok }, ...prev].slice(0, 8));
      }
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    finalHandledRef.current = false;
    setTranscript('');
    setAiResult(null);
    rec.start();
    setListening(true);
  };

  const stopListening = async () => {
    recognitionRef.current?.stop?.();
    setListening(false);
    if (!finalHandledRef.current && transcript.trim()) {
      finalHandledRef.current = true;
      const res = await parseWithAI(transcript);
      setAiResult(res);
      setAiLog(prev => [{ time: new Date().toLocaleTimeString('id-ID'), text: transcript, ok: res.ok }, ...prev].slice(0, 8));
    }
  };

  const handleManualParse = async () => {
    if (!transcript.trim()) return;
    const res = await parseWithAI(transcript);
    setAiResult(res);
    setAiLog(prev => [{ time: new Date().toLocaleTimeString('id-ID'), text: transcript, ok: res.ok }, ...prev].slice(0, 8));
  };

  const confirmAI = async () => {
    if (!aiResult?.ok || !aiResult.transaction) return;
    const tx: Transaction = { id: uid(), ref: nextRef(txs), ...aiResult.transaction, source: 'ai' };
    try {
      const saved = await api.createTransaction(tx);
      setTxs(prev => [...prev, saved]);
      setAiResult({ ...aiResult, explanation: `Tersimpan sebagai ${saved.ref || tx.ref}. Jurnal debit/kredit seimbang telah masuk ke server.`, confidence: 1 });
      setTranscript('');
      setTimeout(() => { setAiResult(null); go('jurnal'); }, 900);
    } catch {
      setAiResult({ ...aiResult, ok: false, explanation: 'Gagal menyimpan ke server. Cek koneksi server.' });
    }
  };

  const deleteTx = async (id: string) => {
    try { await api.deleteTransaction(id); setTxs(prev => prev.filter(t => t.id !== id)); }
    catch { alert('Gagal menghapus di server.'); }
  };



  const addManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseInt(mAmount.replace(/[^0-9]/g, ''), 10);
    if (!mDesc.trim()) { setMError('Deskripsi wajib diisi.'); return; }
    if (!amount || amount <= 0) { setMError('Nominal tidak valid.'); return; }
    if (mDebit === mCredit) { setMError('Akun debit dan kredit tidak boleh sama.'); return; }
    const da = ACCOUNTS_LIST.find(a => a.code === mDebit);
    const ca = ACCOUNTS_LIST.find(a => a.code === mCredit);
    if (!da || !ca) { setMError('Akun tidak valid.'); return; }
    const tx: Transaction = {
      id: uid(), ref: nextRef(txs), date: mDate, description: mDesc.trim(), category: (ACCOUNTS_LIST.find(a=>a.code===mDebit)?.name || 'Umum'), contact: mContact || undefined, contactId: mContactId || undefined, source: 'manual',
      lines: [
        { accountCode: da.code, accountName: da.name, debit: amount, credit: 0 },
        { accountCode: ca.code, accountName: ca.name, debit: 0, credit: amount },
      ],
    };
    try {
      const saved = await api.createTransaction(tx);
      setTxs(prev => [...prev, saved]);
      setMDesc(''); setMAmount(''); setMContact(''); setMContactId(''); setMContactQuery(''); setMContactSearch(''); setMContactOpen(false); setMError('');
    } catch {
      setMError('Gagal menyimpan ke server.');
    }
  };

  const exportCSV = () => {
    const header = ['Tanggal', 'Ref', 'Deskripsi', 'Kontak', 'Akun', 'Debit', 'Kredit', 'Sumber'];
    const rows: string[][] = [];
    filteredTxs.forEach(t => t.lines.forEach(l => rows.push([t.date, t.ref || '', t.description, t.contact || '', `${l.accountCode} ${l.accountName}`, String(l.debit || ''), String(l.credit || ''), t.source])));
    const csv = [header, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `jurnal-${period}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  if (!hydrated) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Memuat data dari server...</div>;
  }
  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600">
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm max-w-md text-center">
          <p className="font-medium text-rose-700 mb-2">Gagal memuat data</p>
          <p className="text-sm mb-4">{loadError}</p>
          <button onClick={() => { void reload(); }} className="px-4 py-2 rounded-lg bg-teal-700 text-white text-sm">Coba lagi</button>
        </div>
      </div>
    );
  }

  const periodLabelText = period === 'all' ? 'Semua Periode' : monthLabel(period + '-01');

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex">
        <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
          <div className="px-6 py-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <img src="/icon.svg" alt="Akuntansi" className="h-10 w-10 rounded-xl" />
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 leading-tight truncate">{activeBiz?.name || 'Pilih Bisnis'}</p>
                <p className="text-xs text-slate-500 truncate">Bisnis aktif</p>
              </div>
            </div>
            <button onClick={() => void router.push('/company')} className="mt-3 text-xs text-teal-700 hover:text-teal-800 font-medium">Kelola bisnis / toko →</button>
          </div>
          <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
            {nav.map(item => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button key={item.id} onClick={() => go(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${active ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
          <div className="p-4 border-t border-slate-100 space-y-3">
            <div className="px-1">
              <div className="text-sm font-medium text-slate-800 truncate">{user?.name || 'User'}</div>
              <div className="text-xs text-slate-500 truncate">{user?.email || ''}</div>
              <button onClick={onLogout} className="mt-2 w-full flex items-center gap-2 px-2 py-2 rounded-lg text-sm text-slate-600 hover:bg-slate-100">
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </div>
          </div>
        </aside>

        <div className="lg:pl-72 flex-1 min-w-0">
          <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-200">
            <div className="px-4 sm:px-6 py-4 flex items-center justify-between gap-4 flex-wrap">
              <div>
                <p className="text-xs text-teal-700 font-medium">{activeBiz?.name || 'Pilih bisnis'}</p>
                <h1 className="text-lg sm:text-xl font-semibold text-slate-900">{nav.find(n => n.id === tab)?.label}</h1>
                <p className="text-sm text-slate-500">Periode: {periodLabelText} &bull; {filteredTxs.length} transaksi</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  <Calendar className="h-4 w-4 text-slate-500" />
                  <select value={period} onChange={e => setPeriod(e.target.value)} className="bg-transparent text-sm text-slate-700 focus:outline-none">
                    <option value="2026-12">Desember 2026</option>
                    {periods.filter(p => p !== '2026-12').map(p => <option key={p} value={p}>{monthLabel(p + '-01')}</option>)}
                    <option value="all">Semua Periode</option>
                  </select>
                </div>
                <button onClick={() => { go('transaksi'); setTimeout(() => document.getElementById('voice-panel')?.scrollIntoView({ behavior: 'smooth' }), 100); }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800">
                  <Mic className="h-4 w-4" /> <span className="hidden sm:inline">Input Suara</span>
                </button>
              </div>
            </div>
            <div className="lg:hidden px-4 pb-3 flex gap-2 overflow-x-auto">
              {nav.map(item => {
                const Icon = item.icon;
                const active = tab === item.id;
                return <button key={item.id} onClick={() => go(item.id)} className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm whitespace-nowrap ${active ? 'bg-teal-50 text-teal-800 font-medium' : 'text-slate-600 bg-slate-50'}`}><Icon className="h-4 w-4" />{item.label}</button>;
              })}
            </div>
          </header>

          <main className="p-4 sm:p-6 space-y-6">
            {tab === 'dashboard' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">
                  <StatCard label="Total Aset" value={formatIDR(totalAsset)} icon={Wallet} tone="bg-teal-50 text-teal-700" sub="Kas + Bank + Piutang + Aset" />
                  <StatCard label="Saldo Kas & Bank" value={formatIDR(cashPosition)} icon={Landmark} tone="bg-sky-50 text-sky-700" sub="Posisi likuid saat ini" />
                  <StatCard label="Pendapatan" value={formatIDR(is.totalRevenue)} icon={TrendingUp} tone="bg-emerald-50 text-emerald-700" sub={periodLabelText} />
                  <StatCard label="Beban" value={formatIDR(is.totalExpense)} icon={TrendingDown} tone="bg-rose-50 text-rose-700" sub={periodLabelText} />
                  <StatCard label="Laba Bersih" value={formatIDR(is.netIncome)} icon={BadgeDollarSign} tone="bg-amber-50 text-amber-700" sub={is.netIncome >= 0 ? 'Profit' : 'Rugi'} />
                  <StatCard label="Margin Laba" value={`${margin.toFixed(1)}%`} icon={BarChart3} tone="bg-violet-50 text-violet-700" sub={`${txCount} transaksi periode ini`} />
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  <div className="xl:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
                      <div>
                        <h2 className="font-semibold text-slate-900">Tren Pendapatan & Beban</h2>
                        <p className="text-sm text-slate-500">Pergerakan pendapatan, beban, dan laba per tanggal</p>
                      </div>
                      <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1">
                        {([['1m','1B'],['3m','3B'],['6m','6B'],['1y','1T']] as const).map(([k,label]) => (
                          <button key={k} onClick={() => setTrendRange(k)} className={`px-2.5 py-1.5 text-xs font-medium rounded-md ${trendRange===k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>{label}</button>
                        ))}
                      </div>
                    </div>
                    <div className="p-5 h-80">
                      {dailySeries.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-sm text-slate-500">Belum ada data transaksi untuk grafik.</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={dailySeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} />
                            <YAxis tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(v:number)=> formatIDR(Number(v||0))} width={100} />
                            <Tooltip formatter={(value: any) => formatIDR(Number(value || 0))} labelFormatter={(label:any, payload:any)=> payload?.[0]?.payload?.date ? formatDate(payload[0].payload.date) : label} />
                            <Legend />
                            <Line type="monotone" dataKey="pendapatan" name="Pendapatan" stroke="#0f766e" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                            <Line type="monotone" dataKey="beban" name="Beban" stroke="#f43f5e" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                            <Line type="monotone" dataKey="laba" name="Laba Bersih" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                    <div className="px-5 py-4 border-b border-slate-100">
                      <h2 className="font-semibold text-slate-900">Beban Terbesar</h2>
                      <p className="text-sm text-slate-500">Top kategori beban periode terpilih</p>
                    </div>
                    <div className="p-5 h-80">
                      {expenseBreakdown.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-sm text-slate-500">Belum ada beban pada periode ini.</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={expenseBreakdown} layout="vertical" margin={{ top: 4, right: 12, left: 8, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                            <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(v:number)=> v>=1000000 ? (v/1000000).toFixed(1)+'jt' : v>=1000 ? (v/1000).toFixed(0)+'rb' : String(v)} />
                            <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} width={110} />
                            <Tooltip formatter={(value: any) => formatIDR(Number(value || 0))} />
                            <Bar dataKey="value" name="Beban" radius={[0,4,4,0]} barSize={22}>
                              {expenseBreakdown.map((_, i) => <Cell key={i} fill={['#0f766e','#14b8a6','#f59e0b','#f43f5e','#6366f1','#64748b'][i % 6]} />)}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  <div className="xl:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                      <h2 className="font-semibold text-slate-900">Transaksi Terbaru</h2>
                      <button onClick={() => go('jurnal')} className="text-sm text-teal-700 hover:underline">Lihat jurnal</button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-slate-500">
                          <tr>
                            <th className="text-left px-5 py-3 font-medium">Tanggal</th>
                            <th className="text-left px-5 py-3 font-medium">Ref</th>
                            <th className="text-left px-5 py-3 font-medium">Deskripsi</th>
                            <th className="text-left px-5 py-3 font-medium">Sumber</th>
                            <th className="text-right px-5 py-3 font-medium">Nominal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {recent.map(t => {
                            const amount = t.lines.reduce((s, l) => s + l.debit, 0);
                            return (
                              <tr key={t.id} className="hover:bg-slate-50/60">
                                <td className="px-5 py-3 text-slate-600 whitespace-nowrap">{formatDate(t.date)}</td>
                                <td className="px-5 py-3 text-slate-500 whitespace-nowrap">{t.ref || '-'}</td>
                                <td className="px-5 py-3 text-slate-900">{t.description}</td>
                                <td className="px-5 py-3"><Badge source={t.source} /></td>
                                <td className="px-5 py-3 text-right font-medium text-slate-900 whitespace-nowrap">{formatIDR(amount)}</td>
                              </tr>
                            );
                          })}
                          {recent.length === 0 && (
                            <tr><td colSpan={5} className="px-5 py-8 text-center text-slate-500">Belum ada transaksi.</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                      <h2 className="font-semibold text-slate-900 mb-4">Posisi Keuangan</h2>
                      <div className="space-y-3 text-sm">
                        <div className="flex justify-between"><span className="text-slate-600">Kas</span><span className="font-medium">{formatIDR(accountBalance('111', allForReports, ACCOUNTS_LIST))}</span></div>
                        <div className="flex justify-between"><span className="text-slate-600">Bank BCA</span><span className="font-medium">{formatIDR(accountBalance('112', allForReports, ACCOUNTS_LIST))}</span></div>
                        <div className="flex justify-between"><span className="text-slate-600">Piutang Usaha</span><span className="font-medium">{formatIDR(accountBalance('113', allForReports, ACCOUNTS_LIST))}</span></div>
                        <div className="flex justify-between"><span className="text-slate-600">Utang Usaha</span><span className="font-medium text-rose-700">{formatIDR(accountBalance('211', allForReports, ACCOUNTS_LIST))}</span></div>
                        <div className="border-t border-slate-200 pt-3 flex justify-between"><span className="font-semibold text-slate-900">Saldo Kas+Bank</span><span className="font-semibold text-teal-700">{formatIDR(cashPosition)}</span></div>
                        <div className="flex justify-between"><span className="text-slate-600">Laba Bersih</span><span className={`font-semibold ${is.netIncome >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{formatIDR(is.netIncome)}</span></div>
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                      <h2 className="font-semibold text-slate-900 mb-3">Alur Input AI</h2>
                      <div className="space-y-3 text-sm">
                        {[
                          { n: '1', t: 'Ucapkan/ketik transaksi', d: 'Contoh: "bayar gaji 6 juta"' },
                          { n: '2', t: 'AI deteksi akun & nominal', d: 'Aturan akuntansi diterapkan otomatis' },
                          { n: '3', t: 'Jurnal seimbang tersimpan', d: 'Masuk ke server & semua laporan' },
                        ].map(s => (
                          <div key={s.n} className="flex gap-3">
                            <div className="h-6 w-6 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center text-xs font-semibold flex-shrink-0">{s.n}</div>
                            <div><p className="font-medium text-slate-800">{s.t}</p><p className="text-slate-500 text-xs">{s.d}</p></div>
                          </div>
                        ))}
                      </div>
                      <button onClick={() => go('transaksi')} className="mt-4 w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium hover:bg-violet-700">
                        <Sparkles className="h-4 w-4" /> Coba Input Suara
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {tab === 'transaksi' && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div id="voice-panel" className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                  <div className="mb-4">
                    <h2 className="font-semibold text-slate-900 flex items-center gap-2"><Sparkles className="h-5 w-5 text-violet-600" /> Input Suara + AI ke Jurnal</h2>
                    <p className="text-sm text-slate-500 mt-1">Ucapkan/ketik transaksi, AI konversi ke akun & jurnal (debit/kredit) otomatis.</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button onClick={listening ? stopListening : startListening}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white ${listening ? 'bg-rose-600 hover:bg-rose-700' : 'bg-teal-700 hover:bg-teal-800'}`}>
                      {listening ? <><MicOff className="h-4 w-4" /> Stop</> : <><Mic className="h-4 w-4" /> Mulai Bicara</>}
                    </button>
                    {listening && <span className="text-sm text-rose-600 flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />Mendengarkan...</span>}
                  </div>
                  {!voiceSupported && (
                    <p className="mt-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                      Browser tidak mendukung Speech Recognition. Ketik perintah manual lalu klik &quot;Proses dengan AI&quot;.
                    </p>
                  )}

                  <div className="mt-4">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Perintah suara / teks</label>
                    <textarea value={transcript} onChange={e => setTranscript(e.target.value)} rows={3}
                      placeholder='Contoh: "Bayar gaji karyawan 6 juta lewat bank" atau "Terima pendapatan jasa 2.500.000 dari PT Maju Jaya"'
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                    <div className="mt-2 flex gap-2">
                      <button onClick={handleManualParse} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium hover:bg-violet-700">
                        <Sparkles className="h-4 w-4" /> Proses dengan AI
                      </button>
                      <button onClick={() => { setTranscript(''); setAiResult(null); }} className="px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-600 hover:bg-slate-50">Reset</button>
                    </div>
                  </div>

                  {aiResult && (
                    <div className={`mt-4 rounded-lg border p-4 ${aiResult.ok ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                      <div className="flex items-start gap-2">
                        {aiResult.ok ? <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5" /> : <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />}
                        <div className="flex-1">
                          <p className={`text-sm font-medium ${aiResult.ok ? 'text-emerald-900' : 'text-amber-900'}`}>{aiResult.ok ? 'Hasil Konversi AI' : 'Perlu klarifikasi'}</p>
                          <p className={`text-sm mt-1 ${aiResult.ok ? 'text-emerald-800' : 'text-amber-800'}`}>{aiResult.explanation}</p>
                          <div className="mt-2 flex flex-wrap gap-2 text-xs">
                            <span className="px-2 py-1 rounded bg-white/70 border border-slate-200 text-slate-600">Nominal: <b className="text-slate-900">{aiResult.detected.amount ? formatIDR(aiResult.detected.amount) : '-'}</b></span>
                            <span className="px-2 py-1 rounded bg-white/70 border border-slate-200 text-slate-600">Metode: <b className="text-slate-900">{aiResult.detected.method}</b></span>
                            <span className="px-2 py-1 rounded bg-white/70 border border-slate-200 text-slate-600">Jenis: <b className="text-slate-900">{aiResult.detected.kind}</b></span>
                            {aiResult.detected.contact && <span className="px-2 py-1 rounded bg-white/70 border border-slate-200 text-slate-600">Kontak: <b className="text-slate-900">{aiResult.detected.contact}</b></span>}
                          </div>
                          {aiResult.ok && aiResult.transaction && (
                            <div className="mt-3 bg-white/70 rounded-lg border border-emerald-200 p-3 text-sm">
                              <div className="grid grid-cols-2 gap-2">
                                <div><span className="text-slate-500">Tanggal:</span> <span className="text-slate-900">{aiResult.transaction.date}</span></div>
                                <div><span className="text-slate-500">Kategori:</span> <span className="text-slate-900">{aiResult.transaction.category}</span></div>
                                <div className="col-span-2"><span className="text-slate-500">Deskripsi:</span> <span className="text-slate-900">{aiResult.transaction.description}</span></div>
                              </div>
                              <table className="w-full mt-3 text-xs">
                                <thead><tr className="text-slate-500"><th className="text-left py-1">Akun</th><th className="text-right py-1">Debit</th><th className="text-right py-1">Kredit</th></tr></thead>
                                <tbody>
                                  {aiResult.transaction.lines.map((l, i) => (
                                    <tr key={i} className="border-t border-emerald-100">
                                      <td className="py-1 text-slate-800">{l.accountCode} - {l.accountName}</td>
                                      <td className="py-1 text-right">{l.debit ? formatIDR(l.debit) : '-'}</td>
                                      <td className="py-1 text-right">{l.credit ? formatIDR(l.credit) : '-'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              <button onClick={confirmAI} className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800">
                                <CheckCircle2 className="h-4 w-4" /> Simpan ke Jurnal & Laporan
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="text-xs font-medium text-slate-500 mb-2">Contoh perintah cepat:</p>
                    <div className="flex flex-wrap gap-2">
                      {['Bayar gaji 6 juta', 'Terima pendapatan jasa 2.500.000 dari PT Maju Jaya', 'Beli perlengkapan 300 ribu', 'Bayar listrik 750 ribu', 'Setor modal 10 juta', 'Bayar internet 450 ribu via bank', 'Terima piutang 5 juta dari CV Sinar Abadi'].map(s => (
                        <button key={s} onClick={() => { setTranscript(s); setAiResult(parseVoiceCommand(s)); }} className="text-xs px-2.5 py-1.5 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200">{s}</button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                    <h2 className="font-semibold text-slate-900 flex items-center gap-2"><Plus className="h-5 w-5 text-teal-700" /> Input Manual (Jurnal Cepat)</h2>
                    <p className="text-sm text-slate-500 mt-1">Pilih akun debit/kredit langsung. Tetap masuk ke jurnal dan semua laporan.</p>
                    <div className="mt-4">
                      <JournalQuickForm
                        value={{ date: mDate, description: mDesc, contact: mContact, contactId: mContactId, debit: mDebit, credit: mCredit, amount: mAmount }}
                        onChange={(v) => { setMDate(v.date); setMDesc(v.description); setMContact(v.contact); setMContactId(v.contactId || ''); setMDebit(v.debit); setMCredit(v.credit); setMAmount(v.amount); setMContactQuery(v.contact); setMContactSearch(v.contact); }}
                        onSubmit={addManual}
                        submitLabel="Simpan Transaksi"
                        error={mError}
                        accounts={ACCOUNTS_LIST}
                        contacts={contacts}
                        onAddContact={openAddContact}
                      />
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                    <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2"><FileText className="h-4 w-4 text-slate-500" /> Log Konversi AI (sesi ini)</h3>
                    {aiLog.length === 0 ? <p className="text-sm text-slate-500">Belum ada perintah diproses.</p> : (
                      <div className="space-y-2 max-h-48 overflow-auto">
                        {aiLog.map((l, i) => (
                          <div key={i} className="text-xs border border-slate-100 rounded-lg p-2 flex items-start gap-2">
                            <span className={`mt-0.5 h-2 w-2 rounded-full flex-shrink-0 ${l.ok ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                            <div><span className="text-slate-400">{l.time}</span> <span className="text-slate-700">{l.text}</span></div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === 'jurnal' && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <h2 className="font-semibold text-slate-900">Jurnal Umum</h2>
                    <p className="text-sm text-slate-500">Semua transaksi tercatat debit/kredit seimbang. Sumber: manual / voice / AI.</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="relative">
                      <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                      <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari deskripsi/akun/kontak..." className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-teal-500" />
                    </div>
                    <button onClick={exportCSV} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">
                      <ArrowDownLeft className="h-4 w-4" /> Export CSV
                    </button>
                    <button onClick={() => window.print()} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">
                      <Printer className="h-4 w-4" /> Cetak
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="text-left px-5 py-3 font-medium">Tanggal</th>
                        <th className="text-left px-5 py-3 font-medium">Ref</th>
                        <th className="text-left px-5 py-3 font-medium">Deskripsi / Akun</th>
                        <th className="text-left px-5 py-3 font-medium">Sumber</th>
                        <th className="text-right px-5 py-3 font-medium">Debit</th>
                        <th className="text-right px-5 py-3 font-medium">Kredit</th>
                        <th className="px-4 py-3"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {[...filteredTxs].sort((a,b)=> b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).map(t => {
                        const amount = t.lines.reduce((s,l)=>s+l.debit,0);
                        return (
                          <tr key={t.id} className="bg-white align-top">
                            <td className="px-5 py-3 text-slate-700 whitespace-nowrap">{formatDate(t.date)}</td>
                            <td className="px-5 py-3 text-slate-500 whitespace-nowrap">{t.ref || '-'}</td>
                            <td className="px-5 py-3 text-slate-900 font-medium">
                              {t.description}
                              {t.contact && <span className="ml-2 text-xs text-slate-500">({t.contact})</span>}
                              <div className="mt-2 space-y-1">
                                {t.lines.map((l, i) => (
                                  <div key={i} className={`text-xs ${l.credit ? 'pl-6 text-slate-600' : 'text-slate-700'}`}>
                                    {l.accountCode} - {l.accountName}
                                  </div>
                                ))}
                              </div>
                            </td>
                            <td className="px-5 py-3"><Badge source={t.source} /></td>
                            <td className="px-5 py-3 text-right whitespace-nowrap">
                              {t.lines.map((l,i)=><div key={i} className="text-xs py-0.5">{l.debit ? formatIDR(l.debit) : <span className="text-slate-300">-</span>}</div>)}
                              <div className="mt-2 text-xs font-semibold text-slate-700 border-t border-slate-100 pt-1">{formatIDR(amount)}</div>
                            </td>
                            <td className="px-5 py-3 text-right whitespace-nowrap">
                              {t.lines.map((l,i)=><div key={i} className="text-xs py-0.5">{l.credit ? formatIDR(l.credit) : <span className="text-slate-300">-</span>}</div>)}
                              <div className="mt-2 text-xs font-semibold text-slate-700 border-t border-slate-100 pt-1">{formatIDR(amount)}</div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1">
                                <button onClick={() => openEdit(t)} className="p-1.5 rounded hover:bg-teal-50 text-slate-400 hover:text-teal-700" title="Edit">
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button onClick={() => deleteTx(t.id)} className="p-1.5 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600" title="Hapus">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredTxs.length === 0 && (
                        <tr><td colSpan={7} className="px-5 py-10 text-center text-slate-500">Belum ada transaksi untuk filter ini.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'buku-besar' && (
              <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <h2 className="font-semibold text-slate-900 mb-3">Pilih Akun</h2>
                  <div className="space-y-1 max-h-[70vh] overflow-auto">
                    {ACCOUNTS_LIST.map(a => {
                      const bal = accountBalance(a.code, allForReports, ACCOUNTS_LIST);
                      const active = ledgerAccount === a.code;
                      return (
                        <button key={a.code} onClick={() => setLedgerAccount(a.code)} className={`w-full text-left px-3 py-2 rounded-lg text-sm ${active ? 'bg-teal-50 text-teal-800 border border-teal-200' : 'hover:bg-slate-50 text-slate-700'}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium">{a.code}</span>
                            {bal !== 0 && <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{formatIDR(bal)}</span>}
                          </div>
                          <div className="text-xs text-slate-500 truncate">{a.name}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="xl:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap">
                    <div>
                      <h2 className="font-semibold text-slate-900">Buku Besar: {ledger.account?.code} - {ledger.account?.name}</h2>
                      <p className="text-sm text-slate-500">Saldo normal: {ledger.account?.normal} &bull; {periodLabelText}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">Saldo Akhir</p>
                      <p className="text-lg font-semibold text-teal-700">{formatIDR(ledger.endingBalance)}</p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="text-left px-5 py-3 font-medium">Tanggal</th>
                          <th className="text-left px-5 py-3 font-medium">Ref</th>
                          <th className="text-left px-5 py-3 font-medium">Keterangan</th>
                          <th className="text-right px-5 py-3 font-medium">Debit</th>
                          <th className="text-right px-5 py-3 font-medium">Kredit</th>
                          <th className="text-right px-5 py-3 font-medium">Saldo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {ledger.entries.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">Belum ada mutasi untuk akun ini.</td></tr>}
                        {ledger.entries.map((e, i) => (
                          <tr key={i}>
                            <td className="px-5 py-3 text-slate-600 whitespace-nowrap">{formatDate(e.date)}</td>
                            <td className="px-5 py-3 text-slate-500">{e.ref || '-'}</td>
                            <td className="px-5 py-3 text-slate-800">{e.description}</td>
                            <td className="px-5 py-3 text-right">{e.debit ? formatIDR(e.debit) : '-'}</td>
                            <td className="px-5 py-3 text-right">{e.credit ? formatIDR(e.credit) : '-'}</td>
                            <td className="px-5 py-3 text-right font-medium text-slate-900">{formatIDR(e.balance)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {tab === 'laporan' && (
              <div className="space-y-4">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-2 flex flex-wrap gap-2">
                  {([
                    { id: 'laba', label: 'Laba Rugi' },
                    { id: 'neraca', label: 'Neraca' },
                    { id: 'modal', label: 'Perubahan Modal' },
                    { id: 'arus', label: 'Arus Kas' },
                    { id: 'saldo', label: 'Neraca Saldo' },
                  ] as { id: ReportTab; label: string }[]).map(r => (
                    <button key={r.id} onClick={() => setReportTab(r.id)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium ${reportTab === r.id ? 'bg-teal-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
                      {r.label}
                    </button>
                  ))}
                  <div className="ml-auto flex items-center gap-2">
                    <button onClick={() => window.print()} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50"><Printer className="h-4 w-4" /> Cetak</button>
                  </div>
                </div>

                {reportTab === 'laba' && (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-5 border-b border-slate-100">
                      <h2 className="text-lg font-semibold text-slate-900">Laporan Laba Rugi</h2>
                      <p className="text-sm text-slate-500">Periode: {periodLabelText}</p>
                    </div>
                    <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 mb-3">Pendapatan</h3>
                        <div className="space-y-2 text-sm">
                          {is.revenue.length === 0 && <p className="text-slate-400">Tidak ada pendapatan.</p>}
                          {is.revenue.map(a => (
                            <div key={a.code} className="flex justify-between"><span className="text-slate-600">{a.code} - {a.name}</span><span className="text-slate-900">{formatIDR(a.balance)}</span></div>
                          ))}
                          <div className="flex justify-between border-t border-slate-200 pt-2 font-medium"><span>Total Pendapatan</span><span className="text-emerald-700">{formatIDR(is.totalRevenue)}</span></div>
                        </div>
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 mb-3">Beban</h3>
                        <div className="space-y-2 text-sm">
                          {is.expense.length === 0 && <p className="text-slate-400">Tidak ada beban.</p>}
                          {is.expense.map(a => (
                            <div key={a.code} className="flex justify-between"><span className="text-slate-600">{a.code} - {a.name}</span><span className="text-slate-900">{formatIDR(a.balance)}</span></div>
                          ))}
                          <div className="flex justify-between border-t border-slate-200 pt-2 font-medium"><span>Total Beban</span><span className="text-rose-700">({formatIDR(is.totalExpense)})</span></div>
                        </div>
                      </div>
                    </div>
                    <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
                      <span className="font-semibold text-slate-900">LABA (RUGI) BERSIH</span>
                      <span className={`text-xl font-bold ${is.netIncome >= 0 ? 'text-teal-700' : 'text-rose-700'}`}>{formatIDR(is.netIncome)}</span>
                    </div>
                  </div>
                )}

                {reportTab === 'neraca' && (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-5 border-b border-slate-100">
                      <h2 className="text-lg font-semibold text-slate-900">Neraca (Laporan Posisi Keuangan)</h2>
                      <p className="text-sm text-slate-500">Per {periodLabelText}</p>
                    </div>
                    <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 mb-3">Aset</h3>
                        <div className="space-y-2 text-sm">
                          {bs.assets.map(a => (
                            <div key={a.code} className="flex justify-between"><span className="text-slate-600">{a.code} - {a.name}</span><span className="text-slate-900">{formatIDR(a.balance)}</span></div>
                          ))}
                          <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold"><span>Total Aset</span><span>{formatIDR(bs.totalAssets)}</span></div>
                        </div>
                      </div>
                      <div className="space-y-6">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900 mb-3">Liabilitas</h3>
                          <div className="space-y-2 text-sm">
                            {bs.liabilities.length === 0 && <p className="text-slate-400">Tidak ada liabilitas.</p>}
                            {bs.liabilities.map(a => (
                              <div key={a.code} className="flex justify-between"><span className="text-slate-600">{a.code} - {a.name}</span><span className="text-slate-900">{formatIDR(a.balance)}</span></div>
                            ))}
                            <div className="flex justify-between border-t border-slate-200 pt-2 font-medium"><span>Total Liabilitas</span><span>{formatIDR(bs.totalLiabilities)}</span></div>
                          </div>
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900 mb-3">Ekuitas</h3>
                          <div className="space-y-2 text-sm">
                            {bs.equityBase.map(a => (
                              <div key={a.code} className="flex justify-between"><span className="text-slate-600">{a.code} - {a.name}</span><span className="text-slate-900">{formatIDR(a.balance)}</span></div>
                            ))}
                            <div className="flex justify-between"><span className="text-slate-600">Laba Bersih Periode Berjalan</span><span className="text-slate-900">{formatIDR(bs.netIncome)}</span></div>
                            {bs.prive > 0 && <div className="flex justify-between"><span className="text-slate-600">Prive</span><span className="text-rose-700">({formatIDR(bs.prive)})</span></div>}
                            <div className="flex justify-between border-t border-slate-200 pt-2 font-medium"><span>Total Ekuitas</span><span>{formatIDR(bs.totalEquity)}</span></div>
                          </div>
                        </div>
                        <div className="flex justify-between border-t border-slate-300 pt-3 font-semibold text-sm">
                          <span>Total Liabilitas + Ekuitas</span><span>{formatIDR(bs.totalLiabilities + bs.totalEquity)}</span>
                        </div>
                      </div>
                    </div>
                    <div className={`px-6 py-3 text-sm ${Math.abs(bs.totalAssets - (bs.totalLiabilities + bs.totalEquity)) < 2 ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                      {Math.abs(bs.totalAssets - (bs.totalLiabilities + bs.totalEquity)) < 2 ? 'Neraca seimbang (Aset = Liabilitas + Ekuitas).' : 'Neraca tidak seimbang â€” periksa transaksi.'}
                    </div>
                  </div>
                )}

                {reportTab === 'modal' && (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-5 border-b border-slate-100">
                      <h2 className="text-lg font-semibold text-slate-900">Laporan Perubahan Modal</h2>
                      <p className="text-sm text-slate-500">Periode: {periodLabelText}</p>
                    </div>
                    <div className="p-6 max-w-2xl space-y-3 text-sm">
                      <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-700">Modal Awal</span><span className="font-medium">{formatIDR(eq.modalAwal)}</span></div>
                      <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-700">Setoran Modal Tambahan</span><span className="font-medium">{formatIDR(eq.additional)}</span></div>
                      <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-700">Laba Bersih Periode Berjalan</span><span className={`font-medium ${eq.netIncome >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{formatIDR(eq.netIncome)}</span></div>
                      <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-700">Prive</span><span className="font-medium text-rose-700">({formatIDR(eq.prive)})</span></div>
                      <div className="flex justify-between py-3 border-t border-slate-300 font-semibold"><span className="text-slate-900">Modal Akhir</span><span className="text-teal-700">{formatIDR(eq.ending)}</span></div>
                    </div>
                  </div>
                )}

                {reportTab === 'arus' && (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-5 border-b border-slate-100">
                      <h2 className="text-lg font-semibold text-slate-900">Laporan Arus Kas</h2>
                      <p className="text-sm text-slate-500">Periode: {periodLabelText} (metode langsung - ringkas)</p>
                    </div>
                    <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 text-sm">
                      <div className="space-y-2">
                        <h3 className="font-semibold text-slate-900">Aktivitas Operasi</h3>
                        {cf.operatingItems.length === 0 && <p className="text-slate-400 text-xs">Tidak ada arus kas operasi.</p>}
                        {cf.operatingItems.map((it, i) => (
                          <div key={i} className="flex justify-between gap-2"><span className="text-slate-600 truncate">{it.desc}</span><span className={it.amount >= 0 ? 'text-emerald-700' : 'text-rose-700'}>{formatIDR(it.amount)}</span></div>
                        ))}
                        <div className="flex justify-between border-t pt-2 font-medium"><span>Net Operasi</span><span className={cf.operating >= 0 ? 'text-emerald-700' : 'text-rose-700'}>{formatIDR(cf.operating)}</span></div>
                      </div>
                      <div className="space-y-2">
                        <h3 className="font-semibold text-slate-900">Aktivitas Investasi</h3>
                        {cf.investingItems.length === 0 && <p className="text-slate-400 text-xs">Tidak ada arus kas investasi.</p>}
                        {cf.investingItems.map((it, i) => (
                          <div key={i} className="flex justify-between gap-2"><span className="text-slate-600 truncate">{it.desc}</span><span className={it.amount >= 0 ? 'text-emerald-700' : 'text-rose-700'}>{formatIDR(it.amount)}</span></div>
                        ))}
                        <div className="flex justify-between border-t pt-2 font-medium"><span>Net Investasi</span><span className={cf.investing >= 0 ? 'text-emerald-700' : 'text-rose-700'}>{formatIDR(cf.investing)}</span></div>
                      </div>
                      <div className="space-y-2">
                        <h3 className="font-semibold text-slate-900">Aktivitas Pendanaan</h3>
                        {cf.financingItems.length === 0 && <p className="text-slate-400 text-xs">Tidak ada arus kas pendanaan.</p>}
                        {cf.financingItems.map((it, i) => (
                          <div key={i} className="flex justify-between gap-2"><span className="text-slate-600 truncate">{it.desc}</span><span className={it.amount >= 0 ? 'text-emerald-700' : 'text-rose-700'}>{formatIDR(it.amount)}</span></div>
                        ))}
                        <div className="flex justify-between border-t pt-2 font-medium"><span>Net Pendanaan</span><span className={cf.financing >= 0 ? 'text-emerald-700' : 'text-rose-700'}>{formatIDR(cf.financing)}</span></div>
                      </div>
                    </div>
                    <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 space-y-2 text-sm">
                      <div className="flex justify-between font-semibold"><span className="text-slate-900">Kenaikan/(Penurunan) Kas Bersih</span><span className={cf.net >= 0 ? 'text-teal-700' : 'text-rose-700'}>{formatIDR(cf.net)}</span></div>
                      <div className="flex justify-between text-slate-600"><span>Saldo Kas & Bank Akhir (buku besar)</span><span className="font-medium text-slate-900">{formatIDR(accountBalance('111', allForReports) + accountBalance('112', allForReports))}</span></div>
                    </div>
                  </div>
                )}

                {reportTab === 'saldo' && (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-5 border-b border-slate-100">
                      <h2 className="text-lg font-semibold text-slate-900">Neraca Saldo</h2>
                      <p className="text-sm text-slate-500">Periode: {periodLabelText}</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="text-left px-6 py-3 font-medium">Kode</th>
                            <th className="text-left px-6 py-3 font-medium">Nama Akun</th>
                            <th className="text-right px-6 py-3 font-medium">Debit</th>
                            <th className="text-right px-6 py-3 font-medium">Kredit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {tb.rows.map(r => (
                            <tr key={r.code}>
                              <td className="px-6 py-3 text-slate-600">{r.code}</td>
                              <td className="px-6 py-3 text-slate-900">{r.name}</td>
                              <td className="px-6 py-3 text-right text-slate-800">{r.debit ? formatIDR(r.debit) : '-'}</td>
                              <td className="px-6 py-3 text-right text-slate-800">{r.credit ? formatIDR(r.credit) : '-'}</td>
                            </tr>
                          ))}
                          {tb.rows.length === 0 && (
                            <tr><td colSpan={4} className="px-6 py-8 text-center text-slate-500">Tidak ada data.</td></tr>
                          )}
                        </tbody>
                        <tfoot className="bg-slate-50 font-semibold text-slate-900 border-t border-slate-200">
                          <tr>
                            <td className="px-6 py-3" colSpan={2}>Total</td>
                            <td className="px-6 py-3 text-right">{formatIDR(tb.totalDebit)}</td>
                            <td className="px-6 py-3 text-right">{formatIDR(tb.totalCredit)}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                    <div className={`px-6 py-3 text-sm ${tb.totalDebit === tb.totalCredit ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                      {tb.totalDebit === tb.totalCredit ? 'Neraca saldo seimbang (total debit = total kredit).' : 'Neraca saldo tidak seimbang.'}
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === 'kontak' && (
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-1">
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                      <div>
                        <h2 className="font-semibold text-slate-900">Daftar Kontak</h2>
                        <p className="text-sm text-slate-500">Customer & supplier.</p>
                      </div>
                      <button onClick={openAddContact} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 shrink-0">
                        <Plus className="h-4 w-4" /> Tambah
                      </button>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {contacts.map(c => (
                        <div key={c.id} className="px-5 py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">{c.name}</p>
                            <p className="text-xs text-slate-500 truncate">{(c as any).email || c.phone || '-'}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`text-xs px-2 py-1 rounded-full ${c.type === 'customer' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{c.type}</span>
                            <button onClick={()=>startEditContact(c)} className="p-1.5 rounded hover:bg-slate-100 text-slate-500"><Pencil className="h-4 w-4" /></button>
                            <button onClick={()=>deleteContact(c.id)} className="p-1.5 rounded hover:bg-rose-50 text-rose-600"><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </div>
                      ))}
                      {contacts.length===0 && <div className="px-5 py-8 text-center text-sm text-slate-500">Belum ada kontak.</div>}
                    </div>
                  </div>
                </div>
                <div className="xl:col-span-2 space-y-6">
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                      <div>
                        <h2 className="font-semibold text-slate-900">Piutang Usaha (Aging Ringkas)</h2>
                        <p className="text-sm text-slate-500">Saldo piutang per kontak berdasarkan jurnal.</p>
                      </div>
                      <div className="text-right"><p className="text-xs text-slate-500">Total</p><p className="font-semibold text-teal-700">{formatIDR(ar.total)}</p></div>
                    </div>
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-slate-600"><tr><th className="text-left px-5 py-3 font-medium">Kontak</th><th className="text-right px-5 py-3 font-medium">Saldo Piutang</th></tr></thead>
                      <tbody className="divide-y divide-slate-100">
                        {ar.rows.length === 0 && <tr><td colSpan={2} className="px-5 py-8 text-center text-slate-500">Tidak ada piutang outstanding.</td></tr>}
                        {ar.rows.map(r => <tr key={r.name}><td className="px-5 py-3 text-slate-800">{r.name}</td><td className="px-5 py-3 text-right font-medium">{formatIDR(r.balance)}</td></tr>)}
                      </tbody>
                    </table>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                      <div>
                        <h2 className="font-semibold text-slate-900">Utang Usaha</h2>
                        <p className="text-sm text-slate-500">Saldo utang per kontak berdasarkan jurnal.</p>
                      </div>
                      <div className="text-right"><p className="text-xs text-slate-500">Total</p><p className="font-semibold text-rose-700">{formatIDR(ap.total)}</p></div>
                    </div>
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-slate-600"><tr><th className="text-left px-5 py-3 font-medium">Kontak</th><th className="text-right px-5 py-3 font-medium">Saldo Utang</th></tr></thead>
                      <tbody className="divide-y divide-slate-100">
                        {ap.rows.length === 0 && <tr><td colSpan={2} className="px-5 py-8 text-center text-slate-500">Tidak ada utang outstanding.</td></tr>}
                        {ap.rows.map(r => <tr key={r.name}><td className="px-5 py-3 text-slate-800">{r.name}</td><td className="px-5 py-3 text-right font-medium">{formatIDR(r.balance)}</td></tr>)}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {tab === 'akun' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
                    <div>
                      <h2 className="font-semibold text-slate-900">Daftar Akun (Chart of Accounts)</h2>
                      <p className="text-sm text-slate-500">Kelola akun. Saldo dihitung dari jurnal.</p>
                    </div>
                    <button onClick={openAddAccount} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800">
                      <Plus className="h-4 w-4" /> Tambah Akun
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="text-left px-5 py-3 font-medium">Kode</th>
                          <th className="text-left px-5 py-3 font-medium">Nama Akun</th>
                          <th className="text-left px-5 py-3 font-medium">Tipe</th>
                          <th className="text-left px-5 py-3 font-medium">Subgrup</th>
                          <th className="text-left px-5 py-3 font-medium">Normal</th>
                          <th className="text-right px-5 py-3 font-medium">Saldo</th>
                          <th className="text-right px-5 py-3 font-medium">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {ACCOUNTS_LIST.map(a => {
                          const bal = accountBalance(a.code, allForReports, ACCOUNTS_LIST);
                          return (
                            <tr key={a.code} className="hover:bg-slate-50/50">
                              <td className="px-5 py-3 text-slate-600 font-mono">{a.code}</td>
                              <td className="px-5 py-3 text-slate-900">{a.name}</td>
                              <td className="px-5 py-3 text-slate-600 capitalize">{a.type}</td>
                              <td className="px-5 py-3 text-slate-600">{a.subgroup}</td>
                              <td className="px-5 py-3 text-slate-600 capitalize">{a.normal}</td>
                              <td className={`px-5 py-3 text-right font-medium ${bal !== 0 ? 'text-slate-900' : 'text-slate-400'}`}>{bal !== 0 ? formatIDR(bal) : '-'}</td>
                              <td className="px-5 py-3 text-right">
                                <button onClick={()=>startEditAccount(a)} className="p-1.5 rounded hover:bg-slate-100 text-slate-500 mr-1" title="Edit"><Pencil className="h-4 w-4 inline" /></button>
                                <button onClick={()=>deleteAccount(a.code)} className="p-1.5 rounded hover:bg-rose-50 text-rose-600" title="Hapus"><Trash2 className="h-4 w-4 inline" /></button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {tab === 'company' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100">
                    <h2 className="font-semibold text-slate-900">Bisnis / Toko</h2>
                    <p className="text-sm text-slate-500">Satu akun bisa punya banyak bisnis, toko, atau outlet. Pilih bisnis aktif untuk memisahkan data.</p>
                  </div>
                  <div className="px-5 py-4 border-b border-slate-100">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input value={newBizName} onChange={(e)=>setNewBizName(e.target.value)} placeholder="Nama bisnis / toko baru" className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                      <button onClick={onCreateBusiness} disabled={bizBusy || !newBizName.trim()} className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-60 shrink-0"><Plus className="h-4 w-4" /> Tambah</button>
                    </div>
                    {bizErr && <p className="mt-2 text-sm text-rose-600">{bizErr}</p>}
                  </div>
                  <div className="divide-y divide-slate-100">
                    {businesses.map((b) => (
                      <div key={b.id} className="px-5 py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-slate-900 truncate">{b.name}</p>
                            {b.id === activeBusinessId && <span className="text-[11px] px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 font-medium">Aktif</span>}
                          </div>
                          <p className="text-xs text-slate-500">{b.type || 'business'}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {b.id !== activeBusinessId && <button onClick={()=>onSwitchBusiness(b.id)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">Gunakan</button>}
                          <button onClick={()=>openEditBusiness(b)} className="p-2 rounded hover:bg-slate-100 text-slate-500" title="Edit nama"><Pencil className="h-4 w-4" /></button>
                          {businesses.length > 1 && <button onClick={()=>void onDeleteBusiness(b)} className="p-2 rounded hover:bg-rose-50 text-rose-600" title="Hapus"><Trash2 className="h-4 w-4" /></button>}
                        </div>
                      </div>
                    ))}
                    {businesses.length === 0 && <div className="px-5 py-8 text-center text-sm text-slate-500">Belum ada bisnis.</div>}
                  </div>
                </div>
              </div>
            )}

          </main>

                              {cModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={cancelEditContact}>
              <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg" onClick={e=>e.stopPropagation()}>
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900">{cEditing ? 'Edit Kontak' : 'Tambah Kontak'}</h3>
                    <p className="text-sm text-slate-500">Data kontak customer/supplier.</p>
                  </div>
                  <button onClick={cancelEditContact} className="p-2 rounded hover:bg-slate-100 text-slate-500"><X className="h-4 w-4" /></button>
                </div>
                <div className="p-5 space-y-3">
                  <div><label className="block text-sm font-medium text-slate-700 mb-1">Nama *</label><input value={cForm.name} onChange={e=>setCForm({...cForm,name:e.target.value})} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="block text-sm font-medium text-slate-700 mb-1">Tipe</label><select value={cForm.type} onChange={e=>setCForm({...cForm,type:e.target.value as any})} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"><option value="customer">Customer</option><option value="supplier">Supplier</option></select></div>
                    <div><label className="block text-sm font-medium text-slate-700 mb-1">Telepon</label><input value={(cForm as any).phone||''} onChange={e=>setCForm({...cForm,phone:e.target.value} as any)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="block text-sm font-medium text-slate-700 mb-1">Email</label><input value={(cForm as any).email||''} onChange={e=>setCForm({...cForm,email:e.target.value} as any)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" /></div>
                    <div><label className="block text-sm font-medium text-slate-700 mb-1">Perusahaan</label><input value={(cForm as any).company||''} onChange={e=>setCForm({...cForm,company:e.target.value} as any)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" /></div>
                  </div>
                  {cErr && <p className="text-sm text-rose-600">{cErr}</p>}
                  <div className="flex justify-end gap-2 pt-2">
                    <button onClick={cancelEditContact} className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">Batal</button>
                    <button onClick={saveContact} disabled={cBusy} className="px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-60">{cBusy?'Menyimpan...':'Simpan'}</button>
                  </div>
                </div>
              </div>
            </div>
          )}


          {bizEdit && (
            <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={() => setBizEdit(null)}>
              <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md" onClick={e=>e.stopPropagation()}>
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900">Edit Bisnis / Toko</h3>
                    <p className="text-sm text-slate-500">Ubah nama bisnis yang tampil di navigasi.</p>
                  </div>
                  <button onClick={()=>setBizEdit(null)} className="p-2 rounded hover:bg-slate-100 text-slate-500"><X className="h-4 w-4" /></button>
                </div>
                <div className="p-5 space-y-3">
                  <div><label className="block text-sm font-medium text-slate-700 mb-1">Nama bisnis *</label><input value={bizEdit.name} onChange={e=>setBizEdit({...bizEdit,name:e.target.value})} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" /></div>
                  {bizErr && <p className="text-sm text-rose-600">{bizErr}</p>}
                  <div className="flex justify-end gap-2 pt-2">
                    <button onClick={()=>setBizEdit(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">Batal</button>
                    <button onClick={()=>void saveBusiness()} disabled={bizBusy} className="px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-60">{bizBusy?'Menyimpan...':'Simpan'}</button>
                  </div>
                </div>
              </div>
            </div>
          )}
{aModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={cancelEditAccount}>
              <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg" onClick={e=>e.stopPropagation()}>
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900">{aEditing ? 'Edit Akun' : 'Tambah Akun'}</h3>
                    <p className="text-sm text-slate-500">Isi detail akun COA.</p>
                  </div>
                  <button onClick={cancelEditAccount} className="p-2 rounded hover:bg-slate-100 text-slate-500"><X className="h-4 w-4" /></button>
                </div>
                <div className="p-5 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="block text-sm font-medium text-slate-700 mb-1">Kode *</label><input value={aForm.code} onChange={e=>setAForm({...aForm,code:e.target.value})} disabled={!!aEditing} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" /></div>
                    <div><label className="block text-sm font-medium text-slate-700 mb-1">Tipe</label><select value={aForm.type} onChange={e=>setAForm({...aForm,type:e.target.value as any})} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"><option value="asset">Aset</option><option value="liability">Liabilitas</option><option value="equity">Ekuitas</option><option value="revenue">Pendapatan</option><option value="expense">Beban</option></select></div>
                  </div>
                  <div><label className="block text-sm font-medium text-slate-700 mb-1">Nama Akun *</label><input value={aForm.name} onChange={e=>setAForm({...aForm,name:e.target.value})} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="block text-sm font-medium text-slate-700 mb-1">Saldo Normal</label><select value={aForm.normal} onChange={e=>setAForm({...aForm,normal:e.target.value as any})} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"><option value="debit">Debit</option><option value="credit">Kredit</option></select></div>
                    <div><label className="block text-sm font-medium text-slate-700 mb-1">Subgrup</label><input value={aForm.subgroup||''} onChange={e=>setAForm({...aForm,subgroup:e.target.value})} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" /></div>
                  </div>
                  {aErr && <p className="text-sm text-rose-600">{aErr}</p>}
                  <div className="flex justify-end gap-2 pt-2">
                    <button onClick={cancelEditAccount} className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">Batal</button>
                    <button onClick={saveAccount} disabled={aBusy} className="px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-60">{aBusy?'Menyimpan...':'Simpan'}</button>
                  </div>
                </div>
              </div>
            </div>
          )}


{editTx && (
            <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={() => setEditTx(null)}>
              <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] overflow-auto" onClick={e=>e.stopPropagation()}>
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900">Edit Jurnal</h3>
                    <p className="text-sm text-slate-500">{editTx.ref || editTx.id}</p>
                  </div>
                  <button onClick={()=>setEditTx(null)} className="p-2 rounded hover:bg-slate-100 text-slate-500"><X className="h-4 w-4" /></button>
                </div>
                <div className="p-5">
                  <JournalQuickForm
                    value={{
                      date: editTx.date,
                      description: editTx.description,
                      contact: editTx.contact || '',
                      contactId: (editTx as any).contactId || '',
                      debit: editTx.lines[0]?.accountCode || '111',
                      credit: editTx.lines[1]?.accountCode || '411',
                      amount: String(editTx.lines[0]?.debit || editTx.lines[1]?.credit || ''),
                    }}
                    onChange={(v) => {
                      const amount = Number(String(v.amount).replace(/[^0-9.-]/g,'') || 0);
                      const da = ACCOUNTS_LIST.find(x=>x.code===v.debit);
                      const ca = ACCOUNTS_LIST.find(x=>x.code===v.credit);
                      setEditTx({
                        ...editTx,
                        date: v.date,
                        description: v.description,
                        contact: v.contact || undefined,
                        contactId: v.contactId || undefined,
                        category: da?.name || editTx.category || 'Umum',
                        lines: [
                          { accountCode: v.debit, accountName: da?.name || v.debit, debit: amount, credit: 0 },
                          { accountCode: v.credit, accountName: ca?.name || v.credit, debit: 0, credit: amount },
                        ],
                      });
                    }}
                    onSubmit={(e)=>{ e.preventDefault(); void saveEdit(); }}
                    submitLabel="Simpan Perubahan"
                    error={editErr}
                    accounts={ACCOUNTS_LIST}
                    contacts={contacts}
                    onAddContact={openAddContact}
                  />
                  <div className="mt-3 flex justify-end">
                    <button type="button" onClick={()=>setEditTx(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">Batal</button>
                  </div>
                </div>
              </div>
            </div>
          )}
          <footer className="px-6 py-4 border-t border-slate-200 text-xs text-slate-500 flex flex-wrap gap-2 justify-between">
            <span>Akuntansi AI &bull; Next.js + Tailwind &bull; NestJS API</span>
            <span>Fokus: input suara/AI â†’ jurnal â†’ buku besar â†’ laporan keuangan</span>
          </footer>
        </div>
      </div>
    </div>
  );
}



