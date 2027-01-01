import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCalendarMatrix,
  calculateLineTotal,
  computeCategoryBreakdown,
  computeMonthlyStats,
  filterAndSortExpenses,
  formatBDT,
  formatCompactBDT,
  formatShortMonthLabel,
  parseAndValidateBackup,
  serializeExpensesToCSV,
  shiftMonthKey,
  validateExpenseDraft,
} from './finance';
import type { Expense } from '../types/expense';

const sampleExpenses: Expense[] = [
  {
    id: 'exp-1',
    productName: 'Miniket Rice 5kg',
    category: 'Groceries',
    quantity: 2,
    unitPrice: 410,
    totalAmount: 820,
    date: '2026-12-04',
    note: 'Shwapno Gulshan',
    createdAt: '2026-12-04T09:00:00.000Z',
    updatedAt: '2026-12-04T09:00:00.000Z',
    syncStatus: 'local',
  },
  {
    id: 'exp-2',
    productName: 'Metro Rail Pass Top-up',
    category: 'Transport',
    quantity: 1,
    unitPrice: 1000,
    totalAmount: 1000,
    date: '2026-12-04',
    note: 'MRT Rapid Pass',
    createdAt: '2026-12-04T11:30:00.000Z',
    updatedAt: '2026-12-04T11:30:00.000Z',
    syncStatus: 'local',
  },
  {
    id: 'exp-3',
    productName: 'DESCO Electricity Bill',
    category: 'Utilities',
    quantity: 1,
    unitPrice: 3450.5,
    totalAmount: 3450.5,
    date: '2026-12-12',
    note: 'Monthly prepaid meter',
    createdAt: '2026-12-12T15:00:00.000Z',
    updatedAt: '2026-12-12T15:00:00.000Z',
    syncStatus: 'local',
  },
  {
    id: 'exp-4',
    productName: 'Previous Month Internet',
    category: 'Utilities',
    quantity: 1,
    unitPrice: 1200,
    totalAmount: 1200,
    date: '2026-11-20',
    note: '',
    createdAt: '2026-11-20T10:00:00.000Z',
    updatedAt: '2026-11-20T10:00:00.000Z',
    syncStatus: 'local',
  },
];

test('calculateLineTotal avoids floating-point drift for fractional quantities and paisa', () => {
  assert.equal(calculateLineTotal(3, 0.1), 0.3);
  assert.equal(calculateLineTotal(2.5, 180.5), 451.25);
  assert.equal(calculateLineTotal(2, 410), 820);
  assert.equal(calculateLineTotal(-1, 500), 0);
});

test('formatBDT formats Bangladeshi Taka accurately with Lakh grouping', () => {
  assert.equal(formatBDT(820), '৳820');
  assert.equal(formatBDT(125000), '৳1,25,000');
  assert.equal(formatBDT(3450.5), '৳3,450.50');
  assert.equal(formatBDT(-500), '-৳500');
  assert.equal(formatCompactBDT(150000), '৳1.5L');
  assert.equal(formatCompactBDT(12400), '৳12k');
});

test('computeMonthlyStats calculates totals, remaining budget, and top category', () => {
  const stats = computeMonthlyStats(sampleExpenses, '2026-12', 5000);
  assert.equal(stats.totalSpent, 5270.5);
  assert.equal(stats.remainingBudget, -270.5);
  assert.equal(stats.isOverBudget, true);
  assert.equal(stats.transactionCount, 3);
  assert.equal(stats.activeDaysCount, 2);
  assert.equal(stats.highestDayDate, '2026-12-12');
  assert.equal(stats.highestDayTotal, 3450.5);
  assert.equal(stats.topCategory?.category, 'Utilities');
});

