import { Transaction, JournalLine } from './types';
import { todayISO } from './accounting';

function parseAmount(text: string): number {
  const t = text.toLowerCase().replace(/\s+/g, ' ').trim();
  let m = t.match(/rp\s*([\d.,]+)\s*(juta|jt|miliar|milyar|m|ribu|rb|k)?/i) || t.match(/([\d.,]+)\s*(juta|jt|miliar|milyar|ribu|rb|k)\b/i);
  if (m) {
    let num = m[1].replace(/\./g, '').replace(',', '.');
    if (/^\d{1,3}(\.\d{3})+$/.test(m[1])) num = m[1].replace(/\./g, '');
    let val = parseFloat(num);
    const unit = (m[2] || '').toLowerCase();
    if (unit === 'juta' || unit === 'jt') val *= 1_000_000;
    else if (unit === 'miliar' || unit === 'milyar' || unit === 'm') val *= 1_000_000_000;
    else if (unit === 'ribu' || unit === 'rb' || unit === 'k') val *= 1_000;
    return Math.round(val);
  }
  const plain = t.match(/(\d[\d.]*)(?!\s*(juta|jt|ribu|rb))/);
  if (plain) {
    const raw = plain[1];
    if (/^\d{1,3}(\.\d{3})+$/.test(raw)) return parseInt(raw.replace(/\./g, ''), 10);
    return parseInt(raw.replace(/[.,]/g, ''), 10);
  }
  return 0;
}

function detectMethod(text: string): { cashCode: string; cashName: string } {
  const t = text.toLowerCase();
  if (t.includes('bank') || t.includes('transfer') || t.includes('bca') || t.includes('rek') || t.includes('rekening')) {
    return { cashCode: '112', cashName: 'Bank BCA' };
  }
  return { cashCode: '111', cashName: 'Kas' };
}

function detectContact(text: string): string | undefined {
  const m = text.match(/(?:dari|ke|kepada|dengan|klien|customer|supplier)\s+([A-Za-z][A-Za-z0-9 .,&-]{2,40})/i);
  if (m) return m[1].trim().replace(/[.]+$/, '');
  return undefined;
}

type Rule = {
  keywords: string[];
  build: (amount: number, text: string, method: { cashCode: string; cashName: string }) => { description: string; category: string; lines: JournalLine[] } | null;
};

