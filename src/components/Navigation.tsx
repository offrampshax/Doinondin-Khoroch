import {
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Moon,
  Plus,
  ReceiptText,
  Settings,
  Sun,
} from 'lucide-react';
import { NavigationTab, ThemeMode } from '../types/expense';
import { formatMonthLabel, formatShortMonthLabel } from '../utils/finance';
import { BrandMark } from './BrandMark';

interface NavigationProps {
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  selectedMonthKey: string;
  onShiftMonth: (delta: number) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenAddExpense: () => void;
}

const NAV_ITEMS: Array<{
  id: NavigationTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'expenses', label: 'Expenses', icon: ReceiptText },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function SidebarNavigation({
  activeTab,
  onSelectTab,
  selectedMonthKey,
  onShiftMonth,
  theme,
  onToggleTheme,
  onOpenAddExpense,
}: NavigationProps) {
  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#D7E0DA] dark:border-[#303A34] bg-white dark:bg-[#1B211F] min-h-dvh sticky top-0 h-dvh">
      {/* Brand Zone */}
      <div className="px-4 pt-6 pb-5 flex items-center gap-2.5">
        <BrandMark size="md" />
        <span className="text-[17px] font-bold tracking-tight text-[#111614] dark:text-[#F5F7F4] whitespace-nowrap">
          Doinondin Khoroch
        </span>
      </div>

      {/* Primary Add CTA */}
      <div className="px-4 pb-5">
        <button
          type="button"
          onClick={onOpenAddExpense}
          className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1E6B40] dark:bg-[#B8F28B] text-white dark:text-[#101312] font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-92 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Add Expense</span>
        </button>
      </div>

      {/* Main Nav Links */}
      <nav aria-label="Primary navigation" className="flex-1 px-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#EBF1ED] dark:bg-[#232B28] text-[#1E6B40] dark:text-[#B8F28B] font-semibold'
                  : 'text-[#56635C] dark:text-[#89938D] hover:bg-[#F4F7F5] dark:hover:bg-[#101312]/60 hover:text-[#111614] dark:hover:text-[#F5F7F4]'
              }`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Controls: Active Month & Theme */}
      <div className="p-4 border-t border-[#D7E0DA] dark:border-[#303A34] space-y-3">
        <div className="flex items-center justify-between gap-1 bg-[#F4F7F5] dark:bg-[#101312] rounded-xl p-1 border border-[#D7E0DA] dark:border-[#303A34]">
          <button
            type="button"
            onClick={() => onShiftMonth(-1)}
            aria-label="Previous month"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#56635C] dark:text-[#89938D] hover:text-[#111614] dark:hover:text-[#F5F7F4] hover:bg-white dark:hover:bg-[#1B211F] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-[#111614] dark:text-[#F5F7F4] truncate px-1 tabular-nums">
            {formatMonthLabel(selectedMonthKey)}
          </span>
          <button
            type="button"
            onClick={() => onShiftMonth(1)}
            aria-label="Next month"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#56635C] dark:text-[#89938D] hover:text-[#111614] dark:hover:text-[#F5F7F4] hover:bg-white dark:hover:bg-[#1B211F] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#D7E0DA] dark:border-[#303A34] text-xs font-medium text-[#56635C] dark:text-[#89938D] hover:text-[#111614] dark:hover:text-[#F5F7F4] hover:bg-[#F4F7F5] dark:hover:bg-[#101312]/50 flex items-center justify-between transition-colors cursor-pointer"
        >
          <span>{theme === 'dark' ? 'Midnight Mint' : 'Daylight Mint'}</span>
          {theme === 'dark' ? <Sun className="w-4 h-4 text-[#B8F28B]" /> : <Moon className="w-4 h-4 text-[#1E6B40]" />}
        </button>
      </div>
    </aside>
  );
}

export function MobileTopBar({
  selectedMonthKey,
  onShiftMonth,
  theme,
  onToggleTheme,
}: Pick<NavigationProps, 'selectedMonthKey' | 'onShiftMonth' | 'theme' | 'onToggleTheme'>) {
  return (
    <header className="lg:hidden sticky top-0 z-30 pt-safe bg-[#F4F7F5]/92 dark:bg-[#101312]/92 backdrop-blur-md border-b border-[#D7E0DA] dark:border-[#303A34]">
      <div className="h-[52px] px-3 sm:px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <BrandMark size="sm" />
          <span className="text-sm sm:text-base font-bold tracking-tight text-[#111614] dark:text-[#F5F7F4] truncate">
            Doinondin Khoroch
          </span>
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onShiftMonth(-1)}
            aria-label="Previous month"
            className="min-w-[36px] sm:min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#56635C] dark:text-[#89938D] hover:text-[#111614] dark:hover:text-[#F5F7F4] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-[#111614] dark:text-[#F5F7F4] whitespace-nowrap tabular-nums">
            {formatShortMonthLabel(selectedMonthKey)}
          </span>
          <button
            type="button"
            onClick={() => onShiftMonth(1)}
            aria-label="Next month"
            className="min-w-[36px] sm:min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#56635C] dark:text-[#89938D] hover:text-[#111614] dark:hover:text-[#F5F7F4] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="min-w-[36px] sm:min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#56635C] dark:text-[#89938D] hover:text-[#111614] dark:hover:text-[#F5F7F4] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[#B8F28B]" /> : <Moon className="w-4 h-4 text-[#1E6B40]" />}
          </button>
        </div>
      </div>
    </header>
  );
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  onOpenAddExpense,
}: Pick<NavigationProps, 'activeTab' | 'onSelectTab' | 'onOpenAddExpense'>) {
  return (
    <>
      {/* Mobile Floating Action Button (thumb zone) */}
      <button
        type="button"
        onClick={onOpenAddExpense}
        aria-label="Add Expense"
        className="lg:hidden fixed right-4 bottom-[76px] mb-safe z-40 w-14 h-14 rounded-2xl bg-[#1E6B40] dark:bg-[#B8F28B] text-white dark:text-[#101312] shadow-lg shadow-black/25 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>

      {/* Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 pb-safe bg-white/95 dark:bg-[#1B211F]/95 backdrop-blur-md border-t border-[#D7E0DA] dark:border-[#303A34]"
      >
        <div className="grid grid-cols-5 h-[60px] items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#1E6B40] dark:text-[#B8F28B]'
                    : 'text-[#56635C] dark:text-[#89938D]'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
                <span className="text-[11px] font-medium leading-none tracking-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
