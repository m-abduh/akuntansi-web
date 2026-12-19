export type AccountType = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';

export interface Account {
  code: string;
  name: string;
  type: AccountType;
  normal: 'debit' | 'credit';
  subgroup: string;
}

export interface JournalLine {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
}

export type TxSource = 'manual' | 'voice' | 'ai';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  ref?: string;
  description: string;
  category: string;
  contact?: string;
  contactId?: string;
  lines: JournalLine[];
  source: TxSource;
}

export interface Contact {
  id: string;
  name: string;
  type: 'customer' | 'supplier';
  phone?: string;
}

export const ACCOUNTS: Account[] = [
  // Aset Lancar
  { code: '111', name: 'Kas', type: 'asset', normal: 'debit', subgroup: 'Aset Lancar' },
  { code: '112', name: 'Bank BCA', type: 'asset', normal: 'debit', subgroup: 'Aset Lancar' },
  { code: '113', name: 'Piutang Usaha', type: 'asset', normal: 'debit', subgroup: 'Aset Lancar' },
  { code: '114', name: 'Persediaan Barang', type: 'asset', normal: 'debit', subgroup: 'Aset Lancar' },
  { code: '115', name: 'Sewa Dibayar Dimuka', type: 'asset', normal: 'debit', subgroup: 'Aset Lancar' },
  { code: '116', name: 'Perlengkapan', type: 'asset', normal: 'debit', subgroup: 'Aset Lancar' },
  // Aset Tetap
  { code: '121', name: 'Peralatan', type: 'asset', normal: 'debit', subgroup: 'Aset Tetap' },
  { code: '122', name: 'Kendaraan', type: 'asset', normal: 'debit', subgroup: 'Aset Tetap' },
  { code: '123', name: 'Akumulasi Penyusutan', type: 'asset', normal: 'credit', subgroup: 'Aset Tetap' },
  // Liabilitas
  { code: '211', name: 'Utang Usaha', type: 'liability', normal: 'credit', subgroup: 'Liabilitas Jangka Pendek' },
  { code: '212', name: 'Utang Gaji', type: 'liability', normal: 'credit', subgroup: 'Liabilitas Jangka Pendek' },
  { code: '213', name: 'PPN Keluaran', type: 'liability', normal: 'credit', subgroup: 'Liabilitas Jangka Pendek' },
  { code: '221', name: 'Utang Bank', type: 'liability', normal: 'credit', subgroup: 'Liabilitas Jangka Panjang' },
  // Ekuitas
  { code: '311', name: 'Modal Pemilik', type: 'equity', normal: 'credit', subgroup: 'Ekuitas' },
  { code: '312', name: 'Prive', type: 'equity', normal: 'debit', subgroup: 'Ekuitas' },
  { code: '313', name: 'Laba Ditahan', type: 'equity', normal: 'credit', subgroup: 'Ekuitas' },
  // Pendapatan
  { code: '411', name: 'Pendapatan Jasa', type: 'revenue', normal: 'credit', subgroup: 'Pendapatan' },
  { code: '412', name: 'Pendapatan Penjualan', type: 'revenue', normal: 'credit', subgroup: 'Pendapatan' },
  { code: '413', name: 'Pendapatan Lain-lain', type: 'revenue', normal: 'credit', subgroup: 'Pendapatan' },
  // Beban
  { code: '511', name: 'Beban Gaji', type: 'expense', normal: 'debit', subgroup: 'Beban Operasional' },
  { code: '512', name: 'Beban Sewa', type: 'expense', normal: 'debit', subgroup: 'Beban Operasional' },
  { code: '513', name: 'Beban Listrik & Air', type: 'expense', normal: 'debit', subgroup: 'Beban Operasional' },
  { code: '514', name: 'Beban Perlengkapan', type: 'expense', normal: 'debit', subgroup: 'Beban Operasional' },
  { code: '515', name: 'Beban Internet & Telepon', type: 'expense', normal: 'debit', subgroup: 'Beban Operasional' },
  { code: '516', name: 'Beban Transportasi', type: 'expense', normal: 'debit', subgroup: 'Beban Operasional' },
  { code: '517', name: 'Beban Penyusutan', type: 'expense', normal: 'debit', subgroup: 'Beban Operasional' },
  { code: '518', name: 'Beban Pemasaran', type: 'expense', normal: 'debit', subgroup: 'Beban Operasional' },
  { code: '519', name: 'Beban Lain-lain', type: 'expense', normal: 'debit', subgroup: 'Beban Operasional' },
  { code: '521', name: 'Harga Pokok Penjualan', type: 'expense', normal: 'debit', subgroup: 'Harga Pokok' },
];

export const ACCOUNT_MAP = Object.fromEntries(ACCOUNTS.map(a => [a.code, a])) as Record<string, Account>;

export const seedContacts: Contact[] = [
  { id: 'c1', name: 'PT Maju Jaya', type: 'customer', phone: '0812-1111-2222' },
  { id: 'c2', name: 'CV Sinar Abadi', type: 'customer', phone: '0813-3333-4444' },
  { id: 'c3', name: 'Toko Sumber Rejeki', type: 'supplier', phone: '0812-5555-6666' },
  { id: 'c4', name: 'PT Elektronik Nusantara', type: 'supplier', phone: '021-777-8888' },
];
