import {
  BackupPayload,
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  ExpenseDraft,
  ExpenseFilterState,
  MonthlyBudget,
} from '../types/expense';

export const BACKUP_SCHEMA_VERSION = 1;

/**
 * Computes exact line total using integer paisa arithmetic to eliminate
 * IEEE-754 floating-point precision drift (e.g. 0.1 * 3 = 0.30000000000000004).
 */
export function calculateLineTotal(quantity: number, unitPrice: number): number {
  if (!Number.isFinite(quantity) || !Number.isFinite(unitPrice)) {
    return 0;
  }
  if (quantity < 0 || unitPrice < 0) {
    return 0;
  }
  // Support fractional quantities like 1.5 kg and fractional unit prices in paisa
  const qtyMilli = Math.round(quantity * 1000);
  const pricePaisa = Math.round(unitPrice * 100);
  const totalPaisa = Math.round((qtyMilli * pricePaisa) / 1000);
  return totalPaisa / 100;
}

/**
 * Formats an amount in Bangladeshi Taka (BDT) using en-BD grouping (Lakhs/Crores)
 * with explicit ৳ currency symbol.
 */
export function formatBDT(
  amount: number,
  options: { showDecimals?: boolean; includeSign?: boolean } = {}
): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const { showDecimals = false, includeSign = false } = options;
  const hasFractional = Math.abs(safe % 1) > 0.001;
  const fractionDigits = showDecimals || hasFractional ? 2 : 0;
  const absFormatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(Math.abs(safe));

  if (safe < 0) {
    return `-৳${absFormatted}`;
  }
  if (includeSign && safe > 0) {
    return `+৳${absFormatted}`;
  }
  return `৳${absFormatted}`;
}

/**
 * Compact BDT format for chart axes and tight calendar cells (e.g. ৳450, ৳12.5k, ৳1.4L).
 */
export function formatCompactBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.abs(amount) : 0;
  const sign = amount < 0 ? '-' : '';
  if (safe >= 100000) {
    const val = (safe / 100000).toFixed(safe >= 1000000 ? 0 : 1).replace(/\.0$/, '');
    return `${sign}৳${val}L`;
  }
  if (safe >= 1000) {
    const val = (safe / 1000).toFixed(safe >= 10000 ? 0 : 1).replace(/\.0$/, '');
    return `${sign}৳${val}k`;
  }
  return `${sign}৳${Math.round(safe)}`;
}

export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMonthKey(dateStr: string): string {
  if (!dateStr || dateStr.length < 7) {
    return toLocalDateKey().slice(0, 7);
  }
  return dateStr.slice(0, 7);
}

