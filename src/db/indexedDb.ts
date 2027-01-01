import {
  AppSettings,
  BackupPayload,
  Expense,
  ExpenseDraft,
  MonthlyBudget,
  ThemeMode,
} from '../types/expense';
import {
  BACKUP_SCHEMA_VERSION,
  calculateLineTotal,
  toLocalDateKey,
} from '../utils/finance';

const DB_NAME = 'DoinondinKhorochDB';
const DB_VERSION = 1;

const STORE_EXPENSES = 'expenses';
const STORE_BUDGETS = 'budgets';
const STORE_SETTINGS = 'settings';
const STORE_META = 'meta';

let dbInstancePromise: Promise<IDBDatabase> | null = null;

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Opens DoinondinKhorochDB with non-destructive version upgrades so existing
 * user records are never wiped across future Android app releases.
 */
function openDatabase(): Promise<IDBDatabase> {
  if (dbInstancePromise) {
    return dbInstancePromise;
  }

  dbInstancePromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_EXPENSES)) {
        const expStore = db.createObjectStore(STORE_EXPENSES, { keyPath: 'id' });
        expStore.createIndex('by_date', 'date', { unique: false });
        expStore.createIndex('by_category', 'category', { unique: false });
        expStore.createIndex('by_syncStatus', 'syncStatus', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORE_BUDGETS)) {
        db.createObjectStore(STORE_BUDGETS, { keyPath: 'monthKey' });
      }

      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
      }

      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbInstancePromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbInstancePromise = null;
      reject(request.error ?? new Error('Failed to open Doinondin Khoroch IndexedDB database.'));
    };

    request.onblocked = () => {
      reject(new Error('Database upgrade blocked by another open instance.'));
    };
  });

  return dbInstancePromise;
}

function runTransaction<T>(
  storeNames: string[],
  mode: IDBTransactionMode,
  operation: (tx: IDBTransaction) => Promise<T> | T
): Promise<T> {
  return openDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeNames, mode);
        let resultValue: T;

        tx.oncomplete = () => resolve(resultValue);
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed.'));
        tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted.'));

        Promise.resolve(operation(tx))
          .then((val) => {
            resultValue = val;
          })
          .catch((err) => {
            try {
              tx.abort();
            } catch {
              // ignore abort error
            }
            reject(err);
          });
      })
  );
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed.'));
  });
}

export interface StorageSnapshot {
  expenses: Expense[];
  budgets: MonthlyBudget[];
  settings: AppSettings;
}

