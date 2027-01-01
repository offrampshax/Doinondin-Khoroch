export type ExpenseCategory =
  | 'Groceries'
  | 'Dining'
  | 'Transport'
  | 'Utilities'
  | 'Housing'
  | 'Healthcare'
  | 'Education'
  | 'Shopping'
  | 'Entertainment'
  | 'Other';

export const EXPENSE_CATEGORIES: readonly ExpenseCategory[] = [
  'Groceries',
  'Dining',
  'Transport',
  'Utilities',
  'Housing',
  'Healthcare',
  'Education',
  'Shopping',
  'Entertainment',
  'Other',
] as const;

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  Groceries: '#B8F28B',
  Dining: '#6EE7B7',
  Transport: '#60A5FA',
  Utilities: '#FBBF24',
  Housing: '#A78BFA',
  Healthcare: '#FB7185',
  Education: '#38BDF8',
  Shopping: '#F472B6',
  Entertainment: '#C084FC',
  Other: '#94A3B8',
};

export const CATEGORY_COLORS_LIGHT: Record<ExpenseCategory, string> = {
  Groceries: '#1E6B40',
  Dining: '#0D9488',
  Transport: '#2563EB',
  Utilities: '#D97706',
  Housing: '#7C3AED',
  Healthcare: '#E11D48',
  Education: '#0284C7',
  Shopping: '#DB2777',
  Entertainment: '#9333EA',
  Other: '#475569',
};

export type SyncStatus = 'local' | 'pending' | 'synced';

export interface Expense {
  id: string;
  productName: string;
  category: ExpenseCategory;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  date: string; // ISO YYYY-MM-DD (local date)
  note?: string;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
  // Cloud-sync ready fields for future multi-device sync
  syncStatus: SyncStatus;
  deletedAt?: string | null;
}

export interface ExpenseDraft {
  id?: string;
  productName: string;
  category: ExpenseCategory;
  quantity: number;
  unitPrice: number;
  date: string;
  note?: string;
}

export interface MonthlyBudget {
  monthKey: string; // YYYY-MM
  limitAmount: number;
  updatedAt: string;
  syncStatus: SyncStatus;
}

export type ThemeMode = 'dark' | 'light';

export interface AppSettings {
  key: 'app_settings';
  theme: ThemeMode;
  defaultMonthlyBudget: number;
  currency: 'BDT';
  deviceId: string;
  storageNoticeDismissed?: boolean;
  updatedAt: string;
}

export interface BackupPayload {
  schemaVersion: number;
  app: 'Doinondin Khoroch';
  currency: 'BDT';
  exportedAt: string;
  expenses: Expense[];
  budgets: MonthlyBudget[];
  settings: Partial<AppSettings>;
}

export type NavigationTab = 'overview' | 'calendar' | 'expenses' | 'reports' | 'settings';

export type ExpenseSortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc' | 'name-asc';

export interface ExpenseFilterState {
  search: string;
  category: ExpenseCategory | 'All';
  monthKey: string | 'All';
  sortBy: ExpenseSortOption;
}
