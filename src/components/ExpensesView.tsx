import { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  ExpenseSortOption,
} from '../types/expense';
import {
  filterAndSortExpenses,
  formatBDT,
  formatMonthLabel,
} from '../utils/finance';
import { ExpenseRow } from './ExpenseRow';

interface ExpensesViewProps {
  expenses: Expense[];
  selectedMonthKey: string;
  onAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
}

export function ExpensesView({
  expenses,
  selectedMonthKey,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
}: ExpensesViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ExpenseCategory | 'All'>('All');
  const [scope, setScope] = useState<'month' | 'all'>('month');
  const [sortBy, setSortBy] = useState<ExpenseSortOption>('date-desc');

  const filteredExpenses = useMemo(
    () =>
      filterAndSortExpenses(expenses, {
        search,
        category,
        monthKey: scope === 'month' ? selectedMonthKey : 'All',
        sortBy,
      }),
    [expenses, search, category, scope, selectedMonthKey, sortBy]
  );

  const filteredTotal = useMemo(
    () =>
      filteredExpenses.reduce(
        (sum, exp) => Math.round((sum + exp.totalAmount) * 100) / 100,
        0
      ),
    [filteredExpenses]
  );

  const hasActiveFilters = search.trim() !== '' || category !== 'All' || scope !== 'month';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#56635C] dark:text-[#89938D]">
            Search & Filter Records
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111614] dark:text-[#F5F7F4] mt-1">
            Expense Ledger
          </h1>
        </div>
        <div className="text-right">
          <p className="text-xs text-[#56635C] dark:text-[#89938D]">
            {filteredExpenses.length} matching {filteredExpenses.length === 1 ? 'record' : 'records'}
          </p>
          <p
            data-testid="filtered-total-amount"
            className="text-xl font-bold text-[#1E6B40] dark:text-[#B8F28B] tabular-nums"
          >
            {formatBDT(filteredTotal)}
          </p>
        </div>
      </div>

      {/* Filter Controls */}
      <section
        aria-label="Filter expenses"
        className="rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#56635C] dark:text-[#89938D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search expenses by item, category, or note"
              placeholder="Search items, shops, or notes..."
              className="w-full min-h-[44px] pl-10 pr-9 py-2 rounded-xl bg-[#F4F7F5] dark:bg-[#101312] border border-[#D7E0DA] dark:border-[#303A34] text-sm text-[#111614] dark:text-[#F5F7F4] placeholder:text-[#56635C]/70 dark:placeholder:text-[#89938D]/70 focus:outline-none focus:ring-2 focus:ring-[#1E6B40] dark:focus:ring-[#B8F28B]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search query"
                className="min-w-[36px] min-h-[36px] absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center text-[#56635C] dark:text-[#89938D] hover:text-[#111614] dark:hover:text-[#F5F7F4] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Scope Segmented Control */}
          <div className="md:col-span-3 flex items-center p-1 rounded-xl bg-[#F4F7F5] dark:bg-[#101312] border border-[#D7E0DA] dark:border-[#303A34]">
            <button
              type="button"
              onClick={() => setScope('month')}
              className={`flex-1 min-h-[36px] px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                scope === 'month'
                  ? 'bg-white dark:bg-[#1B211F] text-[#111614] dark:text-[#F5F7F4] shadow-xs'
                  : 'text-[#56635C] dark:text-[#89938D]'
              }`}
            >
              {formatMonthLabel(selectedMonthKey).split(' ')[0]}
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`flex-1 min-h-[36px] px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                scope === 'all'
                  ? 'bg-white dark:bg-[#1B211F] text-[#111614] dark:text-[#F5F7F4] shadow-xs'
                  : 'text-[#56635C] dark:text-[#89938D]'
              }`}
            >
              All Time
            </button>
          </div>

          {/* Category Dropdown */}
          <div className="md:col-span-2">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory | 'All')}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F4F7F5] dark:bg-[#101312] border border-[#D7E0DA] dark:border-[#303A34] text-sm text-[#111614] dark:text-[#F5F7F4] focus:outline-none focus:ring-2 focus:ring-[#1E6B40] dark:focus:ring-[#B8F28B]"
            >
              <option value="All">All Categories</option>
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Dropdown */}
          <div className="md:col-span-2">
            <select
              aria-label="Sort expenses"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ExpenseSortOption)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F4F7F5] dark:bg-[#101312] border border-[#D7E0DA] dark:border-[#303A34] text-sm text-[#111614] dark:text-[#F5F7F4] focus:outline-none focus:ring-2 focus:ring-[#1E6B40] dark:focus:ring-[#B8F28B]"
            >
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="amount-desc">Highest Amount</option>
              <option value="amount-asc">Lowest Amount</option>
              <option value="name-asc">Name (A–Z)</option>
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between pt-1 text-xs text-[#56635C] dark:text-[#89938D]">
            <span>
              Showing {scope === 'month' ? formatMonthLabel(selectedMonthKey) : 'all months'}
              {category !== 'All' ? ` · ${category}` : ''}
              {search.trim() ? ` · "${search.trim()}"` : ''}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setScope('month');
              }}
              className="font-semibold text-[#1E6B40] dark:text-[#B8F28B] hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </section>

      {/* Results List */}
      <section
        aria-label="Filtered expense records"
        className="rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] px-5 sm:px-6 py-2"
      >
        {filteredExpenses.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-base font-semibold text-[#111614] dark:text-[#F5F7F4]">
              No matching expenses found
            </p>
            <p className="text-sm text-[#56635C] dark:text-[#89938D] mt-1">
              Try adjusting your search or category filter, or log a new expense.
            </p>
            <button
              type="button"
              onClick={onAddExpense}
              className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-[#1E6B40] dark:bg-[#B8F28B] text-white dark:text-[#101312] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Expense</span>
            </button>
          </div>
        ) : (
          <div>
            {filteredExpenses.map((expense) => (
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
    </div>
  );
}