export function parseMonthKey(monthKey: string): { year: number; monthIndex: number } {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const monthIndex = Math.min(11, Math.max(0, (Number(mStr) || 1) - 1));
  return { year, monthIndex };
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const shifted = new Date(year, monthIndex + deltaMonths, 1);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const date = new Date(year, monthIndex, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function formatShortMonthLabel(monthKey: string): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const date = new Date(year, monthIndex, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function formatReadableDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  totalSpent: number;
  expenseCount: number;
}

/**
 * Generates a Sunday-through-Saturday calendar matrix for a given monthKey,
 * hydrated with daily expense totals and transaction counts.
 */
export function buildCalendarMatrix(
  monthKey: string,
  expenses: Expense[],
  todayKey: string = toLocalDateKey()
): CalendarCell[] {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startDayOfWeek = firstOfMonth.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const totalsByDate = new Map<string, { total: number; count: number }>();
  for (const exp of expenses) {
    if (exp.deletedAt) continue;
    const prev = totalsByDate.get(exp.date) ?? { total: 0, count: 0 };
    totalsByDate.set(exp.date, {
      total: Math.round((prev.total + exp.totalAmount) * 100) / 100,
      count: prev.count + 1,
    });
  }

  const totalCells = Math.ceil((startDayOfWeek + daysInMonth) / 7) * 7;
  const cells: CalendarCell[] = [];

  for (let i = 0; i < totalCells; i++) {
    const cellDate = new Date(year, monthIndex, 1 - startDayOfWeek + i);
    const dateKey = toLocalDateKey(cellDate);
    const stats = totalsByDate.get(dateKey);
    cells.push({
      dateKey,
      dayNumber: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === monthIndex && cellDate.getFullYear() === year,
      isToday: dateKey === todayKey,
      totalSpent: stats?.total ?? 0,
      expenseCount: stats?.count ?? 0,
    });
  }

  return cells;
}

export interface MonthlyOverviewStats {
  monthKey: string;
  totalSpent: number;
  budgetLimit: number;
  remainingBudget: number;
  budgetUtilizationPct: number;
  isOverBudget: boolean;
  transactionCount: number;
  activeDaysCount: number;
  averageDailySpend: number;
  highestDayDate: string | null;
  highestDayTotal: number;
  topCategory: { category: ExpenseCategory; total: number; percentage: number } | null;
}

export function computeMonthlyStats(
  expenses: Expense[],
  monthKey: string,
  budgetLimit: number
): MonthlyOverviewStats {
  const activeMonthExpenses = expenses.filter(
    (e) => !e.deletedAt && getMonthKey(e.date) === monthKey
  );

  let totalPaisa = 0;
  const byDay = new Map<string, number>();
  const byCat = new Map<ExpenseCategory, number>();

  for (const exp of activeMonthExpenses) {
    const paisa = Math.round(exp.totalAmount * 100);
    totalPaisa += paisa;
    byDay.set(exp.date, (byDay.get(exp.date) ?? 0) + paisa);
    byCat.set(exp.category, (byCat.get(exp.category) ?? 0) + paisa);
  }

  const totalSpent = totalPaisa / 100;
  const safeBudget = Math.max(0, budgetLimit);
  const remainingBudget = Math.round((safeBudget - totalSpent) * 100) / 100;
  const budgetUtilizationPct =
    safeBudget > 0 ? Math.round((totalSpent / safeBudget) * 1000) / 10 : 0;

  let highestDayDate: string | null = null;
  let highestDayPaisa = 0;
  for (const [d, p] of byDay.entries()) {
    if (p > highestDayPaisa) {
      highestDayPaisa = p;
      highestDayDate = d;
    }
  }

  let topCategory: MonthlyOverviewStats['topCategory'] = null;
  let topCatPaisa = 0;
  for (const [cat, p] of byCat.entries()) {
    if (p > topCatPaisa) {
      topCatPaisa = p;
      topCategory = {
        category: cat,
        total: p / 100,
        percentage: totalPaisa > 0 ? Math.round((p / totalPaisa) * 1000) / 10 : 0,
      };
    }
  }

  const activeDaysCount = byDay.size;
  const averageDailySpend =
    activeDaysCount > 0 ? Math.round((totalPaisa / activeDaysCount)) / 100 : 0;

  return {
    monthKey,
    totalSpent,
    budgetLimit: safeBudget,
    remainingBudget,
    budgetUtilizationPct,
    isOverBudget: safeBudget > 0 && totalSpent > safeBudget,
    transactionCount: activeMonthExpenses.length,
    activeDaysCount,
    averageDailySpend,
    highestDayDate,
    highestDayTotal: highestDayPaisa / 100,
    topCategory,
  };
}

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  total: number;
  count: number;
  percentage: number;
}

export function computeCategoryBreakdown(
  expenses: Expense[],
  monthKey?: string
): CategoryBreakdownItem[] {
  const filtered = expenses.filter(
    (e) => !e.deletedAt && (!monthKey || getMonthKey(e.date) === monthKey)
  );
  const map = new Map<ExpenseCategory, { paisa: number; count: number }>();
  let totalPaisa = 0;

  for (const exp of filtered) {
    const p = Math.round(exp.totalAmount * 100);
    totalPaisa += p;
    const prev = map.get(exp.category) ?? { paisa: 0, count: 0 };
    map.set(exp.category, { paisa: prev.paisa + p, count: prev.count + 1 });
  }

  return Array.from(map.entries())
    .map(([category, info]) => ({
      category,
      total: info.paisa / 100,
      count: info.count,
      percentage: totalPaisa > 0 ? Math.round((info.paisa / totalPaisa) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export interface DailySeriesPoint {
  day: number;
  dateKey: string;
  label: string;
  total: number;
  cumulative: number;
  count: number;
}

export function computeDailySeries(expenses: Expense[], monthKey: string): DailySeriesPoint[] {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const byDay = new Map<number, { paisa: number; count: number }>();

  for (const exp of expenses) {
    if (exp.deletedAt || getMonthKey(exp.date) !== monthKey) continue;
    const dayNum = Number(exp.date.slice(8, 10));
    if (!dayNum) continue;
    const prev = byDay.get(dayNum) ?? { paisa: 0, count: 0 };
    byDay.set(dayNum, {
      paisa: prev.paisa + Math.round(exp.totalAmount * 100),
      count: prev.count + 1,
    });
  }

  const points: DailySeriesPoint[] = [];
  let runningPaisa = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const info = byDay.get(day) ?? { paisa: 0, count: 0 };
    runningPaisa += info.paisa;
    const dateKey = `${monthKey}-${String(day).padStart(2, '0')}`;
    points.push({
      day,
      dateKey,
      label: String(day),
      total: info.paisa / 100,
      cumulative: runningPaisa / 100,
      count: info.count,
    });
  }

  return points;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  label: string;
  total: number;
  count: number;
}

export function computeSixMonthTrend(
  expenses: Expense[],
  anchorMonthKey: string
): MonthlyTrendPoint[] {
  const points: MonthlyTrendPoint[] = [];
  for (let offset = -5; offset <= 0; offset++) {
    const mk = shiftMonthKey(anchorMonthKey, offset);
    const { year, monthIndex } = parseMonthKey(mk);
    const label = new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
      month: 'short',
    });
    let paisa = 0;
    let count = 0;
    for (const exp of expenses) {
      if (!exp.deletedAt && getMonthKey(exp.date) === mk) {
        paisa += Math.round(exp.totalAmount * 100);
        count += 1;
      }
    }
    points.push({ monthKey: mk, label, total: paisa / 100, count });
  }
  return points;
}

export function filterAndSortExpenses(
  expenses: Expense[],
  filters: ExpenseFilterState
): Expense[] {
  const needle = filters.search.trim().toLowerCase();

  const filtered = expenses.filter((exp) => {
    if (exp.deletedAt) return false;
    if (filters.monthKey !== 'All' && getMonthKey(exp.date) !== filters.monthKey) {
      return false;
    }
    if (filters.category !== 'All' && exp.category !== filters.category) {
      return false;
    }
    if (needle) {
      const hay = `${exp.productName} ${exp.category} ${exp.note ?? ''} ${exp.date}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (filters.sortBy) {
      case 'date-asc':
        return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
      case 'amount-desc':
        return b.totalAmount - a.totalAmount || b.date.localeCompare(a.date);
      case 'amount-asc':
        return a.totalAmount - b.totalAmount || b.date.localeCompare(a.date);
      case 'name-asc':
        return a.productName.localeCompare(b.productName);
      case 'date-desc':
      default:
        return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
    }
  });

  return sorted;
}

export interface ExpenseValidationResult {
  valid: boolean;
  errors: Partial<Record<'productName' | 'quantity' | 'unitPrice' | 'date' | 'category', string>>;
}

export function validateExpenseDraft(draft: ExpenseDraft): ExpenseValidationResult {
  const errors: ExpenseValidationResult['errors'] = {};

  if (!draft.productName || draft.productName.trim().length === 0) {
    errors.productName = 'Enter a product or item name.';
  } else if (draft.productName.trim().length > 120) {
    errors.productName = 'Item name must be 120 characters or fewer.';
  }

  if (!EXPENSE_CATEGORIES.includes(draft.category)) {
    errors.category = 'Choose a valid expense category.';
  }

  if (!Number.isFinite(draft.quantity) || draft.quantity <= 0) {
    errors.quantity = 'Quantity must be greater than 0.';
  } else if (draft.quantity > 100000) {
    errors.quantity = 'Quantity is unexpectedly large.';
  }

  if (!Number.isFinite(draft.unitPrice) || draft.unitPrice <= 0) {
    errors.unitPrice = 'Unit price must be greater than ৳0.';
  } else if (draft.unitPrice > 100000000) {
    errors.unitPrice = 'Unit price exceeds maximum allowed value.';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) {
    errors.date = 'Select a valid date (YYYY-MM-DD).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

function escapeCSVCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates an RFC-4180 compliant CSV string with UTF-8 BOM for reliable
 * Bangladeshi Taka / Unicode display in Excel on Windows.
 */
export function serializeExpensesToCSV(expenses: Expense[]): string {
  const header = [
    'Date',
    'Product Name',
    'Category',
    'Quantity',
    'Unit Price (BDT)',
    'Total Amount (BDT)',
    'Notes',
  ];
  const rows = expenses
    .filter((e) => !e.deletedAt)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((e) =>
      [
        e.date,
        e.productName,
        e.category,
        e.quantity,
        e.unitPrice.toFixed(2),
        e.totalAmount.toFixed(2),
        e.note ?? '',
      ]
        .map(escapeCSVCell)
        .join(',')
    );

  return `\uFEFF${[header.join(','), ...rows].join('\r\n')}`;
}

export function isValidCategory(value: unknown): value is ExpenseCategory {
  return typeof value === 'string' && EXPENSE_CATEGORIES.includes(value as ExpenseCategory);
}

/**
 * Validates and normalizes an uploaded Doinondin Khoroch JSON backup string.
 * Rejects malformed files without corrupting local storage.
 */
export function parseAndValidateBackup(rawJson: string): {
  ok: true;
  payload: BackupPayload;
} | {
  ok: false;
  error: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      error: 'Invalid JSON file. Please select a valid Doinondin Khoroch backup.',
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup file format is unrecognized.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.expenses)) {
    return { ok: false, error: 'Backup file is missing the expenses list.' };
  }

  const nowIso = new Date().toISOString();
  const normalizedExpenses: Expense[] = [];

  for (let i = 0; i < obj.expenses.length; i++) {
    const item = obj.expenses[i] as Record<string, unknown>;
    if (!item || typeof item !== 'object') {
      return { ok: false, error: `Invalid expense entry at position ${i + 1}.` };
    }
    const productName = typeof item.productName === 'string' ? item.productName.trim() : '';
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);
    const date = typeof item.date === 'string' ? item.date : '';

    if (
      !productName ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !Number.isFinite(unitPrice) ||
      unitPrice <= 0 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      return {
        ok: false,
        error: `Expense #${i + 1} ("${productName || 'unnamed'}") contains invalid values.`,
      };
    }

    const category: ExpenseCategory = isValidCategory(item.category) ? item.category : 'Other';
    const totalAmount = calculateLineTotal(quantity, unitPrice);
    normalizedExpenses.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id : `restored_${i}_${Date.now()}`,
      productName,
      category,
      quantity,
      unitPrice,
      totalAmount,
      date,
      note: typeof item.note === 'string' ? item.note : '',
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : nowIso,
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : nowIso,
      syncStatus: 'pending',
      deletedAt: null,
    });
  }

  const normalizedBudgets: MonthlyBudget[] = [];
  if (Array.isArray(obj.budgets)) {
    for (const b of obj.budgets) {
      const rec = b as Record<string, unknown>;
      if (
        rec &&
        typeof rec.monthKey === 'string' &&
        /^\d{4}-\d{2}$/.test(rec.monthKey) &&
        Number.isFinite(Number(rec.limitAmount)) &&
        Number(rec.limitAmount) >= 0
      ) {
        normalizedBudgets.push({
          monthKey: rec.monthKey,
          limitAmount: Number(rec.limitAmount),
          updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : nowIso,
          syncStatus: 'pending',
        });
      }
    }
  }

  const rawSettings = (obj.settings && typeof obj.settings === 'object'
    ? obj.settings
    : {}) as Record<string, unknown>;

  return {
    ok: true,
    payload: {
      schemaVersion: Number(obj.schemaVersion) || BACKUP_SCHEMA_VERSION,
      app: 'Doinondin Khoroch',
      currency: 'BDT',
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : nowIso,
      expenses: normalizedExpenses,
      budgets: normalizedBudgets,
      settings: {
        theme: rawSettings.theme === 'light' ? 'light' : 'dark',
        defaultMonthlyBudget:
          Number.isFinite(Number(rawSettings.defaultMonthlyBudget)) &&
          Number(rawSettings.defaultMonthlyBudget) > 0
            ? Number(rawSettings.defaultMonthlyBudget)
            : 35000,
      },
    },
  };
}
