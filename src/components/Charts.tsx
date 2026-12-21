/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  formatCompactCurrency,
  formatCurrency,
  type CurrencyCode,
} from '../types/budget';

export interface CashFlowDatum {
  monthKey: string;
  label: string;
  income: number;
  expenses: number;
  net: number;
}

export interface CategorySliceDatum {
  id: string;
  name: string;
  value: number;
  color: string;
  percent: number;
}

export interface BudgetComparisonDatum {
  id: string;
  name: string;
  budget: number;
  actual: number;
  color: string;
}

export interface GoalComparisonDatum {
  id: string;
  name: string;
  current: number;
  remaining: number;
  target: number;
  percent: number;
  color: string;
}

export function CashFlowTrendChart({
  data,
  currency,
  height = 290,
}: {
  data: CashFlowDatum[];
  currency: CurrencyCode;
  height?: number;
}) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }} barGap={4}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#6b7280', fontSize: 12, fontFamily: 'IBM Plex Mono, monospace' }}
            dy={8}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={60}
            tickFormatter={(val: number) => formatCompactCurrency(val, currency)}
            tick={{ fill: '#6b7280', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
          />
          <Tooltip
            cursor={{ fill: 'rgba(15, 92, 77, 0.04)' }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0].payload as CashFlowDatum;
              return (
                <div className="bg-white border border-gray-200 rounded-md px-3.5 py-2.5 shadow-sm text-xs">
                  <p className="font-display font-semibold text-gray-900 mb-2">{label}</p>
                  <div className="space-y-1 font-mono tabular-nums">
                    <div className="flex items-center justify-between gap-6">
                      <span className="text-gray-600 font-sans">Income</span>
                      <span className="font-medium text-[#0f5c4d]">{formatCurrency(row.income, currency)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-6">
                      <span className="text-gray-600 font-sans">Expenses</span>
                      <span className="font-medium text-[#be123c]">{formatCurrency(row.expenses, currency)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-6 pt-1 border-t border-gray-100">
                      <span className="text-gray-700 font-sans font-medium">Net flow</span>
                      <span className={`font-semibold ${row.net >= 0 ? 'text-gray-900' : 'text-[#be123c]'}`}>
                        {row.net >= 0 ? '+' : ''}
                        {formatCurrency(row.net, currency)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            }}
          />
          <Bar
            dataKey="income"
            name="Income"
            fill="#0f5c4d"
            radius={[3, 3, 0, 0]}
            maxBarSize={26}
          />
          <Bar
            dataKey="expenses"
            name="Expenses"
            fill="#94a3b8"
            radius={[3, 3, 0, 0]}
            maxBarSize={26}
          />
          <Line
            type="monotone"
            dataKey="net"
            name="Net"
            stroke="#111827"
            strokeWidth={2}
            dot={{ r: 3, fill: '#111827', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: '#0f5c4d', stroke: '#ffffff', strokeWidth: 2 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryBreakdownChart({
  data,
  currency,
  totalSpent,
  activeCategoryId,
  onSelectCategory,
}: {
  data: CategorySliceDatum[];
  currency: CurrencyCode;
  totalSpent: number;
  activeCategoryId: string | null;
  onSelectCategory?: (id: string | null) => void;
}) {
  if (data.length === 0) {
    return (
      <div className="h-[260px] flex items-center justify-center text-sm text-gray-500">
        No expenses recorded for this month.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="relative h-[200px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={62}
              outerRadius={88}
              paddingAngle={2}
              stroke="none"
              onClick={(_entry, index: number) => {
                if (!onSelectCategory) return;
                const clicked = data[index];
                if (!clicked) return;
                onSelectCategory(activeCategoryId === clicked.id ? null : clicked.id);
              }}
            >
              {data.map((entry) => {
                const isDimmed = activeCategoryId !== null && activeCategoryId !== entry.id;
                return (
                  <Cell
                    key={entry.id}
                    fill={entry.color}
                    opacity={isDimmed ? 0.3 : 1}
                    className={onSelectCategory ? 'cursor-pointer transition-opacity' : ''}
                  />
                );
              })}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const item = payload[0].payload as CategorySliceDatum;
                return (
                  <div className="bg-white border border-gray-200 rounded-md px-3 py-2 shadow-sm text-xs">
                    <p className="font-medium text-gray-900">{item.name}</p>
                    <p className="font-mono tabular-nums text-gray-700 mt-0.5">
                      {formatCurrency(item.value, currency)} · {item.percent.toFixed(1)}%
                    </p>
                  </div>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] text-gray-500">Total spent</span>
          <span className="font-mono text-base font-semibold tabular-nums text-gray-900 mt-0.5">
            {formatCompactCurrency(totalSpent, currency)}
          </span>
        </div>
      </div>

      <div className="divide-y divide-gray-100">
        {data.slice(0, 6).map((item) => {
          const isActive = activeCategoryId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectCategory?.(isActive ? null : item.id)}
              className={`w-full flex items-center justify-between py-2 text-left text-xs transition-colors ${
                onSelectCategory ? 'hover:bg-gray-50 cursor-pointer' : ''
              } ${isActive ? 'bg-[#eaf3f1] px-2 -mx-2 rounded' : ''}`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                <span className="text-gray-800 font-medium truncate">{item.name}</span>
              </span>
              <span className="font-mono tabular-nums text-gray-700 shrink-0 ml-3">
                {formatCurrency(item.value, currency)}
                <span className="text-gray-400 ml-2 w-10 inline-block text-right">
                  {Math.round(item.percent)}%
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function BudgetVsActualChart({
  data,
  currency,
  height = 280,
}: {
  data: BudgetComparisonDatum[];
  currency: CurrencyCode;
  height?: number;
}) {
  if (data.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center text-sm text-gray-500">
        Add expense categories with monthly targets to compare performance.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: Math.max(height, data.length * 46 + 40) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 8, right: 16, left: 8, bottom: 4 }}
          barGap={3}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
          <XAxis
            type="number"
            axisLine={false}
            tickLine={false}
            tickFormatter={(val: number) => formatCompactCurrency(val, currency)}
            tick={{ fill: '#6b7280', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
          />
          <YAxis
            type="category"
            dataKey="name"
            axisLine={false}
            tickLine={false}
            width={112}
            tick={{ fill: '#374151', fontSize: 12, fontFamily: 'DM Sans, sans-serif' }}
          />
          <Tooltip
            cursor={{ fill: 'rgba(15, 92, 77, 0.04)' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0].payload as BudgetComparisonDatum;
              const diff = row.budget - row.actual;
              return (
                <div className="bg-white border border-gray-200 rounded-md px-3.5 py-2.5 shadow-sm text-xs">
                  <p className="font-display font-semibold text-gray-900 mb-1.5">{row.name}</p>
                  <div className="space-y-1 font-mono tabular-nums">
                    <div className="flex justify-between gap-6">
                      <span className="font-sans text-gray-600">Budget</span>
                      <span className="text-gray-800">{formatCurrency(row.budget, currency)}</span>
                    </div>
                    <div className="flex justify-between gap-6">
                      <span className="font-sans text-gray-600">Actual</span>
                      <span className={row.actual > row.budget ? 'text-[#be123c] font-medium' : 'text-[#0f5c4d] font-medium'}>
                        {formatCurrency(row.actual, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-6 pt-1 border-t border-gray-100">
                      <span className="font-sans text-gray-700">{diff >= 0 ? 'Remaining' : 'Over by'}</span>
                      <span className={diff >= 0 ? 'text-gray-900 font-semibold' : 'text-[#be123c] font-semibold'}>
                        {formatCurrency(Math.abs(diff), currency)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            }}
          />
          <Bar dataKey="budget" name="Budget" fill="#e2e8f0" radius={[0, 3, 3, 0]} maxBarSize={14} />
          <Bar dataKey="actual" name="Actual" radius={[0, 3, 3, 0]} maxBarSize={14}>
            {data.map((entry) => (
              <Cell
                key={entry.id}
                fill={
                  entry.budget > 0 && entry.actual > entry.budget
                    ? '#be123c'
                    : entry.budget > 0 && entry.actual >= entry.budget * 0.85
                      ? '#b45309'
                      : '#0f5c4d'
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function GoalProgressChart({
  data,
  currency,
}: {
  data: GoalComparisonDatum[];
  currency: CurrencyCode;
}) {
  if (data.length === 0) return null;

  return (
    <div style={{ width: '100%', height: Math.max(200, data.length * 52 + 40) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 8, right: 20, left: 8, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
          <XAxis
            type="number"
            axisLine={false}
            tickLine={false}
            tickFormatter={(val: number) => formatCompactCurrency(val, currency)}
            tick={{ fill: '#6b7280', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
          />
          <YAxis
            type="category"
            dataKey="name"
            axisLine={false}
            tickLine={false}
            width={130}
            tick={{ fill: '#374151', fontSize: 12, fontFamily: 'DM Sans, sans-serif' }}
          />
          <Tooltip
            cursor={{ fill: 'rgba(15, 92, 77, 0.04)' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0].payload as GoalComparisonDatum;
              return (
                <div className="bg-white border border-gray-200 rounded-md px-3.5 py-2.5 shadow-sm text-xs">
                  <p className="font-display font-semibold text-gray-900 mb-1.5">{row.name}</p>
                  <div className="space-y-1 font-mono tabular-nums">
                    <div className="flex justify-between gap-6">
                      <span className="font-sans text-gray-600">Saved</span>
                      <span className="text-[#0f5c4d] font-medium">{formatCurrency(row.current, currency)}</span>
                    </div>
                    <div className="flex justify-between gap-6">
                      <span className="font-sans text-gray-600">Target</span>
                      <span className="text-gray-900">{formatCurrency(row.target, currency)}</span>
                    </div>
                    <div className="flex justify-between gap-6 pt-1 border-t border-gray-100">
                      <span className="font-sans text-gray-600">Funded</span>
                      <span className="font-semibold text-gray-900">{row.percent.toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
              );
            }}
          />
          <Bar dataKey="current" stackId="a" name="Saved" radius={[3, 0, 0, 3]} maxBarSize={20}>
            {data.map((entry) => (
              <Cell key={entry.id} fill={entry.color} />
            ))}
          </Bar>
          <Bar dataKey="remaining" stackId="a" name="Remaining" fill="#e5e7eb" radius={[0, 3, 3, 0]} maxBarSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