const RULES: Rule[] = [
  { keywords: ['gaji', 'upah'], build: (amount, _t, method) => ({ description: 'Pembayaran gaji karyawan', category: 'Beban', lines: [
    { accountCode: '511', accountName: 'Beban Gaji', debit: amount, credit: 0 },
    { accountCode: method.cashCode, accountName: method.cashName, debit: 0, credit: amount },
  ]})},
  { keywords: ['sewa'], build: (amount, _t, method) => ({ description: 'Pembayaran beban sewa', category: 'Beban', lines: [
    { accountCode: '512', accountName: 'Beban Sewa', debit: amount, credit: 0 },
    { accountCode: method.cashCode, accountName: method.cashName, debit: 0, credit: amount },
  ]})},
  { keywords: ['listrik', 'air', 'pln', 'pdam', 'token listrik'], build: (amount, _t, method) => ({ description: 'Pembayaran listrik & air', category: 'Beban', lines: [
    { accountCode: '513', accountName: 'Beban Listrik & Air', debit: amount, credit: 0 },
    { accountCode: method.cashCode, accountName: method.cashName, debit: 0, credit: amount },
  ]})},
  { keywords: ['internet', 'telepon', 'pulsa', 'wifi'], build: (amount, _t, method) => ({ description: 'Pembayaran internet & telepon', category: 'Beban', lines: [
    { accountCode: '515', accountName: 'Beban Internet & Telepon', debit: amount, credit: 0 },
    { accountCode: method.cashCode, accountName: method.cashName, debit: 0, credit: amount },
  ]})},
  { keywords: ['transport', 'ongkir', 'bensin', 'gojek', 'grab', 'parkir'], build: (amount, _t, method) => ({ description: 'Pembayaran beban transportasi', category: 'Beban', lines: [
    { accountCode: '516', accountName: 'Beban Transportasi', debit: amount, credit: 0 },
    { accountCode: method.cashCode, accountName: method.cashName, debit: 0, credit: amount },
  ]})},
  { keywords: ['iklan', 'pemasaran', 'marketing', 'ads'], build: (amount, _t, method) => ({ description: 'Pembayaran beban pemasaran', category: 'Beban', lines: [
    { accountCode: '518', accountName: 'Beban Pemasaran', debit: amount, credit: 0 },
    { accountCode: method.cashCode, accountName: method.cashName, debit: 0, credit: amount },
  ]})},
  { keywords: ['perlengkapan', 'atk', 'alat tulis', 'supplies', 'kertas', 'tinta'], build: (amount, _t, method) => ({ description: 'Pembelian perlengkapan', category: 'Perlengkapan', lines: [
    { accountCode: '116', accountName: 'Perlengkapan', debit: amount, credit: 0 },
    { accountCode: method.cashCode, accountName: method.cashName, debit: 0, credit: amount },
  ]})},
  { keywords: ['persediaan', 'stok barang', 'barang dagang'], build: (amount, _t, method) => ({ description: 'Pembelian persediaan barang', category: 'Persediaan', lines: [
    { accountCode: '114', accountName: 'Persediaan Barang', debit: amount, credit: 0 },
    { accountCode: method.cashCode, accountName: method.cashName, debit: 0, credit: amount },
  ]})},
  { keywords: ['peralatan', 'komputer', 'laptop', 'printer', 'mesin'], build: (amount, text, method) => {
    const kredit = text.toLowerCase().includes('kredit') || text.toLowerCase().includes('utang');
    return { description: 'Pembelian peralatan', category: 'Peralatan', lines: [
      { accountCode: '121', accountName: 'Peralatan', debit: amount, credit: 0 },
      kredit ? { accountCode: '211', accountName: 'Utang Usaha', debit: 0, credit: amount } : { accountCode: method.cashCode, accountName: method.cashName, debit: 0, credit: amount },
    ]};
  }},
  { keywords: ['kendaraan', 'motor', 'mobil'], build: (amount, text, method) => {
    const kredit = text.toLowerCase().includes('kredit') || text.toLowerCase().includes('utang');
    return { description: 'Pembelian kendaraan', category: 'Peralatan', lines: [
      { accountCode: '122', accountName: 'Kendaraan', debit: amount, credit: 0 },
      kredit ? { accountCode: '211', accountName: 'Utang Usaha', debit: 0, credit: amount } : { accountCode: method.cashCode, accountName: method.cashName, debit: 0, credit: amount },
    ]};
  }},
  { keywords: ['pendapatan jasa', 'terima jasa', 'jual jasa', 'jasa konsultasi', 'invoice jasa', 'fee'], build: (amount, _t, method) => ({ description: 'Penerimaan pendapatan jasa', category: 'Pendapatan', lines: [
    { accountCode: method.cashCode, accountName: method.cashName, debit: amount, credit: 0 },
    { accountCode: '411', accountName: 'Pendapatan Jasa', debit: 0, credit: amount },
  ]})},
  { keywords: ['penjualan', 'jual barang', 'omzet', 'pendapatan penjualan'], build: (amount, _t, method) => ({ description: 'Penerimaan penjualan barang', category: 'Penjualan', lines: [
    { accountCode: method.cashCode, accountName: method.cashName, debit: amount, credit: 0 },
    { accountCode: '412', accountName: 'Pendapatan Penjualan', debit: 0, credit: amount },
  ]})},
  { keywords: ['pendapatan lain', 'bunga', 'komisi'], build: (amount, _t, method) => ({ description: 'Penerimaan pendapatan lain-lain', category: 'Pendapatan', lines: [
    { accountCode: method.cashCode, accountName: method.cashName, debit: amount, credit: 0 },
    { accountCode: '413', accountName: 'Pendapatan Lain-lain', debit: 0, credit: amount },
  ]})},
  { keywords: ['modal', 'setor modal', 'setoran modal', 'tambah modal'], build: (amount, _t, method) => ({ description: 'Setoran modal pemilik', category: 'Modal', lines: [
    { accountCode: method.cashCode, accountName: method.cashName, debit: amount, credit: 0 },
    { accountCode: '311', accountName: 'Modal Pemilik', debit: 0, credit: amount },
  ]})},
  { keywords: ['prive', 'ambil uang', 'ambil kas', 'penarikan'], build: (amount, _t, method) => ({ description: 'Prive (penarikan pemilik)', category: 'Modal', lines: [
    { accountCode: '312', accountName: 'Prive', debit: amount, credit: 0 },
    { accountCode: method.cashCode, accountName: method.cashName, debit: 0, credit: amount },
  ]})},
  { keywords: ['bayar utang', 'pelunasan utang', 'lunasi utang', 'cicil utang'], build: (amount, _t, method) => ({ description: 'Pembayaran utang usaha', category: 'Utang', lines: [
    { accountCode: '211', accountName: 'Utang Usaha', debit: amount, credit: 0 },
    { accountCode: method.cashCode, accountName: method.cashName, debit: 0, credit: amount },
  ]})},
  { keywords: ['terima piutang', 'pelunasan piutang', 'piutang dibayar', 'tagih piutang'], build: (amount, _t, method) => ({ description: 'Penerimaan pelunasan piutang', category: 'Piutang', lines: [
    { accountCode: method.cashCode, accountName: method.cashName, debit: amount, credit: 0 },
    { accountCode: '113', accountName: 'Piutang Usaha', debit: 0, credit: amount },
  ]})},
];

