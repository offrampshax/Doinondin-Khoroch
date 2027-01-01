import { AlertCircle, ArrowRight, CheckCircle2, Plus } from 'lucide-react';
import {
  CATEGORY_COLORS,
  CATEGORY_COLORS_LIGHT,
  Expense,
  NavigationTab,
  ThemeMode,
} from '../types/expense';
import {
  computeCategoryBreakdown,
  computeMonthlyStats,
  formatBDT,
  formatMonthLabel,
  formatReadableDate,
  getMonthKey,
} from '../utils/finance';
import { ExpenseRow } from './ExpenseRow';

interface OverviewViewProps {
  expenses: Expense[];
  selectedMonthKey: string;
  monthlyBudget: number;
  theme: ThemeMode;
  onAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
  onNavigate: (tab: NavigationTab) => void;
}

export function OverviewView({
  expenses,
  selectedMonthKey,
  monthlyBudget,
  theme,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
  onNavigate,
}: OverviewViewProps) {
  const stats = computeMonthlyStats(expenses, selectedMonthKey, monthlyBudget);
  const categoryBreakdown = computeCategoryBreakdown(expenses, selectedMonthKey);
  const monthExpenses = expenses
    .filter((e) => !e.deletedAt && getMonthKey(e.date) === selectedMonthKey)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

  const recentExpenses = monthExpenses.slice(0, 6);
  const progressClamped = Math.min(100, Math.max(0, stats.budgetUtilizationPct));
  const colorsMap = theme === 'dark' ? CATEGORY_COLORS : CATEGORY_COLORS_LIGHT;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#56635C] dark:text-[#89938D] truncate">
            {formatMonthLabel(selectedMonthKey)} · Bangladeshi Taka (BDT)
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111614] dark:text-[#F5F7F4] mt-1">
            Monthly Overview
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D7E0DA] dark:border-[#303A34] text-xs font-semibold text-[#111614] dark:text-[#F5F7F4] hover:bg-white dark:hover:bg-[#1B211F] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Adjust Budget
        </button>
      </div>

      {/* Dominant Focal Anchor: Monthly Spend + Budget Progress */}
      <section
        aria-label="Monthly spending summary"
        className="rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
          <div className="md:col-span-7">
            <p className="text-xs font-medium text-[#56635C] dark:text-[#89938D]">
              Total Spent in {formatMonthLabel(selectedMonthKey)}
            </p>
            <p
              data-testid="monthly-total-spent"
              className="text-4xl sm:text-5xl font-bold tracking-tight text-[#111614] dark:text-[#F5F7F4] tabular-nums mt-2"
            >
              {formatBDT(stats.totalSpent)}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              {stats.budgetLimit > 0 ? (
                stats.isOverBudget ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#D93838] dark:text-[#FF6B6B]">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    Over budget by {formatBDT(Math.abs(stats.remainingBudget))}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E6B40] dark:text-[#B8F28B]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {formatBDT(stats.remainingBudget)} remaining
                  </span>
                )
              ) : (
                <span className="text-[#56635C] dark:text-[#89938D]">
                  No monthly budget set
                </span>
              )}
              <span aria-hidden="true" className="text-[#56635C] dark:text-[#89938D]">
                ·
              </span>
              <span className="text-[#56635C] dark:text-[#89938D] tabular-nums">
                Budget {formatBDT(stats.budgetLimit)}
              </span>
            </div>
          </div>

          <div className="md:col-span-5 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-[#56635C] dark:text-[#89938D]">Budget Utilization</span>
              <span
                className={`tabular-nums font-semibold ${
                  stats.isOverBudget
                    ? 'text-[#D93838] dark:text-[#FF6B6B]'
                    : 'text-[#111614] dark:text-[#F5F7F4]'
                }`}
              >
                {stats.budgetUtilizationPct.toFixed(1)}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={Math.round(stats.budgetUtilizationPct)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Monthly budget usage"
              className="w-full h-3 rounded-full bg-[#EBF1ED] dark:bg-[#101312] overflow-hidden border border-[#D7E0DA] dark:border-[#303A34]"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  stats.isOverBudget
                    ? 'bg-[#D93838] dark:bg-[#FF6B6B]'
                    : stats.budgetUtilizationPct >= 85
                    ? 'bg-amber-500'
                    : 'bg-[#1E6B40] dark:bg-[#B8F28B]'
                }`}
                style={{ width: `${progressClamped}%` }}
              />
            </div>
            <p className="text-xs text-[#56635C] dark:text-[#89938D] tabular-nums">
              {stats.transactionCount} {stats.transactionCount === 1 ? 'record' : 'records'} across{' '}
              {stats.activeDaysCount} active {stats.activeDaysCount === 1 ? 'day' : 'days'}
            </p>
          </div>
        </div>

        {/* 4-column KPI Strip separated by hairline */}
        <div className="mt-6 pt-5 border-t border-[#D7E0DA] dark:border-[#303A34] grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-[#56635C] dark:text-[#89938D]">Avg. Active Day</p>
            <p className="text-lg font-bold text-[#111614] dark:text-[#F5F7F4] tabular-nums mt-1">
              {formatBDT(stats.averageDailySpend)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#56635C] dark:text-[#89938D]">Highest Spend Day</p>
            <p className="text-lg font-bold text-[#111614] dark:text-[#F5F7F4] tabular-nums mt-1">
              {stats.highestDayTotal > 0 ? formatBDT(stats.highestDayTotal) : '—'}
            </p>
            {stats.highestDayDate && (
              <p className="text-xs text-[#56635C] dark:text-[#89938D] mt-0.5 truncate">
                {formatReadableDate(stats.highestDayDate)}
              </p>
            )}
          </div>
          <div>
            <p className="text-xs text-[#56635C] dark:text-[#89938D]">Top Category</p>
            <p className="text-lg font-bold text-[#111614] dark:text-[#F5F7F4] mt-1 truncate">
              {stats.topCategory ? stats.topCategory.category : '—'}
            </p>
            {stats.topCategory && (
              <p className="text-xs text-[#56635C] dark:text-[#89938D] tabular-nums mt-0.5">
                {formatBDT(stats.topCategory.total)} · {stats.topCategory.percentage}%
              </p>
            )}
          </div>
          <div>
            <p className="text-xs text-[#56635C] dark:text-[#89938D]">Recorded Items</p>
            <p className="text-lg font-bold text-[#111614] dark:text-[#F5F7F4] tabular-nums mt-1">
              {stats.transactionCount}
            </p>
            <p className="text-xs text-[#56635C] dark:text-[#89938D] mt-0.5">
              Offline ledger saved
            </p>
          </div>
        </div>
      </section>

      {/* Two-Column Adaptive Section: Recent Expenses + Category Share */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Expenses */}
        <section
          aria-label="Recent expenses"
          className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#D7E0DA] dark:border-[#303A34]">
            <div>
              <h2 className="text-base font-bold text-[#111614] dark:text-[#F5F7F4]">
                Recent Expenses
              </h2>
              <p className="text-xs text-[#56635C] dark:text-[#89938D] mt-0.5">
                Latest entries for {formatMonthLabel(selectedMonthKey)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="min-h-[40px] px-2.5 text-xs font-semibold text-[#1E6B40] dark:text-[#B8F28B] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentExpenses.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-[#111614] dark:text-[#F5F7F4]">
                No expenses logged for {formatMonthLabel(selectedMonthKey)}
              </p>
              <p className="text-xs text-[#56635C] dark:text-[#89938D] mt-1">
                Start recording daily items to track your BDT spending and monthly budget.
              </p>
              <button
                type="button"
                onClick={onAddExpense}
                className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-[#1E6B40] dark:bg-[#B8F28B] text-white dark:text-[#101312] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Log First Expense</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#D7E0DA] dark:divide-[#303A34]">
              {recentExpenses.map((expense) => (
                <ExpenseRow
                  key={expense.id}
                  expense={expense}
                  onEdit={onEditExpense}
                  onDelete={onDeleteExpense}
                />
              ))}
            </div>
          )}
        </section>

        {/* Category Snapshot */}
        <section
          aria-label="Category breakdown"
          className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#D7E0DA] dark:border-[#303A34]">
            <div>
              <h2 className="text-base font-bold text-[#111614] dark:text-[#F5F7F4]">
                Spending by Category
              </h2>
              <p className="text-xs text-[#56635C] dark:text-[#89938D] mt-0.5">
                Share of monthly total
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="min-h-[40px] px-2.5 text-xs font-semibold text-[#1E6B40] dark:text-[#B8F28B] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>Full Reports</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#56635C] dark:text-[#89938D]">
                Category shares will appear once you add expenses this month.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {categoryBreakdown.slice(0, 6).map((item) => (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium text-[#111614] dark:text-[#F5F7F4] truncate">
                      {item.category}
                    </span>
                    <span className="text-xs text-[#56635C] dark:text-[#89938D] tabular-nums shrink-0">
                      <strong className="font-semibold text-[#111614] dark:text-[#F5F7F4]">
                        {formatBDT(item.total)}
                      </strong>{' '}
                      · {item.percentage}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#EBF1ED] dark:bg-[#101312] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(4, item.percentage)}%`,
                        backgroundColor: colorsMap[item.category],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