test('buildCalendarMatrix hydrates matching days and aligns weeks cleanly', () => {
  const cells = buildCalendarMatrix('2026-12', sampleExpenses, '2026-12-30');
  assert.equal(cells.length % 7, 0);
  const dec4 = cells.find((c) => c.dateKey === '2026-12-04');
  assert.ok(dec4);
  assert.equal(dec4.totalSpent, 1820);
  assert.equal(dec4.expenseCount, 2);
  const dec30 = cells.find((c) => c.dateKey === '2026-12-30');
  assert.ok(dec30?.isToday);
});

test('shiftMonthKey handles year rollovers in both directions', () => {
  assert.equal(shiftMonthKey('2026-12', 1), '2027-01');
  assert.equal(shiftMonthKey('2026-01', -1), '2025-12');
  assert.equal(formatShortMonthLabel('2026-12'), 'Dec 2026');
  assert.equal(formatShortMonthLabel('2027-01'), 'Jan 2027');
});

test('filterAndSortExpenses supports search, category, month, and amount sorting', () => {
  const filtered = filterAndSortExpenses(sampleExpenses, {
    search: 'rice',
    category: 'Groceries',
    monthKey: '2026-12',
    sortBy: 'amount-desc',
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'exp-1');

  const sortedByAmount = filterAndSortExpenses(sampleExpenses, {
    search: '',
    category: 'All',
    monthKey: '2026-12',
    sortBy: 'amount-desc',
  });
  assert.deepEqual(
    sortedByAmount.map((e) => e.id),
    ['exp-3', 'exp-2', 'exp-1']
  );
});

test('computeCategoryBreakdown sorts descending and sums percentages to ~100%', () => {
  const breakdown = computeCategoryBreakdown(sampleExpenses, '2026-12');
  assert.equal(breakdown[0].category, 'Utilities');
  const sumPct = breakdown.reduce((acc, item) => acc + item.percentage, 0);
  assert.ok(sumPct >= 99.8 && sumPct <= 100.2);
});

test('validateExpenseDraft rejects empty names and non-positive numbers', () => {
  const invalid = validateExpenseDraft({
    productName: '   ',
    category: 'Groceries',
    quantity: 0,
    unitPrice: -50,
    date: 'not-a-date',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.productName);
  assert.ok(invalid.errors.quantity);
  assert.ok(invalid.errors.unitPrice);
  assert.ok(invalid.errors.date);

  const valid = validateExpenseDraft({
    productName: 'Hilsa Fish',
    category: 'Groceries',
    quantity: 1.5,
    unitPrice: 1400,
    date: '2026-12-30',
  });
  assert.equal(valid.valid, true);
});

test('serializeExpensesToCSV escapes commas and quotes with UTF-8 BOM', () => {
  const csv = serializeExpensesToCSV([
    {
      ...sampleExpenses[0],
      productName: 'Rice, "Premium" 5kg',
    },
  ]);
  assert.ok(csv.startsWith('\uFEFFDate,Product Name'));
  assert.ok(csv.includes('"Rice, ""Premium"" 5kg"'));
});

test('parseAndValidateBackup validates structure and recalculates totals safely', () => {
  const raw = JSON.stringify({
    schemaVersion: 1,
    app: 'Doinondin Khoroch',
    currency: 'BDT',
    exportedAt: '2026-12-30T00:00:00.000Z',
    expenses: [
      {
        id: 'b1',
        productName: 'Kacchi Biryani',
        category: 'Dining',
        quantity: 2,
        unitPrice: 380,
        totalAmount: 9999, // intentionally tampered to verify recalculation
        date: '2026-12-15',
      },
    ],
    budgets: [{ monthKey: '2026-12', limitAmount: 40000 }],
    settings: { theme: 'light', defaultMonthlyBudget: 40000 },
  });

  const parsed = parseAndValidateBackup(raw);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.payload.app, 'Doinondin Khoroch');
    assert.equal(parsed.payload.expenses[0].totalAmount, 760);
    assert.equal(parsed.payload.budgets[0].limitAmount, 40000);
    assert.equal(parsed.payload.settings.theme, 'light');
  }

  const malformed = parseAndValidateBackup('{not json');
  assert.equal(malformed.ok, false);
});
