import { FormEvent, useEffect, useState } from 'react';
import { Calculator, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  ExpenseDraft,
} from '../types/expense';
import {
  calculateLineTotal,
  formatBDT,
  toLocalDateKey,
  validateExpenseDraft,
} from '../utils/finance';

interface ExpenseModalProps {
  isOpen: boolean;
  editingExpense: Expense | null;
  defaultDate?: string;
  onClose: () => void;
  onSave: (draft: ExpenseDraft) => Promise<void>;
}

export function ExpenseModal({
  isOpen,
  editingExpense,
  defaultDate,
  onClose,
  onSave,
}: ExpenseModalProps) {
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Groceries');
  const [quantityInput, setQuantityInput] = useState('1');
  const [unitPriceInput, setUnitPriceInput] = useState('');
  const [date, setDate] = useState(defaultDate ?? toLocalDateKey());
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingExpense) {
      setProductName(editingExpense.productName);
      setCategory(editingExpense.category);
      setQuantityInput(String(editingExpense.quantity));
      setUnitPriceInput(String(editingExpense.unitPrice));
      setDate(editingExpense.date);
      setNote(editingExpense.note ?? '');
    } else {
      setProductName('');
      setCategory('Groceries');
      setQuantityInput('1');
      setUnitPriceInput('');
      setDate(defaultDate ?? toLocalDateKey());
      setNote('');
    }
    setErrors({});
    setIsSaving(false);
  }, [isOpen, editingExpense, defaultDate]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const parsedQty = Number(quantityInput);
  const parsedPrice = Number(unitPriceInput);
  const liveTotal = calculateLineTotal(
    Number.isFinite(parsedQty) ? parsedQty : 0,
    Number.isFinite(parsedPrice) ? parsedPrice : 0
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const draft: ExpenseDraft = {
      id: editingExpense?.id,
      productName,
      category,
      quantity: Number(quantityInput),
      unitPrice: Number(unitPriceInput),
      date,
      note,
    };

    const validation = validateExpenseDraft(draft);
    if (!validation.valid) {
      setErrors(validation.errors as Record<string, string>);
      return;
    }

    setErrors({});
    setIsSaving(true);
    try {
      await onSave(draft);
      onClose();
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'Unable to save expense. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
    >
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full sm:max-w-lg bg-white dark:bg-[#1B211F] border-t sm:border border-[#D7E0DA] dark:border-[#303A34] rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D7E0DA] dark:bg-[#303A34]" />
        </div>

        {/* Header */}
        <div className="px-5 sm:px-6 pt-3 sm:pt-5 pb-4 flex items-center justify-between border-b border-[#D7E0DA] dark:border-[#303A34]">
          <div>
            <h2
              id="expense-modal-title"
              className="text-lg font-bold text-[#111614] dark:text-[#F5F7F4]"
            >
              {editingExpense ? 'Edit Expense' : 'Add Expense'}
            </h2>
            <p className="text-xs text-[#56635C] dark:text-[#89938D] mt-0.5">
              All amounts are calculated in Bangladeshi Taka (BDT).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close expense dialog"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#56635C] dark:text-[#89938D] hover:bg-[#F4F7F5] dark:hover:bg-[#101312] hover:text-[#111614] dark:hover:text-[#F5F7F4] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          {errors.form && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#D93838]/10 dark:bg-[#FF6B6B]/15 border border-[#D93838]/30 dark:border-[#FF6B6B]/30 text-sm text-[#D93838] dark:text-[#FF6B6B]"
            >
              {errors.form}
            </div>
          )}

          {/* Product Name */}
          <div>
            <label
              htmlFor="expense-product-name"
              className="block text-sm font-medium text-[#111614] dark:text-[#F5F7F4] mb-1.5"
            >
              Product or Item Name
            </label>
            <input
              id="expense-product-name"
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="e.g., Miniket Rice 5kg, Rickshaw Fare"
              autoFocus
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#101312] border border-[#D7E0DA] dark:border-[#303A34] text-sm text-[#111614] dark:text-[#F5F7F4] placeholder:text-[#56635C]/70 dark:placeholder:text-[#89938D]/70 focus:outline-none focus:ring-2 focus:ring-[#1E6B40] dark:focus:ring-[#B8F28B]"
            />
            {errors.productName && (
              <p className="text-xs text-[#D93838] dark:text-[#FF6B6B] mt-1">{errors.productName}</p>
            )}
          </div>

          {/* Category + Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="expense-category"
                className="block text-sm font-medium text-[#111614] dark:text-[#F5F7F4] mb-1.5"
              >
                Category
              </label>
              <select
                id="expense-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#101312] border border-[#D7E0DA] dark:border-[#303A34] text-sm text-[#111614] dark:text-[#F5F7F4] focus:outline-none focus:ring-2 focus:ring-[#1E6B40] dark:focus:ring-[#B8F28B]"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="text-xs text-[#D93838] dark:text-[#FF6B6B] mt-1">{errors.category}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="expense-date"
                className="block text-sm font-medium text-[#111614] dark:text-[#F5F7F4] mb-1.5"
              >
                Date
              </label>
              <input
                id="expense-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#101312] border border-[#D7E0DA] dark:border-[#303A34] text-sm text-[#111614] dark:text-[#F5F7F4] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E6B40] dark:focus:ring-[#B8F28B]"
              />
              {errors.date && (
                <p className="text-xs text-[#D93838] dark:text-[#FF6B6B] mt-1">{errors.date}</p>
              )}
            </div>
          </div>

          {/* Quantity + Unit Price */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="expense-quantity"
                className="block text-sm font-medium text-[#111614] dark:text-[#F5F7F4] mb-1.5"
              >
                Quantity
              </label>
              <input
                id="expense-quantity"
                type="number"
                inputMode="decimal"
                step="any"
                min="0.01"
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                placeholder="1"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#101312] border border-[#D7E0DA] dark:border-[#303A34] text-sm text-[#111614] dark:text-[#F5F7F4] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E6B40] dark:focus:ring-[#B8F28B]"
              />
              {errors.quantity && (
                <p className="text-xs text-[#D93838] dark:text-[#FF6B6B] mt-1">{errors.quantity}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="expense-unit-price"
                className="block text-sm font-medium text-[#111614] dark:text-[#F5F7F4] mb-1.5"
              >
                Unit Price (৳ BDT)
              </label>
              <input
                id="expense-unit-price"
                type="number"
                inputMode="decimal"
                step="any"
                min="0.01"
                value={unitPriceInput}
                onChange={(e) => setUnitPriceInput(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#101312] border border-[#D7E0DA] dark:border-[#303A34] text-sm text-[#111614] dark:text-[#F5F7F4] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E6B40] dark:focus:ring-[#B8F28B]"
              />
              {errors.unitPrice && (
                <p className="text-xs text-[#D93838] dark:text-[#FF6B6B] mt-1">{errors.unitPrice}</p>
              )}
            </div>
          </div>

          {/* Live Automatic Total Calculation Strip */}
          <div className="p-4 rounded-xl bg-[#EBF1ED] dark:bg-[#101312] border border-[#D7E0DA] dark:border-[#303A34] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Calculator className="w-4 h-4 text-[#1E6B40] dark:text-[#B8F28B] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#56635C] dark:text-[#89938D]">
                  Calculated Total
                </p>
                <p className="text-xs text-[#56635C] dark:text-[#89938D] tabular-nums truncate">
                  {Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 0} ×{' '}
                  {formatBDT(Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : 0, {
                    showDecimals: true,
                  })}
                </p>
              </div>
            </div>
            <span
              data-testid="live-calculated-total"
              className="text-xl font-bold text-[#1E6B40] dark:text-[#B8F28B] tabular-nums shrink-0"
            >
              {formatBDT(liveTotal, { showDecimals: true })}
            </span>
          </div>

          {/* Optional Note */}
          <div>
            <label
              htmlFor="expense-note"
              className="block text-sm font-medium text-[#111614] dark:text-[#F5F7F4] mb-1.5"
            >
              Note <span className="text-[#56635C] dark:text-[#89938D] font-normal">(Optional)</span>
            </label>
            <input
              id="expense-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Shop name, payment method, or details"
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#101312] border border-[#D7E0DA] dark:border-[#303A34] text-sm text-[#111614] dark:text-[#F5F7F4] placeholder:text-[#56635C]/70 dark:placeholder:text-[#89938D]/70 focus:outline-none focus:ring-2 focus:ring-[#1E6B40] dark:focus:ring-[#B8F28B]"
            />
          </div>

          {/* Actions */}
          <div className="pt-2 pb-safe flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[#D7E0DA] dark:border-[#303A34] text-sm font-medium text-[#111614] dark:text-[#F5F7F4] hover:bg-[#F4F7F5] dark:hover:bg-[#101312] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 sm:flex-initial min-h-[46px] px-6 py-2.5 rounded-xl bg-[#1E6B40] dark:bg-[#B8F28B] text-white dark:text-[#101312] text-sm font-semibold hover:opacity-92 active:scale-[0.98] disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap"
            >
              {isSaving ? 'Saving...' : editingExpense ? 'Update Expense' : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
