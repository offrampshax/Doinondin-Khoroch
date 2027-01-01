import { Pencil, Trash2 } from 'lucide-react';
import { Expense } from '../types/expense';
import { formatBDT, formatReadableDate } from '../utils/finance';

interface ExpenseRowProps {
  expense: Expense;
  showDate?: boolean;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
}

export function ExpenseRow({
  expense,
  showDate = true,
  onEdit,
  onDelete,
}: ExpenseRowProps) {
  return (
    <div className="py-3.5 flex items-center justify-between gap-2.5 sm:gap-3 border-b border-[#D7E0DA] dark:border-[#303A34] last:border-b-0">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[#111614] dark:text-[#F5F7F4] truncate">
          {expense.productName}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#56635C] dark:text-[#89938D]">
          <span className="font-medium text-[#1E6B40] dark:text-[#B8F28B]">
            {expense.category}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {expense.quantity} × {formatBDT(expense.unitPrice)}
          </span>
          {showDate && (
            <>
              <span aria-hidden="true">·</span>
              <span>{formatReadableDate(expense.date)}</span>
            </>
          )}
          {expense.note && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[160px] sm:max-w-[220px]">{expense.note}</span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
        <span className="text-sm sm:text-base font-bold text-[#111614] dark:text-[#F5F7F4] tabular-nums mr-1">
          {formatBDT(expense.totalAmount)}
        </span>
        <button
          type="button"
          onClick={() => onEdit(expense)}
          aria-label={`Edit ${expense.productName}`}
          className="min-w-[40px] min-h-[44px] flex items-center justify-center rounded-lg text-[#56635C] dark:text-[#89938D] hover:bg-[#F4F7F5] dark:hover:bg-[#101312] hover:text-[#111614] dark:hover:text-[#F5F7F4] transition-colors cursor-pointer"
        >
          <Pencil className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(expense)}
          aria-label={`Delete ${expense.productName}`}
          className="min-w-[40px] min-h-[44px] flex items-center justify-center rounded-lg text-[#56635C] dark:text-[#89938D] hover:bg-[#D93838]/10 dark:hover:bg-[#FF6B6B]/15 hover:text-[#D93838] dark:hover:text-[#FF6B6B] transition-colors cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
