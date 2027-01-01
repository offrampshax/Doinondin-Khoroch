import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CATEGORY_COLORS,
  CATEGORY_COLORS_LIGHT,
  Expense,
  ThemeMode,
} from '../types/expense';
import {
  computeCategoryBreakdown,
  computeDailySeries,
  computeMonthlyStats,
  computeSixMonthTrend,
  formatBDT,
  formatCompactBDT,
  formatMonthLabel,
} from '../utils/finance';

interface ReportsViewProps {
  expenses: Expense[];
  selectedMonthKey: string;
  monthlyBudget: number;
  theme: ThemeMode;
}

export function ReportsView({
  expenses,
  selectedMonthKey,
  monthlyBudget,
  theme,
}: ReportsViewProps) {
  const stats = useMemo(
    () => computeMonthlyStats(expenses, selectedMonthKey, monthlyBudget),
    [expenses, selectedMonthKey, monthlyBudget]
  );
  const dailySeries = useMemo(
    () => computeDailySeries(expenses, selectedMonthKey),
    [expenses, selectedMonthKey]
  );
  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(expenses, selectedMonthKey),
    [expenses, selectedMonthKey]
  );
  const sixMonthTrend = useMemo(
    () => computeSixMonthTrend(expenses, selectedMonthKey),
    [expenses, selectedMonthKey]
  );

  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#303A34' : '#DCE3DE';
  const axisTick = isDark ? '#89938D' : '#56635C';
  const primaryFill = isDark ? '#B8F28B' : '#1E6B40';
  const tooltipBg = isDark ? '#101312' : '#FFFFFF';
  const tooltipBorder = isDark ? '#303A34' : '#D7E0DA';
  const tooltipText = isDark ? '#F5F7F4' : '#111614';
  const colorMap = isDark ? CATEGORY_COLORS : CATEGORY_COLORS_LIGHT;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#56635C] dark:text-[#89938D]">
            Financial Analytics · {formatMonthLabel(selectedMonthKey)}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111614] dark:text-[#F5F7F4] mt-1">
            Monthly Reports
          </h1>
        </div>
        <div className="text-right">
          <p className="text-xs text-[#56635C] dark:text-[#89938D]">Month Total</p>
          <p className="text-xl font-bold text-[#1E6B40] dark:text-[#B8F28B] tabular-nums">
            {formatBDT(stats.totalSpent)}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Spending Bar Chart */}
        <section
          aria-label="Daily spending chart"
          className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] p-5 sm:p-6"
        >
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#111614] dark:text-[#F5F7F4]">
              Daily Spending Pattern
            </h2>
            <p className="text-xs text-[#56635C] dark:text-[#89938D] mt-0.5">
              Day-by-day BDT outlay across {formatMonthLabel(selectedMonthKey)}
            </p>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisTick, fontSize: 11 }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tickFormatter={(val) => formatCompactBDT(Number(val))}
                  tick={{ fill: axisTick, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(184,242,139,0.08)' : 'rgba(30,107,64,0.08)' }}
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: 12,
                    color: tooltipText,
                    fontSize: 12,
                  }}
                  formatter={(value: unknown) => [formatBDT(Number(value ?? 0)), 'Spent']}
                  labelFormatter={(day) => `Day ${day}`}
                />
                <Bar dataKey="total" fill={primaryFill} radius={[6, 6, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Category Breakdown Donut */}
        <section
          aria-label="Category share chart"
          className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] p-5 sm:p-6 flex flex-col"
        >
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#111614] dark:text-[#F5F7F4]">
              Category Distribution
            </h2>
            <p className="text-xs text-[#56635C] dark:text-[#89938D] mt-0.5">
              Proportion of spending per expense category
            </p>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-12 text-sm text-[#56635C] dark:text-[#89938D]">
              No expenses recorded for this month yet.
            </div>
          ) : (
            <>
              <div className="h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="total"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={84}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.category} fill={colorMap[entry.category]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: tooltipBg,
                        borderColor: tooltipBorder,
                        borderRadius: 12,
                        color: tooltipText,
                        fontSize: 12,
                      }}
                      formatter={(value: unknown) => [formatBDT(Number(value ?? 0)), 'Total']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                {categoryBreakdown.slice(0, 6).map((item) => (
                  <div key={item.category} className="flex items-center justify-between gap-2 min-w-0">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: colorMap[item.category] }}
                      />
                      <span className="text-[#111614] dark:text-[#F5F7F4] truncate">
                        {item.category}
                      </span>
                    </span>
                    <span className="text-[#56635C] dark:text-[#89938D] tabular-nums shrink-0">
                      {item.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* 6-Month Spending Trend */}
        <section
          aria-label="Six month spending trend"
          className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] p-5 sm:p-6"
        >
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#111614] dark:text-[#F5F7F4]">
              6-Month Spending Trend
            </h2>
            <p className="text-xs text-[#56635C] dark:text-[#89938D] mt-0.5">
              Compare monthly BDT totals leading up to {formatMonthLabel(selectedMonthKey)}
            </p>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sixMonthTrend} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="takaMintFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={primaryFill} stopOpacity={0.32} />
                    <stop offset="95%" stopColor={primaryFill} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisTick, fontSize: 12 }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(val) => formatCompactBDT(Number(val))}
                  tick={{ fill: axisTick, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: 12,
                    color: tooltipText,
                    fontSize: 12,
                  }}
                  formatter={(value: unknown) => [formatBDT(Number(value ?? 0)), 'Total Spent']}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke={primaryFill}
                  strokeWidth={2.5}
                  fill="url(#takaMintFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Ranked Category Ledger Table */}
        <section
          aria-label="Category summary table"
          className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#1B211F] border border-[#D7E0DA] dark:border-[#303A34] p-5 sm:p-6"
        >
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#111614] dark:text-[#F5F7F4]">
              Category Breakdown
            </h2>
            <p className="text-xs text-[#56635C] dark:text-[#89938D] mt-0.5">
              Ranked by total BDT outlay
            </p>
          </div>

          {categoryBreakdown.length === 0 ? (
            <p className="text-sm text-[#56635C] dark:text-[#89938D] py-8 text-center">
              No category totals to display.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#D7E0DA] dark:border-[#303A34] text-xs font-medium text-[#56635C] dark:text-[#89938D]">
                    <th className="py-2 pr-2 font-medium">Category</th>
                    <th className="py-2 px-2 font-medium text-right">Items</th>
                    <th className="py-2 pl-2 font-medium text-right">Total (BDT)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D7E0DA] dark:divide-[#303A34] text-sm">
                  {categoryBreakdown.map((item) => (
                    <tr key={item.category}>
                      <td className="py-2.5 pr-2 font-medium text-[#111614] dark:text-[#F5F7F4]">
                        {item.category}
                      </td>
                      <td className="py-2.5 px-2 text-right text-[#56635C] dark:text-[#89938D] tabular-nums">
                        {item.count}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-semibold text-[#111614] dark:text-[#F5F7F4] tabular-nums">
                        {formatBDT(item.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
