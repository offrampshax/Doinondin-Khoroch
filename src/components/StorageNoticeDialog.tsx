import { useEffect } from 'react';
import { AlertTriangle, HardDrive } from 'lucide-react';

interface StorageNoticeDialogProps {
  isOpen: boolean;
  onAcknowledge: () => void;
  onOpenBackupSettings: () => void;
}

export function StorageNoticeDialog({
  isOpen,
  onAcknowledge,
  onOpenBackupSettings,
}: StorageNoticeDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onAcknowledge();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onAcknowledge]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="storage-notice-title"
      aria-describedby="storage-notice-body"
    >
      <div className="relative z-10 w-full sm:max-w-md bg-white dark:bg-[#1B211F] border-t sm:border border-[#D7E0DA] dark:border-[#303A34] rounded-t-3xl sm:rounded-2xl p-6 pb-safe shadow-2xl">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              Important Notice
            </p>
            <h2
              id="storage-notice-title"
              className="text-lg font-bold text-[#111614] dark:text-[#F5F7F4] mt-0.5"
            >
              Your Data Is Stored Locally
            </h2>
          </div>
        </div>

        <div
          id="storage-notice-body"
          className="mt-4 space-y-3 text-sm text-[#56635C] dark:text-[#89938D] leading-relaxed"
        >
          <p>
            Doinondin Khoroch works 100% offline. All your expenses and monthly budgets are saved privately on this device and are never uploaded to external servers.
          </p>
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[#111614] dark:text-[#F5F7F4] text-xs leading-relaxed">
            <strong className="font-semibold text-amber-800 dark:text-amber-300">
              Uninstall Warning:
            </strong>{' '}
            Closing the app, restarting your phone, or updating Doinondin Khoroch keeps your records safe—but{' '}
            <strong className="font-semibold">
              uninstalling the app or clearing app storage will permanently delete all saved data.
            </strong>
          </div>
          <p className="flex items-start gap-2 text-xs">
            <HardDrive className="w-4 h-4 text-[#1E6B40] dark:text-[#B8F28B] shrink-0 mt-0.5" />
            <span>
              Export a copy anytime using <strong>Download Full JSON Backup</strong> in Settings before uninstalling or switching devices.
            </span>
          </p>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onOpenBackupSettings}
            className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[#D7E0DA] dark:border-[#303A34] text-sm font-medium text-[#111614] dark:text-[#F5F7F4] hover:bg-[#F4F7F5] dark:hover:bg-[#101312] transition-colors cursor-pointer whitespace-nowrap"
          >
            View Backup Settings
          </button>
          <button
            type="button"
            onClick={onAcknowledge}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1E6B40] dark:bg-[#B8F28B] text-white dark:text-[#101312] text-sm font-semibold hover:opacity-92 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            I Understand
          </button>
        </div>
      </div>
    </div>
  );
}