export const expenseRepository = {
  async initialize(): Promise<StorageSnapshot> {
    // Request persistent storage on supported Chromium/Android WebViews
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      navigator.storage.persist().catch(() => {
        // Non-fatal if browser denies persistent storage hint
      });
    }

    const nowIso = new Date().toISOString();
    const currentMonthKey = toLocalDateKey().slice(0, 7);

    return runTransaction(
      [STORE_EXPENSES, STORE_BUDGETS, STORE_SETTINGS, STORE_META],
      'readwrite',
      async (tx) => {
        const metaStore = tx.objectStore(STORE_META);
        const expStore = tx.objectStore(STORE_EXPENSES);
        const budgetStore = tx.objectStore(STORE_BUDGETS);
        const settingsStore = tx.objectStore(STORE_SETTINGS);

        const seededFlag = await requestToPromise(metaStore.get('initialized'));
        let settings = (await requestToPromise(
          settingsStore.get('app_settings')
        )) as AppSettings | undefined;

        if (!settings) {
          let initialTheme: ThemeMode = 'dark';
          try {
            const saved = localStorage.getItem('doinondin_khoroch_theme');
            if (saved === 'light') initialTheme = 'light';
          } catch {
            // ignore
          }
          settings = {
            key: 'app_settings',
            theme: initialTheme,
            defaultMonthlyBudget: 35000,
            currency: 'BDT',
            deviceId: generateId('dev'),
            storageNoticeDismissed: false,
            updatedAt: nowIso,
          };
          await requestToPromise(settingsStore.put(settings));
        }

        if (!seededFlag) {
          const existingBudget = await requestToPromise(budgetStore.get(currentMonthKey));
          if (!existingBudget) {
            const defaultBudget: MonthlyBudget = {
              monthKey: currentMonthKey,
              limitAmount: settings.defaultMonthlyBudget,
              updatedAt: nowIso,
              syncStatus: 'local',
            };
            await requestToPromise(budgetStore.put(defaultBudget));
          }

          await requestToPromise(
            metaStore.put({ key: 'initialized', version: DB_VERSION, createdAt: nowIso })
          );
        }

        // Remove untouched preview demo records once while preserving any user-added or edited entries
        const demoPurgedFlag = await requestToPromise(metaStore.get('demo_seeds_purged_v1'));
        if (!demoPurgedFlag) {
          const existingExpenses = (await requestToPromise(expStore.getAll())) as Expense[];
          for (const exp of existingExpenses) {
            if (exp.id.startsWith('seed_exp_') && exp.syncStatus === 'local') {
              await requestToPromise(expStore.delete(exp.id));
            }
          }
          await requestToPromise(
            metaStore.put({ key: 'demo_seeds_purged_v1', purgedAt: nowIso })
          );
        }

        const [expenses, budgets] = await Promise.all([
          requestToPromise(expStore.getAll()) as Promise<Expense[]>,
          requestToPromise(budgetStore.getAll()) as Promise<MonthlyBudget[]>,
        ]);

        return {
          expenses: expenses.filter((e) => !e.deletedAt),
          budgets,
          settings,
        };
      }
    );
  },

  async saveExpense(draft: ExpenseDraft): Promise<Expense> {
    const nowIso = new Date().toISOString();
    const totalAmount = calculateLineTotal(draft.quantity, draft.unitPrice);

    return runTransaction([STORE_EXPENSES], 'readwrite', async (tx) => {
      const store = tx.objectStore(STORE_EXPENSES);
      const existing = draft.id
        ? ((await requestToPromise(store.get(draft.id))) as Expense | undefined)
        : undefined;

      const record: Expense = {
        id: existing?.id ?? draft.id ?? generateId('exp'),
        productName: draft.productName.trim(),
        category: draft.category,
        quantity: draft.quantity,
        unitPrice: draft.unitPrice,
        totalAmount,
        date: draft.date,
        note: draft.note?.trim() ?? '',
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
        syncStatus: 'pending',
        deletedAt: null,
      };

      await requestToPromise(store.put(record));
      return record;
    });
  },

  async deleteExpense(id: string): Promise<void> {
    return runTransaction([STORE_EXPENSES], 'readwrite', async (tx) => {
      const store = tx.objectStore(STORE_EXPENSES);
      await requestToPromise(store.delete(id));
    });
  },

  async saveMonthlyBudget(monthKey: string, limitAmount: number): Promise<MonthlyBudget> {
    const record: MonthlyBudget = {
      monthKey,
      limitAmount: Math.max(0, Math.round(limitAmount * 100) / 100),
      updatedAt: new Date().toISOString(),
      syncStatus: 'pending',
    };

    return runTransaction([STORE_BUDGETS], 'readwrite', async (tx) => {
      const store = tx.objectStore(STORE_BUDGETS);
      await requestToPromise(store.put(record));
      return record;
    });
  },

  async updateSettings(patch: Partial<Omit<AppSettings, 'key'>>): Promise<AppSettings> {
    return runTransaction([STORE_SETTINGS], 'readwrite', async (tx) => {
      const store = tx.objectStore(STORE_SETTINGS);
      const current = (await requestToPromise(
        store.get('app_settings')
      )) as AppSettings | undefined;

      const next: AppSettings = {
        key: 'app_settings',
        theme: patch.theme ?? current?.theme ?? 'dark',
        defaultMonthlyBudget:
          patch.defaultMonthlyBudget ?? current?.defaultMonthlyBudget ?? 35000,
        currency: 'BDT',
        deviceId: current?.deviceId ?? generateId('dev'),
        storageNoticeDismissed:
          patch.storageNoticeDismissed ?? current?.storageNoticeDismissed ?? false,
        updatedAt: new Date().toISOString(),
      };

      await requestToPromise(store.put(next));
      return next;
    });
  },

  async exportBackup(): Promise<BackupPayload> {
    return runTransaction([STORE_EXPENSES, STORE_BUDGETS, STORE_SETTINGS], 'readonly', async (tx) => {
      const [expenses, budgets, settings] = await Promise.all([
        requestToPromise(tx.objectStore(STORE_EXPENSES).getAll()) as Promise<Expense[]>,
        requestToPromise(tx.objectStore(STORE_BUDGETS).getAll()) as Promise<MonthlyBudget[]>,
        requestToPromise(tx.objectStore(STORE_SETTINGS).get('app_settings')) as Promise<
          AppSettings | undefined
        >,
      ]);

      return {
        schemaVersion: BACKUP_SCHEMA_VERSION,
        app: 'Doinondin Khoroch',
        currency: 'BDT',
        exportedAt: new Date().toISOString(),
        expenses: expenses.filter((e) => !e.deletedAt),
        budgets,
        settings: settings
          ? {
              theme: settings.theme,
              defaultMonthlyBudget: settings.defaultMonthlyBudget,
              currency: 'BDT',
            }
          : {},
      };
    });
  },

  /**
   * Restores a validated BackupPayload inside a single atomic IndexedDB transaction.
   * Supports either merging with existing records or replacing them cleanly.
   */
  async restoreBackup(
    payload: BackupPayload,
    mode: 'merge' | 'replace' = 'replace'
  ): Promise<StorageSnapshot> {
    return runTransaction(
      [STORE_EXPENSES, STORE_BUDGETS, STORE_SETTINGS],
      'readwrite',
      async (tx) => {
        const expStore = tx.objectStore(STORE_EXPENSES);
        const budgetStore = tx.objectStore(STORE_BUDGETS);
        const settingsStore = tx.objectStore(STORE_SETTINGS);

        if (mode === 'replace') {
          await requestToPromise(expStore.clear());
          await requestToPromise(budgetStore.clear());
        }

        for (const expense of payload.expenses) {
          await requestToPromise(expStore.put(expense));
        }

        for (const budget of payload.budgets) {
          await requestToPromise(budgetStore.put(budget));
        }

        const currentSettings = (await requestToPromise(
          settingsStore.get('app_settings')
        )) as AppSettings | undefined;

        const mergedSettings: AppSettings = {
          key: 'app_settings',
          theme: payload.settings.theme ?? currentSettings?.theme ?? 'dark',
          defaultMonthlyBudget:
            payload.settings.defaultMonthlyBudget ??
            currentSettings?.defaultMonthlyBudget ??
            35000,
          currency: 'BDT',
          deviceId: currentSettings?.deviceId ?? generateId('dev'),
          storageNoticeDismissed: currentSettings?.storageNoticeDismissed ?? true,
          updatedAt: new Date().toISOString(),
        };
        await requestToPromise(settingsStore.put(mergedSettings));

        const [expenses, budgets] = await Promise.all([
          requestToPromise(expStore.getAll()) as Promise<Expense[]>,
          requestToPromise(budgetStore.getAll()) as Promise<MonthlyBudget[]>,
        ]);

        return {
          expenses: expenses.filter((e) => !e.deletedAt),
          budgets,
          settings: mergedSettings,
        };
      }
    );
  },

  async resetAllData(): Promise<StorageSnapshot> {
    return runTransaction([STORE_EXPENSES, STORE_BUDGETS, STORE_SETTINGS], 'readwrite', async (tx) => {
      const expStore = tx.objectStore(STORE_EXPENSES);
      const budgetStore = tx.objectStore(STORE_BUDGETS);
      const settingsStore = tx.objectStore(STORE_SETTINGS);

      await requestToPromise(expStore.clear());
      await requestToPromise(budgetStore.clear());

      const settings = (await requestToPromise(
        settingsStore.get('app_settings')
      )) as AppSettings;

      return {
        expenses: [],
        budgets: [],
        settings,
      };
    });
  },
};
