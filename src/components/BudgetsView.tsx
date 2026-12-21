/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { BudgetVsActualChart, type BudgetComparisonDatum } from './Charts';
import {
  formatCurrency,
  formatMonthLabel,
  shiftMonthKey,
  type BudgetCategory,
  type CurrencyCode,
  type TransactionRecord,
} from '../types/budget';

interface BudgetsViewProps {
  monthKey: string;
  onChangeMonth: (monthKey: string) => void;
  categories: BudgetCategory[];
  transactions: TransactionRecord[];
  currency: CurrencyCode;
  onNewCategory: () => void;
  onEditCategory: (category: BudgetCategory) => void;
}

export function BudgetsView({
  monthKey,
  onChangeMonth,
  categories,
  transactions,
  currency,
  onNewCategory,
  onEditCategory,
}: BudgetsViewProps) {
  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>();
    transactions
      .filter((t) => t.monthKey === monthKey && t.type === 'expense')
      .forEach((t) => {
        map.set(t.categoryId, (map.get(t.categoryId) || 0) + t.amount);
      });
    return map;
  }, [transactions, monthKey]);

  const incomeByCategory = useMemo(() => {
    const map = new Map<string, number>();
    transactions
      .filter((t) => t.monthKey === monthKey && t.type === 'income')
      .forEach((t) => {
        map.set(t.categoryId, (map.get(t.categoryId) || 0) + t.amount);
      });
    return map;
  }, [transactions, monthKey]);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.kind === 'expense'),
    [categories]
  );
  const incomeCategories = useMemo(
    () => categories.filter((c) => c.kind === 'income'),
    [categories]
  );

  const summary = useMemo(() => {
    const totalLimit = expenseCategories.reduce((s, c) => s + c.monthlyLimit, 0);
    const totalSpent = expenseCategories
      .filter((c) => c.monthlyLimit > 0)
      .reduce((s, c) => s + (spentByCategory.get(c.id) || 0), 0);
    const overCount = expenseCategories.filter(
      (c) => c.monthlyLimit > 0 && (spentByCategory.get(c.id) || 0) > c.monthlyLimit
    ).length;
    return { totalLimit, totalSpent, remaining: totalLimit - totalSpent, overCount };
  }, [expenseCategories, spentByCategory]);

  const chartData: BudgetComparisonDatum[] = useMemo(
    () =>
      expenseCategories
        .filter((c) => c.monthlyLimit > 0)
        .map((c) => ({
          id: c.id,
          name: c.name,
          budget: c.monthlyLimit,
          actual: Math.round((spentByCategory.get(c.id) || 0) * 100) / 100,
          color: c.color,
        }))
        .sort((a, b) => b.budget - a.budget),
    [expenseCategories, spentByCategory]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-gray-900 tracking-tight">
            Monthly budgets
          </h1>
          <p className="text-xs text-gray-500 mt-0.5 tabular-nums">
            {formatCurrency(summary.totalSpent, currency)} spent of{' '}
            {formatCurrency(summary.totalLimit, currency)} budgeted
            {summary.overCount > 0 ? ` · ${summary.overCount} over limit` : ''}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center bg-white border border-gray-200 rounded-md">
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(monthKey, -1))}
              className="p-2 text-gray-600 hover:text-gray-900 cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 text-xs font-medium text-gray-900 min-w-[116px] text-center">
              {formatMonthLabel(monthKey, 'long')}
            </span>
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(monthKey, 1))}
              className="p-2 text-gray-600 hover:text-gray-900 cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onNewCategory}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0f5c4d] hover:bg-[#0b473b] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New category</span>
          </button>
        </div>
      </div>

      {/* Budget vs Actual Chart */}
      {chartData.length > 0 && (
        <section className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="font-display text-base font-semibold text-gray-900 mb-1">
            Target vs actual spending
          </h2>
          <p className="text-xs text-gray-500 mb-4">
            Green is on track, amber is at or above 85%, crimson is over budget
          </p>
          <BudgetVsActualChart data={chartData} currency={currency} height={240} />
        </section>
      )}

      {/* Expense Categories Matrix */}
      <section className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-display text-base font-semibold text-gray-900">
            Expense categories
          </h2>
        </div>

        {expenseCategories.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-gray-500">
            No expense categories yet. Create one to start setting monthly targets.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs font-medium text-gray-500">
                  <th className="py-2.5 pl-6 pr-3">Category</th>
                  <th className="py-2.5 px-3">Progress</th>
                  <th className="py-2.5 px-3 text-right">Spent</th>
                  <th className="py-2.5 px-3 text-right">Budget</th>
                  <th className="py-2.5 pl-3 pr-6 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {expenseCategories.map((cat) => {
                  const spent = spentByCategory.get(cat.id) || 0;
                  const limit = cat.monthlyLimit;
                  const pct = limit > 0 ? Math.min(100, (spent / limit) * 100) : 0;
                  const status =
                    limit <= 0
                      ? 'Unbudgeted'
                      : spent > limit
                        ? 'Over budget'
                        : spent >= limit * 0.85
                          ? 'Near limit'
                          : 'On track';
                  const statusColor =
                    status === 'Over budget'
                      ? 'text-[#be123c]'
                      : status === 'Near limit'
                        ? 'text-[#b45309]'
                        : status === 'On track'
                          ? 'text-[#0f5c4d]'
                          : 'text-gray-500';
                  const barColor =
                    status === 'Over budget'
                      ? '#be123c'
                      : status === 'Near limit'
                        ? '#b45309'
                        : '#0f5c4d';

                  return (
                    <tr
                      key={cat.id}
                      onClick={() => onEditCategory(cat)}
                      className="hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 pl-6 pr-3">
                        <span className="inline-flex items-center gap-2.5 font-medium text-gray-900">
                          <span
                            className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                            style={{ backgroundColor: cat.color }}
                            aria-hidden="true"
                          />
                          {cat.name}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 min-w-[140px]">
                        {limit > 0 ? (
                          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${pct}%`, backgroundColor: barColor }}
                            />
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">No limit</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-gray-900 whitespace-nowrap">
                        {formatCurrency(spent, currency)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-gray-600 whitespace-nowrap">
                        {limit > 0 ? formatCurrency(limit, currency) : '—'}
                      </td>
                      <td className={`py-3.5 pl-3 pr-6 text-right text-xs font-medium whitespace-nowrap ${statusColor}`}>
                        {status}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Income Categories */}
      <section className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-display text-base font-semibold text-gray-900">
            Income categories
          </h2>
        </div>
        {incomeCategories.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-gray-500">
            No income categories yet.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {incomeCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onEditCategory(cat)}
                className="w-full px-6 py-3.5 flex items-center justify-between hover:bg-gray-50 transition-colors cursor-pointer text-sm"
              >
                <span className="inline-flex items-center gap-2.5 font-medium text-gray-900">
                  <span
                    className="w-2.5 h-2.5 rounded-[2px]"
                    style={{ backgroundColor: cat.color }}
                    aria-hidden="true"
                  />
                  {cat.name}
                </span>
                <span className="font-mono tabular-nums text-[#0f5c4d] font-medium">
                  +{formatCurrency(incomeByCategory.get(cat.id) || 0, currency)}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
