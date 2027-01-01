import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
    >
      <div className="fixed inset-0" onClick={onCancel} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-sm bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] rounded-2xl p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          {destructive && (
            <div className="w-10 h-10 rounded-xl bg-[#D93838]/12 dark:bg-[#FF6B6B]/15 text-[#D93838] dark:text-[#FF6B6B] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <h3
              id="confirm-dialog-title"
              className="text-base font-bold text-[#111614] dark:text-[#F5F7F4]"
            >
              {title}
            </h3>
            <p
              id="confirm-dialog-desc"
              className="text-sm text-[#56635C] dark:text-[#89938D] mt-1.5 leading-relaxed"
            >
              {description}
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D7E0DA] dark:border-[#303A34] text-sm font-medium text-[#111614] dark:text-[#F5F7F4] hover:bg-[#F4F7F5] dark:hover:bg-[#101312] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              destructive
                ? 'bg-[#D93838] dark:bg-[#FF6B6B] text-white dark:text-[#101312] hover:opacity-90'
                : 'bg-[#1E6B40] dark:bg-[#B8F28B] text-white dark:text-[#101312] hover:opacity-90'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
