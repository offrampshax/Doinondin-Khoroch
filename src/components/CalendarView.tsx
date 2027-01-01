import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Expense } from '../types/expense';
import {
  buildCalendarMatrix,
  formatBDT,
  formatCompactBDT,
  formatMonthLabel,
  formatReadableDate,
  toLocalDateKey,
} from '../utils/finance';
import { ExpenseRow } from './ExpenseRow';

interface CalendarViewProps {
  expenses: Expense[];
  selectedMonthKey: string;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  onShiftMonth: (delta: number) => void;
  onJumpToday: () => void;
  onAddExpenseForDate: (dateKey: string) => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarView({
  expenses,
  selectedMonthKey,
  selectedDate,
  onSelectDate,
  onShiftMonth,
  onJumpToday,
  onAddExpenseForDate,
  onEditExpense,
  onDeleteExpense,
}: CalendarViewProps) {
  const todayKey = toLocalDateKey();
  const cells = buildCalendarMatrix(selectedMonthKey, expenses, todayKey);

  const selectedDayExpenses = expenses
    .filter((e) => !e.deletedAt && e.date === selectedDate)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const selectedDayTotal = selectedDayExpenses.reduce(
    (sum, item) => Math.round((sum + item.totalAmount) * 100) / 100,
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#56635C] dark:text-[#89938D]">
            Interactive Monthly Ledger
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111614] dark:text-[#F5F7F4] mt-1">
            Expense Calendar
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onJumpToday}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#D7E0DA] dark:border-[#303A34] bg-white dark:bg-[#1B211F] text-xs font-semibold text-[#111614] dark:text-[#F5F7F4] hover:border-[#1E6B40] dark:hover:border-[#B8F28B] transition-colors cursor-pointer"
          >
            Today
          </button>
          <div className="flex items-center bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] rounded-xl p-1">
            <button
              type="button"
              onClick={() => onShiftMonth(-1)}
              aria-label="Previous calendar month"
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#56635C] dark:text-[#89938D] hover:text-[#111614] dark:hover:text-[#F5F7F4] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 text-sm font-semibold text-[#111614] dark:text-[#F5F7F4] whitespace-nowrap">
              {formatMonthLabel(selectedMonthKey)}
            </span>
            <button
              type="button"
              onClick={() => onShiftMonth(1)}
              aria-label="Next calendar month"
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#56635C] dark:text-[#89938D] hover:text-[#111614] dark:hover:text-[#F5F7F4] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Tablet / Desktop 2-column split: Calendar left, Daily Details right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Calendar Grid */}
        <section
          aria-label={`Calendar for ${formatMonthLabel(selectedMonthKey)}`}
          className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] p-3 sm:p-5"
        >
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-center text-xs font-semibold text-[#56635C] dark:text-[#89938D] py-1"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Days Matrix */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {cells.map((cell) => {
              const isSelected = cell.dateKey === selectedDate;
              const hasSpend = cell.totalSpent > 0;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => onSelectDate(cell.dateKey)}
                  aria-label={`${formatReadableDate(cell.dateKey)}, ${
                    hasSpend ? `${formatBDT(cell.totalSpent)} spent` : 'no expenses'
                  }`}
                  aria-pressed={isSelected}
                  className={`min-h-[58px] sm:min-h-[76px] p-1.5 sm:p-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#1E6B40] dark:bg-[#B8F28B] text-white dark:text-[#101312] border-[#1E6B40] dark:border-[#B8F28B]'
                      : cell.inCurrentMonth
                      ? 'bg-[#F4F7F5] dark:bg-[#101312] border-[#D7E0DA] dark:border-[#303A34] text-[#111614] dark:text-[#F5F7F4] hover:border-[#1E6B40]/60 dark:hover:border-[#B8F28B]/60'
                      : 'bg-transparent border-transparent text-[#56635C]/45 dark:text-[#89938D]/40 hover:bg-[#F4F7F5]/60 dark:hover:bg-[#101312]/40'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs sm:text-sm font-semibold tabular-nums leading-none ${
                        cell.isToday && !isSelected
                          ? 'text-[#1E6B40] dark:text-[#B8F28B] underline underline-offset-4'
                          : ''
                      }`}
                    >
                      {cell.dayNumber}
                    </span>
                    {hasSpend && (
                      <span
                        className={`hidden sm:inline text-[10px] font-medium tabular-nums ${
                          isSelected
                            ? 'text-white/85 dark:text-[#101312]/80'
                            : 'text-[#56635C] dark:text-[#89938D]'
                        }`}
                      >
                        {cell.expenseCount}
                      </span>
                    )}
                  </div>

                  {hasSpend ? (
                    <span
                      className={`text-[10px] sm:text-xs font-bold tabular-nums truncate w-full ${
                        isSelected
                          ? 'text-white dark:text-[#101312]'
                          : 'text-[#1E6B40] dark:text-[#B8F28B]'
                      }`}
                    >
                      {formatCompactBDT(cell.totalSpent)}
                    </span>
                  ) : (
                    <span className="text-[10px] opacity-0 select-none" aria-hidden="true">
                      —
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Daily Expense Details Panel */}
        <section
          aria-label="Selected day expenses"
          className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#D7E0DA] dark:border-[#303A34]">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#56635C] dark:text-[#89938D]">
                Daily Record
              </p>
              <h2 className="text-lg font-bold text-[#111614] dark:text-[#F5F7F4] mt-0.5">
                {formatReadableDate(selectedDate)}
              </h2>
              <p className="text-sm font-bold text-[#1E6B40] dark:text-[#B8F28B] tabular-nums mt-1">
                {formatBDT(selectedDayTotal)} · {selectedDayExpenses.length}{' '}
                {selectedDayExpenses.length === 1 ? 'item' : 'items'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onAddExpenseForDate(selectedDate)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#1E6B40] dark:bg-[#B8F28B] text-white dark:text-[#101312] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-92 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Entry</span>
            </button>
          </div>

          {selectedDayExpenses.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-[#111614] dark:text-[#F5F7F4]">
                No expenses on this date
              </p>
              <p className="text-xs text-[#56635C] dark:text-[#89938D] mt-1">
                Select another highlighted date or add a new purchase for{' '}
                {formatReadableDate(selectedDate)}.
              </p>
            </div>
          ) : (
            <div className="mt-1">
              {selectedDayExpenses.map((expense) => (
                <ExpenseRow
                  key={expense.id}
                  expense={expense}
                  showDate={false}
                  onEdit={onEditExpense}
                  onDelete={onDeleteExpense}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
