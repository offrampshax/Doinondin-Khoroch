import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import {
  AppSettings,
  Expense,
  ExpenseDraft,
  MonthlyBudget,
  NavigationTab,
  ThemeMode,
} from './types/expense';
import { expenseRepository } from './db/indexedDb';
import {
  getMonthKey,
  parseAndValidateBackup,
  serializeExpensesToCSV,
  shiftMonthKey,
  toLocalDateKey,
} from './utils/finance';
import { initializeNativeAndroid, syncNativeStatusBar } from './services/nativeAndroid';
import { MobileBottomNav, MobileTopBar, SidebarNavigation } from './components/Navigation';
import { OverviewView } from './components/OverviewView';
import { CalendarView } from './components/CalendarView';
import { ExpensesView } from './components/ExpensesView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { ExpenseModal } from './components/ExpenseModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { StorageNoticeDialog } from './components/StorageNoticeDialog';

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const todayKey = toLocalDateKey();
  const [isLoading, setIsLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budgets, setBudgets] = useState<MonthlyBudget[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    key: 'app_settings',
    theme: 'dark',
    defaultMonthlyBudget: 35000,
    currency: 'BDT',
    deviceId: '',
    updatedAt: new Date().toISOString(),
  });

  const [activeTab, setActiveTab] = useState<NavigationTab>('overview');
  const [previousTab, setPreviousTab] = useState<NavigationTab>('overview');
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(todayKey.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [modalDefaultDate, setModalDefaultDate] = useState<string>(todayKey);

  const [pendingDeleteExpense, setPendingDeleteExpense] = useState<Expense | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [storageNoticeOpen, setStorageNoticeOpen] = useState(false);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  const applyThemeToDocument = useCallback((theme: ThemeMode) => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('doinondin_khoroch_theme', theme);
    } catch {
      // ignore localStorage restrictions
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#101312' : '#F4F7F5');
    }
    void syncNativeStatusBar(theme);
  }, []);

  const loadFromStorage = useCallback(async () => {
    setIsLoading(true);
    setDbError(null);
    try {
      const snapshot = await expenseRepository.initialize();
      setExpenses(snapshot.expenses);
      setBudgets(snapshot.budgets);
      setSettings(snapshot.settings);
      applyThemeToDocument(snapshot.settings.theme);

      const skipIntro =
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('autostart') === '1';
      let dismissedLocally = false;
      try {
        dismissedLocally = localStorage.getItem('doinondin_khoroch_storage_notice_dismissed') === '1';
      } catch {
        // ignore localStorage restrictions
      }
      if (!skipIntro && !snapshot.settings.storageNoticeDismissed && !dismissedLocally) {
        setStorageNoticeOpen(true);
      }
    } catch (err) {
      setDbError(
        err instanceof Error
          ? err.message
          : 'Could not open local offline database. Please restart Doinondin Khoroch.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [applyThemeToDocument]);

  useEffect(() => {
    void loadFromStorage();
  }, [loadFromStorage]);

  // Ref-backed state for Capacitor hardware back button handler
  const uiStateRef = useRef({
    modalOpen,
    pendingDeleteExpense,
    confirmResetOpen,
    storageNoticeOpen,
    activeTab,
    previousTab,
  });
  uiStateRef.current = {
    modalOpen,
    pendingDeleteExpense,
    confirmResetOpen,
    storageNoticeOpen,
    activeTab,
    previousTab,
  };

  const handleSelectTab = useCallback((nextTab: NavigationTab) => {
    setActiveTab((current) => {
      if (current !== nextTab && current !== 'settings') {
        setPreviousTab(current);
      }
      return nextTab;
    });
  }, []);

  const handleDismissStorageNotice = useCallback(async () => {
    setStorageNoticeOpen(false);
    setSettings((prev) => ({ ...prev, storageNoticeDismissed: true }));
    try {
      localStorage.setItem('doinondin_khoroch_storage_notice_dismissed', '1');
    } catch {
      // ignore localStorage restrictions
    }
    try {
      const updated = await expenseRepository.updateSettings({
        storageNoticeDismissed: true,
      });
      setSettings(updated);
    } catch {
      // Already dismissed in memory and localStorage
    }
  }, []);

  useEffect(() => {
    let cleanup = () => {};
    void initializeNativeAndroid({
      theme: settings.theme,
      onBackButton: () => {
        const s = uiStateRef.current;
        if (s.storageNoticeOpen) {
          void handleDismissStorageNotice();
          return true;
        }
        if (s.modalOpen) {
          setModalOpen(false);
          setEditingExpense(null);
          return true;
        }
        if (s.pendingDeleteExpense) {
          setPendingDeleteExpense(null);
          return true;
        }
        if (s.confirmResetOpen) {
          setConfirmResetOpen(false);
          return true;
        }
        if (s.activeTab === 'settings') {
          setActiveTab(s.previousTab);
          return true;
        }
        if (s.activeTab !== 'overview') {
          setActiveTab('overview');
          return true;
        }
        return false;
      },
      onAppResume: () => {
        // Refresh native status bar styling cleanly when returning from background
        void syncNativeStatusBar(settings.theme);
      },
    }).then((fn) => {
      cleanup = fn;
    });

    return () => cleanup();
  }, [settings.theme, handleDismissStorageNotice]);

  const currentMonthBudget = useMemo(() => {
    const match = budgets.find((b) => b.monthKey === selectedMonthKey);
    return match ? match.limitAmount : settings.defaultMonthlyBudget;
  }, [budgets, selectedMonthKey, settings.defaultMonthlyBudget]);

  const monthRecordsCount = useMemo(
    () => expenses.filter((e) => !e.deletedAt && getMonthKey(e.date) === selectedMonthKey).length,
    [expenses, selectedMonthKey]
  );

  const handleShiftMonth = useCallback((delta: number) => {
    setSelectedMonthKey((prev) => {
      const next = shiftMonthKey(prev, delta);
      setSelectedDate(`${next}-01`);
      return next;
    });
  }, []);

  const handleSelectDate = useCallback((dateKey: string) => {
    setSelectedDate(dateKey);
    setSelectedMonthKey(getMonthKey(dateKey));
  }, []);

  const handleJumpToday = useCallback(() => {
    const nowKey = toLocalDateKey();
    setSelectedDate(nowKey);
    setSelectedMonthKey(nowKey.slice(0, 7));
  }, []);

  const handleOpenAddExpense = useCallback(
    (dateOverride?: string) => {
      setEditingExpense(null);
      setModalDefaultDate(dateOverride ?? (activeTab === 'calendar' ? selectedDate : toLocalDateKey()));
      setModalOpen(true);
    },
    [activeTab, selectedDate]
  );

  const handleEditExpense = useCallback((expense: Expense) => {
    setEditingExpense(expense);
    setModalDefaultDate(expense.date);
    setModalOpen(true);
  }, []);

  const handleSaveExpense = useCallback(
    async (draft: ExpenseDraft) => {
      const saved = await expenseRepository.saveExpense(draft);
      setExpenses((prev) => {
        const exists = prev.some((item) => item.id === saved.id);
        if (exists) {
          return prev.map((item) => (item.id === saved.id ? saved : item));
        }
        return [saved, ...prev];
      });
      setSelectedMonthKey(getMonthKey(saved.date));
      setSelectedDate(saved.date);
      showToast(draft.id ? 'Expense updated.' : 'Expense added to offline ledger.');
    },
    [showToast]
  );

  const handleConfirmDeleteExpense = useCallback(async () => {
    if (!pendingDeleteExpense) return;
    const target = pendingDeleteExpense;
    try {
      await expenseRepository.deleteExpense(target.id);
      setExpenses((prev) => prev.filter((item) => item.id !== target.id));
      setPendingDeleteExpense(null);
      showToast(`Deleted "${target.productName}".`);
    } catch {
      showToast('Failed to delete expense from local storage.', 'error');
    }
  }, [pendingDeleteExpense, showToast]);

  const handleChangeTheme = useCallback(
    async (nextTheme: ThemeMode) => {
      applyThemeToDocument(nextTheme);
      setSettings((prev) => ({ ...prev, theme: nextTheme }));
      try {
        const updated = await expenseRepository.updateSettings({ theme: nextTheme });
        setSettings(updated);
      } catch {
        // Theme is already mirrored in localStorage
      }
    },
    [applyThemeToDocument]
  );

  const handleToggleTheme = useCallback(() => {
    void handleChangeTheme(settings.theme === 'dark' ? 'light' : 'dark');
  }, [settings.theme, handleChangeTheme]);

  const handleSaveMonthBudget = useCallback(
    async (amount: number) => {
      const saved = await expenseRepository.saveMonthlyBudget(selectedMonthKey, amount);
      setBudgets((prev) => {
        const exists = prev.some((b) => b.monthKey === saved.monthKey);
        return exists
          ? prev.map((b) => (b.monthKey === saved.monthKey ? saved : b))
          : [...prev, saved];
      });
      showToast('Monthly budget saved.');
    },
    [selectedMonthKey, showToast]
  );

  const handleSaveDefaultBudget = useCallback(async (amount: number) => {
    const updated = await expenseRepository.updateSettings({ defaultMonthlyBudget: amount });
    setSettings(updated);
  }, []);

  const handleExportCSV = useCallback(
    (scope: 'month' | 'all') => {
      const rows =
        scope === 'month'
          ? expenses.filter((e) => !e.deletedAt && getMonthKey(e.date) === selectedMonthKey)
          : expenses;
      const csv = serializeExpensesToCSV(rows);
      const suffix = scope === 'month' ? selectedMonthKey : 'all-time';
      triggerFileDownload(`doinondin-khoroch-expenses-${suffix}.csv`, csv, 'text/csv;charset=utf-8');
      showToast(`Exported ${rows.length} records to CSV.`);
    },
    [expenses, selectedMonthKey, showToast]
  );

  const handleDownloadBackup = useCallback(async () => {
    try {
      const payload = await expenseRepository.exportBackup();
      const dateStamp = toLocalDateKey();
      triggerFileDownload(
        `doinondin-khoroch-backup-${dateStamp}.json`,
        JSON.stringify(payload, null, 2),
        'application/json'
      );
      showToast(`Backup downloaded (${payload.expenses.length} expenses).`);
    } catch {
      showToast('Unable to export JSON backup.', 'error');
    }
  }, [showToast]);

  const handleRestoreBackup = useCallback(
    async (rawJson: string, mode: 'replace' | 'merge') => {
      const parsed = parseAndValidateBackup(rawJson);
      if (!parsed.ok) {
        return { ok: false, message: parsed.error };
      }

      try {
        const snapshot = await expenseRepository.restoreBackup(parsed.payload, mode);
        setExpenses(snapshot.expenses);
        setBudgets(snapshot.budgets);
        setSettings(snapshot.settings);
        applyThemeToDocument(snapshot.settings.theme);
        showToast(`Restored ${parsed.payload.expenses.length} expenses.`);
        return {
          ok: true,
          message: `Successfully restored ${parsed.payload.expenses.length} expenses (${mode} mode).`,
        };
      } catch {
        return {
          ok: false,
          message: 'IndexedDB transaction failed while restoring backup.',
        };
      }
    },
    [applyThemeToDocument, showToast]
  );

  const handleConfirmResetAll = useCallback(async () => {
    try {
      const snapshot = await expenseRepository.resetAllData();
      setExpenses(snapshot.expenses);
      setBudgets(snapshot.budgets);
      setConfirmResetOpen(false);
      showToast('All local expense records cleared.');
    } catch {
      showToast('Failed to clear local data.', 'error');
    }
  }, [showToast]);

  if (dbError) {
    return (
      <div className="min-h-dvh bg-[#F4F7F5] dark:bg-[#101312] text-[#111614] dark:text-[#F5F7F4] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#D93838]/12 dark:bg-[#FF6B6B]/15 text-[#D93838] dark:text-[#FF6B6B] mx-auto flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold">Offline Storage Unavailable</h1>
          <p className="text-sm text-[#56635C] dark:text-[#89938D]">{dbError}</p>
          <button
            type="button"
            onClick={() => void loadFromStorage()}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E6B40] dark:bg-[#B8F28B] text-white dark:text-[#101312] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry Opening Database</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#F4F7F5] dark:bg-[#101312] text-[#111614] dark:text-[#F5F7F4] flex flex-col lg:flex-row">
      {/* Tablet / Desktop Sidebar */}
      <SidebarNavigation
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        selectedMonthKey={selectedMonthKey}
        onShiftMonth={handleShiftMonth}
        theme={settings.theme}
        onToggleTheme={handleToggleTheme}
        onOpenAddExpense={() => handleOpenAddExpense()}
      />

      {/* Mobile Compact Header */}
      <MobileTopBar
        selectedMonthKey={selectedMonthKey}
        onShiftMonth={handleShiftMonth}
        theme={settings.theme}
        onToggleTheme={handleToggleTheme}
      />

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:py-8">
        {isLoading ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading Doinondin Khoroch data">
            <div className="h-9 w-52 rounded-xl bg-[#EBF1ED] dark:bg-[#1B211F] animate-pulse" />
            <div className="h-48 w-full rounded-2xl bg-[#EBF1ED] dark:bg-[#1B211F] animate-pulse" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 h-64 rounded-2xl bg-[#EBF1ED] dark:bg-[#1B211F] animate-pulse" />
              <div className="lg:col-span-5 h-64 rounded-2xl bg-[#EBF1ED] dark:bg-[#1B211F] animate-pulse" />
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewView
                expenses={expenses}
                selectedMonthKey={selectedMonthKey}
                monthlyBudget={currentMonthBudget}
                theme={settings.theme}
                onAddExpense={() => handleOpenAddExpense()}
                onEditExpense={handleEditExpense}
                onDeleteExpense={setPendingDeleteExpense}
                onNavigate={handleSelectTab}
              />
            )}

            {activeTab === 'calendar' && (
              <CalendarView
                expenses={expenses}
                selectedMonthKey={selectedMonthKey}
                selectedDate={selectedDate}
                onSelectDate={handleSelectDate}
                onShiftMonth={handleShiftMonth}
                onJumpToday={handleJumpToday}
                onAddExpenseForDate={(dateKey) => handleOpenAddExpense(dateKey)}
                onEditExpense={handleEditExpense}
                onDeleteExpense={setPendingDeleteExpense}
              />
            )}

            {activeTab === 'expenses' && (
              <ExpensesView
                expenses={expenses}
                selectedMonthKey={selectedMonthKey}
                onAddExpense={() => handleOpenAddExpense()}
                onEditExpense={handleEditExpense}
                onDeleteExpense={setPendingDeleteExpense}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsView
                expenses={expenses}
                selectedMonthKey={selectedMonthKey}
                monthlyBudget={currentMonthBudget}
                theme={settings.theme}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                selectedMonthKey={selectedMonthKey}
                currentMonthBudget={currentMonthBudget}
                defaultMonthlyBudget={settings.defaultMonthlyBudget}
                theme={settings.theme}
                totalRecordsCount={expenses.length}
                monthRecordsCount={monthRecordsCount}
                onSaveMonthBudget={handleSaveMonthBudget}
                onSaveDefaultBudget={handleSaveDefaultBudget}
                onChangeTheme={(next) => void handleChangeTheme(next)}
                onExportCSV={handleExportCSV}
                onDownloadBackup={handleDownloadBackup}
                onRestoreBackup={handleRestoreBackup}
                onRequestResetAll={() => setConfirmResetOpen(true)}
                onBack={() => setActiveTab(previousTab)}
                expenses={expenses}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Tab Bar + FAB */}
      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenAddExpense={() => handleOpenAddExpense()}
      />

      {/* Add / Edit Expense Modal */}
      <ExpenseModal
        isOpen={modalOpen}
        editingExpense={editingExpense}
        defaultDate={modalDefaultDate}
        onClose={() => {
          setModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
      />

      {/* Delete Expense Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(pendingDeleteExpense)}
        title="Delete Expense"
        description={
          pendingDeleteExpense
            ? `Remove "${pendingDeleteExpense.productName}" from your offline ledger? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={() => void handleConfirmDeleteExpense()}
        onCancel={() => setPendingDeleteExpense(null)}
      />

      {/* Clear All Data Confirmation */}
      <ConfirmDialog
        isOpen={confirmResetOpen}
        title="Clear All Expense Records"
        description="This permanently deletes all saved expenses and monthly budgets from this device's IndexedDB database. Make sure you have downloaded a JSON backup first."
        confirmLabel="Clear Everything"
        destructive
        onConfirm={() => void handleConfirmResetAll()}
        onCancel={() => setConfirmResetOpen(false)}
      />

      {/* First-Launch Local Data Storage Warning */}
      <StorageNoticeDialog
        isOpen={storageNoticeOpen}
        onAcknowledge={() => void handleDismissStorageNotice()}
        onOpenBackupSettings={() => {
          void handleDismissStorageNotice();
          handleSelectTab('settings');
        }}
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 -translate-x-1/2 bottom-[84px] lg:bottom-6 z-50 px-4 py-2.5 rounded-xl border shadow-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap ${
            toast.type === 'success'
              ? 'bg-[#101312] dark:bg-[#F5F7F4] text-[#F5F7F4] dark:text-[#101312] border-[#303A34] dark:border-[#D7E0DA]'
              : 'bg-[#D93838] text-white border-[#D93838]'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#B8F28B] dark:text-[#1E6B40] shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
