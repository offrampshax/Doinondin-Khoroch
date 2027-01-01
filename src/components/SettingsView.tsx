import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Moon,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { Expense, ThemeMode } from '../types/expense';
import { formatBDT, formatMonthLabel } from '../utils/finance';

interface SettingsViewProps {
  selectedMonthKey: string;
  currentMonthBudget: number;
  defaultMonthlyBudget: number;
  theme: ThemeMode;
  totalRecordsCount: number;
  monthRecordsCount: number;
  onSaveMonthBudget: (amount: number) => Promise<void>;
  onSaveDefaultBudget: (amount: number) => Promise<void>;
  onChangeTheme: (theme: ThemeMode) => void;
  onExportCSV: (scope: 'month' | 'all') => void;
  onDownloadBackup: () => Promise<void>;
  onRestoreBackup: (jsonContent: string, mode: 'replace' | 'merge') => Promise<{ ok: boolean; message: string }>;
  onRequestResetAll: () => void;
  onBack: () => void;
  expenses: Expense[];
}

export function SettingsView({
  selectedMonthKey,
  currentMonthBudget,
  defaultMonthlyBudget,
  theme,
  totalRecordsCount,
  monthRecordsCount,
  onSaveMonthBudget,
  onSaveDefaultBudget,
  onChangeTheme,
  onExportCSV,
  onDownloadBackup,
  onRestoreBackup,
  onRequestResetAll,
  onBack,
}: SettingsViewProps) {
  const [monthBudgetInput, setMonthBudgetInput] = useState(String(currentMonthBudget));
  const [defaultBudgetInput, setDefaultBudgetInput] = useState(String(defaultMonthlyBudget));
  const [budgetStatus, setBudgetStatus] = useState<string | null>(null);
  const [restoreMode, setRestoreMode] = useState<'replace' | 'merge'>('replace');
  const [restoreFeedback, setRestoreFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setMonthBudgetInput(String(currentMonthBudget));
  }, [currentMonthBudget, selectedMonthKey]);

  useEffect(() => {
    setDefaultBudgetInput(String(defaultMonthlyBudget));
  }, [defaultMonthlyBudget]);

  const handleBudgetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const monthVal = Number(monthBudgetInput);
    const defaultVal = Number(defaultBudgetInput);
    if (!Number.isFinite(monthVal) || monthVal < 0 || !Number.isFinite(defaultVal) || defaultVal < 0) {
      setBudgetStatus('Please enter valid non-negative BDT amounts.');
      return;
    }
    await onSaveMonthBudget(monthVal);
    await onSaveDefaultBudget(defaultVal);
    setBudgetStatus(`Saved ${formatBDT(monthVal)} budget for ${formatMonthLabel(selectedMonthKey)}.`);
    setTimeout(() => setBudgetStatus(null), 4000);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = await onRestoreBackup(text, restoreMode);
      setRestoreFeedback({
        type: result.ok ? 'success' : 'error',
        text: result.message,
      });
    } catch {
      setRestoreFeedback({
        type: 'error',
        text: 'Unable to read the selected backup file.',
      });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="min-w-[44px] min-h-[44px] mt-0.5 rounded-xl border border-[#D7E0DA] dark:border-[#303A34] bg-white dark:bg-[#1B211F] text-[#111614] dark:text-[#F5F7F4] hover:border-[#1E6B40] dark:hover:border-[#B8F28B] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#56635C] dark:text-[#89938D]">
            Preferences & Offline Storage
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111614] dark:text-[#F5F7F4] mt-0.5">
            Settings & Backup
          </h1>
        </div>
      </div>

      {/* Permanent Local-Only Storage & Uninstall Warning */}
      <section
        aria-label="Local storage data warning"
        className="rounded-2xl bg-amber-500/10 border border-amber-500/35 p-4 sm:p-5 flex items-start gap-3.5"
      >
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="min-w-0 space-y-1">
          <h2 className="text-sm font-bold text-[#111614] dark:text-[#F5F7F4]">
            Local-Only Storage Warning
          </h2>
          <p className="text-xs sm:text-sm text-[#56635C] dark:text-[#89938D] leading-relaxed">
            All expense records and budgets are stored strictly on this device. Closing the app, restarting your phone, or updating Doinondin Khoroch preserves your data, but{' '}
            <strong className="font-semibold text-[#111614] dark:text-[#F5F7F4]">
              uninstalling the app or clearing app storage will permanently remove all saved data.
            </strong>{' '}
            Download a JSON backup regularly and before changing devices.
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Monthly Budget Management */}
        <section
          aria-label="Monthly budget settings"
          className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] p-5 sm:p-6"
        >
          <h2 className="text-base font-bold text-[#111614] dark:text-[#F5F7F4]">
            Monthly Budget (BDT)
          </h2>
          <p className="text-xs text-[#56635C] dark:text-[#89938D] mt-1">
            Configure spending caps for {formatMonthLabel(selectedMonthKey)} and future months.
          </p>

          <form onSubmit={handleBudgetSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="month-budget-input"
                className="block text-sm font-medium text-[#111614] dark:text-[#F5F7F4] mb-1.5"
              >
                {formatMonthLabel(selectedMonthKey)} Limit (৳)
              </label>
              <input
                id="month-budget-input"
                type="number"
                inputMode="decimal"
                min="0"
                step="100"
                value={monthBudgetInput}
                onChange={(e) => setMonthBudgetInput(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#101312] border border-[#D7E0DA] dark:border-[#303A34] text-sm text-[#111614] dark:text-[#F5F7F4] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E6B40] dark:focus:ring-[#B8F28B]"
              />
            </div>

            <div>
              <label
                htmlFor="default-budget-input"
                className="block text-sm font-medium text-[#111614] dark:text-[#F5F7F4] mb-1.5"
              >
                Default Monthly Budget (৳)
              </label>
              <input
                id="default-budget-input"
                type="number"
                inputMode="decimal"
                min="0"
                step="100"
                value={defaultBudgetInput}
                onChange={(e) => setDefaultBudgetInput(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#101312] border border-[#D7E0DA] dark:border-[#303A34] text-sm text-[#111614] dark:text-[#F5F7F4] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E6B40] dark:focus:ring-[#B8F28B]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E6B40] dark:bg-[#B8F28B] text-white dark:text-[#101312] text-sm font-semibold hover:opacity-92 transition-opacity cursor-pointer"
              >
                Save Budget
              </button>
              {budgetStatus && (
                <span className="text-xs font-medium text-[#1E6B40] dark:text-[#B8F28B] inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {budgetStatus}
                </span>
              )}
            </div>
          </form>
        </section>

        {/* Appearance & Theme */}
        <section
          aria-label="Theme settings"
          className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div>
            <h2 className="text-base font-bold text-[#111614] dark:text-[#F5F7F4]">
              Appearance
            </h2>
            <p className="text-xs text-[#56635C] dark:text-[#89938D] mt-1">
              Switch between Midnight Mint dark mode and Daylight Mint light mode.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={`min-h-[72px] p-4 rounded-xl border text-left transition-all cursor-pointer ${
                theme === 'dark'
                  ? 'border-[#1E6B40] dark:border-[#B8F28B] bg-[#EBF1ED] dark:bg-[#101312]'
                  : 'border-[#D7E0DA] dark:border-[#303A34] hover:border-[#56635C]'
              }`}
            >
              <Moon className="w-5 h-5 text-[#1E6B40] dark:text-[#B8F28B]" />
              <p className="text-sm font-semibold text-[#111614] dark:text-[#F5F7F4] mt-2">
                Midnight Mint
              </p>
              <p className="text-xs text-[#56635C] dark:text-[#89938D]">Dark theme</p>
            </button>

            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              aria-pressed={theme === 'light'}
              className={`min-h-[72px] p-4 rounded-xl border text-left transition-all cursor-pointer ${
                theme === 'light'
                  ? 'border-[#1E6B40] dark:border-[#B8F28B] bg-[#EBF1ED] dark:bg-[#101312]'
                  : 'border-[#D7E0DA] dark:border-[#303A34] hover:border-[#56635C]'
              }`}
            >
              <Sun className="w-5 h-5 text-[#1E6B40] dark:text-[#B8F28B]" />
              <p className="text-sm font-semibold text-[#111614] dark:text-[#F5F7F4] mt-2">
                Daylight Mint
              </p>
              <p className="text-xs text-[#56635C] dark:text-[#89938D]">Light theme</p>
            </button>
          </div>

          {/* Local Storage Summary */}
          <div className="pt-4 border-t border-[#D7E0DA] dark:border-[#303A34] grid grid-cols-3 gap-3 text-xs">
            <div>
              <p className="text-[#56635C] dark:text-[#89938D]">Stored Records</p>
              <p className="text-base font-bold text-[#111614] dark:text-[#F5F7F4] tabular-nums mt-0.5">
                {totalRecordsCount}
              </p>
            </div>
            <div>
              <p className="text-[#56635C] dark:text-[#89938D]">Storage Engine</p>
              <p className="text-base font-bold text-[#111614] dark:text-[#F5F7F4] mt-0.5">
                IndexedDB
              </p>
            </div>
            <div>
              <p className="text-[#56635C] dark:text-[#89938D]">Currency</p>
              <p className="text-base font-bold text-[#111614] dark:text-[#F5F7F4] mt-0.5">
                BDT (৳)
              </p>
            </div>
          </div>
        </section>

        {/* Export CSV & JSON Backup */}
        <section
          aria-label="Export and backup"
          className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] p-5 sm:p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-bold text-[#111614] dark:text-[#F5F7F4]">
              Export & JSON Backup
            </h2>
            <p className="text-xs text-[#56635C] dark:text-[#89938D] mt-1">
              Export spreadsheets for Excel or save a complete JSON backup of your offline database.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onExportCSV('month')}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-[#D7E0DA] dark:border-[#303A34] bg-[#F4F7F5] dark:bg-[#101312] text-sm font-medium text-[#111614] dark:text-[#F5F7F4] hover:border-[#1E6B40] dark:hover:border-[#B8F28B] flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-4 h-4 text-[#1E6B40] dark:text-[#B8F28B]" />
                <span>Export {formatMonthLabel(selectedMonthKey)} CSV</span>
              </span>
              <span className="text-xs text-[#56635C] dark:text-[#89938D] tabular-nums">
                {monthRecordsCount} rows
              </span>
            </button>

            <button
              type="button"
              onClick={() => onExportCSV('all')}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-[#D7E0DA] dark:border-[#303A34] bg-[#F4F7F5] dark:bg-[#101312] text-sm font-medium text-[#111614] dark:text-[#F5F7F4] hover:border-[#1E6B40] dark:hover:border-[#B8F28B] flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-4 h-4 text-[#1E6B40] dark:text-[#B8F28B]" />
                <span>Export All Expenses CSV</span>
              </span>
              <span className="text-xs text-[#56635C] dark:text-[#89938D] tabular-nums">
                {totalRecordsCount} rows
              </span>
            </button>

            <button
              type="button"
              onClick={() => void onDownloadBackup()}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1E6B40] dark:bg-[#B8F28B] text-white dark:text-[#101312] text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-92 transition-opacity cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Full JSON Backup</span>
            </button>
          </div>
        </section>

        {/* Restore JSON & Data Safety */}
        <section
          aria-label="Restore backup and reset data"
          className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] p-5 sm:p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-bold text-[#111614] dark:text-[#F5F7F4]">
              Restore JSON Backup
            </h2>
            <p className="text-xs text-[#56635C] dark:text-[#89938D] mt-1">
              Import a previously saved Doinondin Khoroch JSON file. All records are validated before writing to IndexedDB.
            </p>
          </div>

          <div className="flex items-center p-1 rounded-xl bg-[#F4F7F5] dark:bg-[#101312] border border-[#D7E0DA] dark:border-[#303A34]">
            <button
              type="button"
              onClick={() => setRestoreMode('replace')}
              className={`flex-1 min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                restoreMode === 'replace'
                  ? 'bg-white dark:bg-[#1B211F] text-[#111614] dark:text-[#F5F7F4]'
                  : 'text-[#56635C] dark:text-[#89938D]'
              }`}
            >
              Replace Existing
            </button>
            <button
              type="button"
              onClick={() => setRestoreMode('merge')}
              className={`flex-1 min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                restoreMode === 'merge'
                  ? 'bg-white dark:bg-[#1B211F] text-[#111614] dark:text-[#F5F7F4]'
                  : 'text-[#56635C] dark:text-[#89938D]'
              }`}
            >
              Merge With Current
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            tabIndex={-1}
            aria-hidden="true"
            className="hidden"
            id="json-backup-file-input"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-[#D7E0DA] dark:border-[#303A34] bg-[#F4F7F5] dark:bg-[#101312] text-sm font-semibold text-[#111614] dark:text-[#F5F7F4] hover:border-[#1E6B40] dark:hover:border-[#B8F28B] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4 text-[#1E6B40] dark:text-[#B8F28B]" />
            <span>Select JSON Backup File</span>
          </button>

          {restoreFeedback && (
            <div
              role="status"
              className={`p-3 rounded-xl text-xs font-medium border ${
                restoreFeedback.type === 'success'
                  ? 'bg-[#1E6B40]/10 dark:bg-[#B8F28B]/12 border-[#1E6B40]/30 dark:border-[#B8F28B]/30 text-[#1E6B40] dark:text-[#B8F28B]'
                  : 'bg-[#D93838]/10 dark:bg-[#FF6B6B]/12 border-[#D93838]/30 dark:border-[#FF6B6B]/30 text-[#D93838] dark:text-[#FF6B6B]'
              }`}
            >
              {restoreFeedback.text}
            </div>
          )}

          {/* Danger Zone */}
          <div className="pt-4 border-t border-[#D7E0DA] dark:border-[#303A34] flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#D93838] dark:text-[#FF6B6B]">
                Clear All Expense Data
              </p>
              <p className="text-xs text-[#56635C] dark:text-[#89938D]">
                Download a JSON backup first before clearing local storage.
              </p>
            </div>
            <button
              type="button"
              onClick={onRequestResetAll}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#D93838]/40 dark:border-[#FF6B6B]/40 text-xs font-semibold text-[#D93838] dark:text-[#FF6B6B] hover:bg-[#D93838]/10 dark:hover:bg-[#FF6B6B]/15 inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Data</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