export type ParseResult = {
  ok: boolean;
  transaction?: Omit<Transaction, 'id'>;
  explanation: string;
  confidence: number;
  detected: { amount: number; method: string; kind: string; contact?: string };
};

export function parseVoiceCommand(text: string): ParseResult {
  const t = text.toLowerCase();
  const amount = parseAmount(t);
  const method = detectMethod(t);
  const contact = detectContact(text);
  if (!amount || amount <= 0) {
    return { ok: false, explanation: 'Nominal tidak terdeteksi. Sebutkan jumlah, contoh: "bayar gaji 5 juta".', confidence: 0, detected: { amount: 0, method: method.cashName, kind: '-', contact } };
  }

  let matched: Rule | null = null;
  let bestScore = 0;
  for (const rule of RULES) {
    for (const kw of rule.keywords) {
      if (t.includes(kw) && kw.length > bestScore) { matched = rule; bestScore = kw.length; }
    }
  }

  if (!matched) {
    if (t.includes('terima') || t.includes('dapat') || t.includes('masuk') || t.includes('diterima')) {
      matched = RULES.find(r => r.keywords.includes('pendapatan jasa'))!;
    } else if (t.includes('bayar') || t.includes('beli') || t.includes('keluar') || t.includes('biaya')) {
      const built = { description: 'Pembayaran beban lain-lain', category: 'Beban', lines: [
        { accountCode: '519', accountName: 'Beban Lain-lain', debit: amount, credit: 0 },
        { accountCode: method.cashCode, accountName: method.cashName, debit: 0, credit: amount },
      ] as JournalLine[] };
      return { ok: true, confidence: 0.62, explanation: `Terdeteksi pengeluaran umum sebesar Rp${amount.toLocaleString('id-ID')} dari ${method.cashName}. Kategori diarahkan ke Beban Lain-lain (bisa diubah manual).`, detected: { amount, method: method.cashName, kind: 'Beban Lain-lain', contact }, transaction: { date: todayISO(), description: built.description, category: built.category, contact, lines: built.lines, source: 'ai' } };
    }
  }

  if (!matched) {
    return { ok: false, confidence: 0.2, explanation: `Nominal Rp${amount.toLocaleString('id-ID')} terdeteksi, tapi jenis transaksi belum dikenali. Coba: "bayar gaji 5 juta", "terima pendapatan jasa 2 juta", "beli perlengkapan 500 ribu".`, detected: { amount, method: method.cashName, kind: 'tidak dikenal', contact } };
  }

  const built = matched.build(amount, t, method)!;
  let desc = built.description;
  if (t.includes('bank') || t.includes('transfer') || t.includes('bca')) desc += ' (via Bank)';
  if (contact) desc += ` - ${contact}`;
  return {
    ok: true,
    confidence: 0.93,
    explanation: `AI mengenali: ${desc} sebesar Rp${amount.toLocaleString('id-ID')}. Jurnal debit/kredit seimbang dibuat otomatis.`,
    detected: { amount, method: method.cashName, kind: built.category, contact },
    transaction: { date: todayISO(), description: desc, category: built.category, contact, lines: built.lines, source: 'ai' },
  };
}
