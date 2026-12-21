/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import {
  BudgetVsActualChart,
  CashFlowTrendChart,
  CategoryBreakdownChart,
  type BudgetComparisonDatum,
  type CashFlowDatum,
  type CategorySliceDatum,
} from './Charts';
import {
  formatCurrency,
  formatDisplayDate,
  formatMonthLabel,
  getRecentMonthKeys,
  shiftMonthKey,
  type BudgetCategory,
  type CurrencyCode,
  type TransactionRecord,
} from '../types/budget';

interface OverviewViewProps {
  monthKey: string;
  onChangeMonth: (monthKey: string) => void;
  categories: BudgetCategory[];
  transactions: TransactionRecord[];
  currency: CurrencyCode;
  sampleSeeded: boolean;
  seeding: boolean;
  onLoadSample: () => void;
  onAddTransaction: () => void;
  onEditTransaction: (tx: TransactionRecord) => void;
  onViewAllTransactions: () => void;
  onManageBudgets: () => void;
}

export function OverviewView({
  monthKey,
  onChangeMonth,
  categories,
  transactions,
  currency,
  sampleSeeded,
  seeding,
  onLoadSample,
  onAddTransaction,
  onEditTransaction,
  onViewAllTransactions,
  onManageBudgets,
}: OverviewViewProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const categoryMap = useMemo(() => {
    const map = new Map<string, BudgetCategory>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.monthKey === monthKey),
    [transactions, monthKey]
  );

  const prevMonthKey = useMemo(() => shiftMonthKey(monthKey, -1), [monthKey]);
  const prevMonthTransactions = useMemo(
    () => transactions.filter((t) => t.monthKey === prevMonthKey),
    [transactions, prevMonthKey]
  );

  const kpis = useMemo(() => {
    const income = monthTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const expenses = monthTransactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    const prevIncome = prevMonthTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const prevExpenses = prevMonthTransactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalBudget = categories
      .filter((c) => c.kind === 'expense' && c.monthlyLimit > 0)
      .reduce((sum, c) => sum + c.monthlyLimit, 0);

    const budgetedSpent = monthTransactions
      .filter((t) => {
        if (t.type !== 'expense') return false;
        const cat = categoryMap.get(t.categoryId);
        return cat && cat.monthlyLimit > 0;
      })
      .reduce((sum, t) => sum + t.amount, 0);

    return {
      income,
      expenses,
      net: income - expenses,
      prevIncome,
      prevExpenses,
      totalBudget,
      budgetRemaining: totalBudget - budgetedSpent,
      budgetPct: totalBudget > 0 ? Math.min(999, (budgetedSpent / totalBudget) * 100) : 0,
    };
  }, [monthTransactions, prevMonthTransactions, categories, categoryMap]);

  const cashFlowSeries: CashFlowDatum[] = useMemo(() => {
    const keys = getRecentMonthKeys(monthKey, 6);
    return keys.map((key) => {
      const items = transactions.filter((t) => t.monthKey === key);
      const income = items.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const expenses = items.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      return {
        monthKey: key,
        label: formatMonthLabel(key, 'short'),
        income: Math.round(income * 100) / 100,
        expenses: Math.round(expenses * 100) / 100,
        net: Math.round((income - expenses) * 100) / 100,
      };
    });
  }, [monthKey, transactions]);

  const categoryBreakdown: CategorySliceDatum[] = useMemo(() => {
    const totals = new Map<string, number>();
    monthTransactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        totals.set(t.categoryId, (totals.get(t.categoryId) || 0) + t.amount);
      });

    const totalExpenses = Array.from(totals.values()).reduce((s, v) => s + v, 0);
    if (totalExpenses === 0) return [];

    return Array.from(totals.entries())
      .map(([catId, value]) => {
        const cat = categoryMap.get(catId);
        return {
          id: catId,
          name: cat?.name || 'Uncategorized',
          value: Math.round(value * 100) / 100,
          color: cat?.color || '#64748b',
          percent: (value / totalExpenses) * 100,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [monthTransactions, categoryMap]);

  const budgetComparison: BudgetComparisonDatum[] = useMemo(() => {
    const spentByCat = new Map<string, number>();
    monthTransactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        spentByCat.set(t.categoryId, (spentByCat.get(t.categoryId) || 0) + t.amount);
      });

    return categories
      .filter((c) => c.kind === 'expense' && c.monthlyLimit > 0)
      .map((c) => ({
        id: c.id,
        name: c.name,
        budget: c.monthlyLimit,
        actual: Math.round((spentByCat.get(c.id) || 0) * 100) / 100,
        color: c.color,
      }))
      .sort((a, b) => b.actual - a.actual);
  }, [categories, monthTransactions]);

  const recentTransactions = useMemo(() => {
    const list = selectedCategoryId
      ? monthTransactions.filter((t) => t.categoryId === selectedCategoryId)
      : monthTransactions;
    return list.slice(0, 7);
  }, [monthTransactions, selectedCategoryId]);

  const deltaText = (current: number, previous: number, invert = false) => {
    if (previous === 0) return 'No prior month data';
    const pct = ((current - previous) / previous) * 100;
    const sign = pct > 0 ? '+' : '';
    const favorable = invert ? pct <= 0 : pct >= 0;
    return (
      <span className={favorable ? 'text-[#0f5c4d]' : 'text-[#be123c]'}>
        {sign}{pct.toFixed(1)}% vs {formatMonthLabel(prevMonthKey, 'short')}
      </span>
    );
  };

  if (categories.length === 0 && transactions.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg px-6 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold text-gray-900">
          Start tracking your budget
        </h1>
        <p className="mt-2 text-sm text-gray-600 max-w-md mx-auto leading-relaxed">
          Add your first income or expense entry, or load a small sample budget to explore the cash flow, spending, and budget-vs-actual charts.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onAddTransaction}
            className="px-4 py-2 text-sm font-medium text-white bg-[#0f5c4d] hover:bg-[#0b473b] rounded-md transition-colors cursor-pointer"
          >
            Add first transaction
          </button>
          {!sampleSeeded && (
            <button
              type="button"
              onClick={onLoadSample}
              disabled={seeding}
              className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 hover:bg-gray-50 disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              {seeding ? 'Loading sample...' : 'Load sample budget'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Workspace Toolbar: Month Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-gray-900 tracking-tight">
            {formatMonthLabel(monthKey, 'long')}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {monthTransactions.length} {monthTransactions.length === 1 ? 'transaction' : 'transactions'} recorded this month
          </p>
        </div>

        <div className="inline-flex items-center bg-white border border-gray-200 rounded-md">
          <button
            type="button"
            onClick={() => {
              setSelectedCategoryId(null);
              onChangeMonth(shiftMonthKey(monthKey, -1));
            }}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-l-md transition-colors cursor-pointer"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 text-sm font-medium text-gray-900 min-w-[140px] text-center select-none">
            {formatMonthLabel(monthKey, 'long')}
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedCategoryId(null);
              onChangeMonth(shiftMonthKey(monthKey, 1));
            }}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-r-md transition-colors cursor-pointer"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <section
        aria-label="Monthly summary"
        className="bg-white border border-gray-200 rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-gray-100"
      >
        <div className="px-6 py-5">
          <p className="text-xs text-gray-500">Total income</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-gray-900 mt-1.5">
            {formatCurrency(kpis.income, currency)}
          </p>
          <p className="text-xs text-gray-500 mt-1.5">{deltaText(kpis.income, kpis.prevIncome)}</p>
        </div>

        <div className="px-6 py-5">
          <p className="text-xs text-gray-500">Total expenses</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-gray-900 mt-1.5">
            {formatCurrency(kpis.expenses, currency)}
          </p>
          <p className="text-xs text-gray-500 mt-1.5">{deltaText(kpis.expenses, kpis.prevExpenses, true)}</p>
        </div>

        <div className="px-6 py-5">
          <p className="text-xs text-gray-500">Net cash flow</p>
          <p
            className={`font-mono text-2xl font-semibold tabular-nums mt-1.5 ${
              kpis.net >= 0 ? 'text-[#0f5c4d]' : 'text-[#be123c]'
            }`}
          >
            {kpis.net >= 0 ? '+' : ''}
            {formatCurrency(kpis.net, currency)}
          </p>
          <p className="text-xs text-gray-500 mt-1.5">
            {kpis.income > 0
              ? `${Math.round((kpis.net / kpis.income) * 100)}% savings rate`
              : 'Income minus expenses'}
          </p>
        </div>

        <div className="px-6 py-5">
          <p className="text-xs text-gray-500">Budget remaining</p>
          <p
            className={`font-mono text-2xl font-semibold tabular-nums mt-1.5 ${
              kpis.totalBudget > 0 && kpis.budgetRemaining < 0 ? 'text-[#be123c]' : 'text-gray-900'
            }`}
          >
            {kpis.totalBudget > 0 ? formatCurrency(kpis.budgetRemaining, currency) : '—'}
          </p>
          <p className="text-xs text-gray-500 mt-1.5">
            {kpis.totalBudget > 0
              ? `${Math.round(kpis.budgetPct)}% of ${formatCurrency(kpis.totalBudget, currency)} used`
              : 'Set category targets in Budgets'}
          </p>
        </div>
      </section>

      {/* Primary Charts Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-8 bg-white border border-gray-200 rounded-lg p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-gray-900">
                Cash flow trend
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">Six-month income, expenses, and net balance</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-gray-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#0f5c4d]" aria-hidden="true" />
                Income
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-slate-400" aria-hidden="true" />
                Expenses
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-gray-900" aria-hidden="true" />
                Net
              </span>
            </div>
          </div>
          <div className="flex-1 min-h-[290px]">
            <CashFlowTrendChart data={cashFlowSeries} currency={currency} height={290} />
          </div>
        </section>

        <section className="lg:col-span-4 bg-white border border-gray-200 rounded-lg p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-base font-semibold text-gray-900">
              Spending mix
            </h2>
            {selectedCategoryId && (
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className="text-xs font-medium text-[#0f5c4d] hover:underline cursor-pointer"
              >
                Clear filter
              </button>
            )}
          </div>
          <CategoryBreakdownChart
            data={categoryBreakdown}
            currency={currency}
            totalSpent={kpis.expenses}
            activeCategoryId={selectedCategoryId}
            onSelectCategory={setSelectedCategoryId}
          />
        </section>
      </div>

      {/* Secondary Row: Budget vs Actual & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-5 bg-white border border-gray-200 rounded-lg p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-gray-900">
                Budget vs actual
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">Gray shows target; color shows spend status</p>
            </div>
            <button
              type="button"
              onClick={onManageBudgets}
              className="text-xs font-medium text-[#0f5c4d] hover:underline whitespace-nowrap cursor-pointer"
            >
              Edit targets
            </button>
          </div>
          <BudgetVsActualChart data={budgetComparison} currency={currency} height={240} />
        </section>

        <section className="lg:col-span-7 bg-white border border-gray-200 rounded-lg flex flex-col overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-gray-900">
                {selectedCategoryId
                  ? `${categoryMap.get(selectedCategoryId)?.name || 'Category'} transactions`
                  : 'Recent transactions'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onViewAllTransactions}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0f5c4d] hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-10 text-sm text-gray-500">
              No transactions match this period.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-xs font-medium text-gray-500">
                    <th className="py-2.5 pl-6 pr-3 font-medium">Merchant</th>
                    <th className="py-2.5 px-3 font-medium">Category</th>
                    <th className="py-2.5 px-3 font-medium">Date</th>
                    <th className="py-2.5 pl-3 pr-6 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {recentTransactions.map((tx) => {
                    const cat = categoryMap.get(tx.categoryId);
                    return (
                      <tr
                        key={tx.id}
                        onClick={() => onEditTransaction(tx)}
                        className="hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        <td className="py-3 pl-6 pr-3">
                          <p className="font-medium text-gray-900 truncate max-w-[200px]">{tx.merchant}</p>
                        </td>
                        <td className="py-3 px-3 text-xs text-gray-600 whitespace-nowrap">
                          {cat?.name || 'Uncategorized'}
                        </td>
                        <td className="py-3 px-3 text-xs font-mono tabular-nums text-gray-500 whitespace-nowrap">
                          {formatDisplayDate(tx.date)}
                        </td>
                        <td
                          className={`py-3 pl-3 pr-6 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                            tx.type === 'income' ? 'text-[#0f5c4d]' : 'text-gray-900'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatCurrency(tx.amount, currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
