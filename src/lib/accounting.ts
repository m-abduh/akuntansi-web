import { Transaction, ACCOUNTS, ACCOUNT_MAP, AccountType, Contact, Account } from './types';

export function formatIDR(n: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);
}

export function formatIDRShort(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return sign + 'Rp ' + (abs / 1_000_000_000).toFixed(1) + 'M';
  if (abs >= 1_000_000) return sign + 'Rp ' + (abs / 1_000_000).toFixed(1) + 'jt';
  if (abs >= 1_000) return sign + 'Rp ' + (abs / 1_000).toFixed(0) + 'rb';
  return formatIDR(n);
}

export function todayISO(): string {
  const d = new Date();
  const pad = (x: number) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function monthLabel(iso: string): string {
  const [y, m] = iso.split('-');
  const names = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  return `${names[parseInt(m,10)-1]} ${y}`;
}

export function inPeriod(date: string, period: string): boolean {
  if (period === 'all') return true;
  return date.startsWith(period); // YYYY-MM
}

export function accountBalance(code: string, txs: Transaction[], accounts: Account[] = ACCOUNTS): number {
  const acc = accounts.find(a => a.code === code) || ACCOUNT_MAP[code];
  if (!acc) return 0;
  let debit = 0, credit = 0;
  for (const t of txs) {
    for (const l of t.lines) {
      if (l.accountCode === code) { debit += l.debit; credit += l.credit; }
    }
  }
  return acc.normal === 'debit' ? debit - credit : credit - debit;
}

export function sumByType(type: AccountType, txs: Transaction[], accounts: Account[] = ACCOUNTS): number {
  return accounts.filter(a => a.type === type).reduce((s, a) => s + accountBalance(a.code, txs, accounts), 0);
}

export function incomeStatement(txs: Transaction[], accounts: Account[] = ACCOUNTS) {
  const revenue = accounts.filter(a => a.type === 'revenue').map(a => ({ ...a, balance: accountBalance(a.code, txs, accounts) })).filter(a => a.balance !== 0);
  const expense = accounts.filter(a => a.type === 'expense').map(a => ({ ...a, balance: accountBalance(a.code, txs, accounts) })).filter(a => a.balance !== 0);
  const totalRevenue = revenue.reduce((s, a) => s + a.balance, 0);
  const totalExpense = expense.reduce((s, a) => s + a.balance, 0);
  return { revenue, expense, totalRevenue, totalExpense, netIncome: totalRevenue - totalExpense };
}

export function balanceSheet(txs: Transaction[], accounts: Account[] = ACCOUNTS) {
  const assets = accounts.filter(a => a.type === 'asset').map(a => ({ ...a, balance: accountBalance(a.code, txs, accounts) })).filter(a => a.balance !== 0);
  const liabilities = accounts.filter(a => a.type === 'liability').map(a => ({ ...a, balance: accountBalance(a.code, txs, accounts) })).filter(a => a.balance !== 0);
  const equityBase = accounts.filter(a => a.type === 'equity' && a.code !== '312').map(a => ({ ...a, balance: accountBalance(a.code, txs, accounts) }));
  const prive = accountBalance('312', txs, accounts);
  const netIncome = incomeStatement(txs, accounts).netIncome;
  const totalAssets = assets.reduce((s, a) => s + a.balance, 0);
  const totalLiabilities = liabilities.reduce((s, a) => s + a.balance, 0);
  const totalEquity = equityBase.reduce((s, a) => s + a.balance, 0) + netIncome - prive;
  return { assets, liabilities, equityBase, prive, netIncome, totalAssets, totalLiabilities, totalEquity };
}

export function cashFlow(txs: Transaction[]) {
  const cashCodes = ['111', '112'];
  let operating = 0, investing = 0, financing = 0;
  const operatingItems: { date: string; desc: string; amount: number }[] = [];
  const investingItems: { date: string; desc: string; amount: number }[] = [];
  const financingItems: { date: string; desc: string; amount: number }[] = [];
  for (const t of txs) {
    let cashDelta = 0;
    for (const l of t.lines) {
      if (cashCodes.includes(l.accountCode)) cashDelta += l.debit - l.credit;
    }
    if (cashDelta === 0) continue;
    const codes = t.lines.map(l => l.accountCode);
    const has = (set: string[]) => codes.some(c => set.includes(c));
    const item = { date: t.date, desc: t.description, amount: cashDelta };
    if (has(['311','312','221'])) { financing += cashDelta; financingItems.push(item); }
    else if (has(['121','122','123'])) { investing += cashDelta; investingItems.push(item); }
    else { operating += cashDelta; operatingItems.push(item); }
  }
  const net = operating + investing + financing;
  const beginCash = 0;
  return { operating, investing, financing, net, operatingItems, investingItems, financingItems, beginCash, endCash: beginCash + net };
}

export function trialBalance(txs: Transaction[], accounts: Account[] = ACCOUNTS) {
  const rows = accounts.map(a => {
    let debit = 0, credit = 0;
    for (const t of txs) for (const l of t.lines) if (l.accountCode === a.code) { debit += l.debit; credit += l.credit; }
    const bal = a.normal === 'debit' ? debit - credit : credit - debit;
    const d = a.normal === 'debit' ? Math.max(bal, 0) : (bal < 0 ? -bal : 0);
    const c = a.normal === 'credit' ? Math.max(bal, 0) : (bal < 0 ? 0 : (a.normal === 'debit' && bal < 0 ? -bal : 0));
    // simpler: show ending balance on normal side
    const debitBal = a.normal === 'debit' ? Math.max(bal, 0) : (bal < 0 ? Math.abs(bal) : 0);
    const creditBal = a.normal === 'credit' ? Math.max(bal, 0) : (bal < 0 ? Math.abs(bal) : 0);
    return { ...a, movementDebit: debit, movementCredit: credit, debit: debitBal, credit: creditBal, balance: bal };
  }).filter(r => r.movementDebit !== 0 || r.movementCredit !== 0 || r.balance !== 0);
  const totalDebit = rows.reduce((s, r) => s + r.debit, 0);
  const totalCredit = rows.reduce((s, r) => s + r.credit, 0);
  return { rows, totalDebit, totalCredit };
}

export function ledgerForAccount(code: string, txs: Transaction[], accounts: Account[] = ACCOUNTS) {
  const acc = accounts.find(a => a.code === code) || ACCOUNT_MAP[code];
  const entries: { date: string; ref?: string; description: string; debit: number; credit: number; balance: number }[] = [];
  let balance = 0;
  const sorted = [...txs].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  for (const t of sorted) {
    for (const l of t.lines) {
      if (l.accountCode !== code) continue;
      const delta = acc?.normal === 'debit' ? (l.debit - l.credit) : (l.credit - l.debit);
      balance += delta;
      entries.push({ date: t.date, ref: t.ref, description: t.description, debit: l.debit, credit: l.credit, balance });
    }
  }
  return { account: acc, entries, endingBalance: balance };
}

export function equityChanges(txs: Transaction[], periodLabel: string, accounts: Account[] = ACCOUNTS) {
  const modalAwal = accountBalance('311', txs.filter(t => t.category.toLowerCase().includes('modal') && t.description.toLowerCase().includes('awal')), accounts);
  const modalAll = accountBalance('311', txs, accounts);
  const additional = modalAll - modalAwal;
  const netIncome = incomeStatement(txs, accounts).netIncome;
  const prive = accountBalance('312', txs, accounts);
  const ending = modalAll + netIncome - prive;
  return { periodLabel, modalAwal: modalAll - additional, additional, netIncome, prive, ending, modalAll };
}

export function receivables(txs: Transaction[], contacts: Contact[]) {
  // Simplified: sum piutang movement per contact name found in tx.contact
  const map = new Map<string, number>();
  for (const t of txs) {
    for (const l of t.lines) {
      if (l.accountCode === '113') {
        const name = t.contact || 'Umum';
        map.set(name, (map.get(name) || 0) + (l.debit - l.credit));
      }
    }
  }
  const rows = Array.from(map.entries()).map(([name, balance]) => ({ name, balance })).filter(r => r.balance > 0);
  const total = rows.reduce((s, r) => s + r.balance, 0);
  return { rows, total };
}

export function payables(txs: Transaction[]) {
  const map = new Map<string, number>();
  for (const t of txs) {
    for (const l of t.lines) {
      if (l.accountCode === '211') {
        const name = t.contact || 'Umum';
        map.set(name, (map.get(name) || 0) + (l.credit - l.debit));
      }
    }
  }
  const rows = Array.from(map.entries()).map(([name, balance]) => ({ name, balance })).filter(r => r.balance > 0);
  const total = rows.reduce((s, r) => s + r.balance, 0);
  return { rows, total };
}

export function nextRef(txs: Transaction[]): string {
  const nums = txs.map(t => {
    const m = (t.ref || '').match(/(\d+)/);
    return m ? parseInt(m[1], 10) : 0;
  });
  const n = Math.max(0, ...nums) + 1;
  return `JU-${String(n).padStart(3, '0')}`;
}
