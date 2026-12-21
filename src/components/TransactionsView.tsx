/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import {
  exportTransactionsToCsv,
  formatCurrency,
  formatDisplayDate,
  formatMonthLabel,
  type BudgetCategory,
  type CurrencyCode,
  type TransactionKind,
  type TransactionRecord,
} from '../types/budget';

interface TransactionsViewProps {
  transactions: TransactionRecord[];
  categories: BudgetCategory[];
  currency: CurrencyCode;
  onEditTransaction: (tx: TransactionRecord) => void;
  onAddTransaction: () => void;
}

type SortKey = 'date' | 'merchant' | 'amount';

export function TransactionsView({
  transactions,
  categories,
  currency,
  onEditTransaction,
  onAddTransaction,
}: TransactionsViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionKind>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const categoryMap = useMemo(() => {
    const map = new Map<string, BudgetCategory>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach((t) => set.add(t.monthKey));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) return false;
      if (monthFilter !== 'all' && tx.monthKey !== monthFilter) return false;
      if (term) {
        const catName = (categoryMap.get(tx.categoryId)?.name || '').toLowerCase();
        const hay = `${tx.merchant} ${tx.note} ${tx.account} ${catName}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'date') cmp = a.date.localeCompare(b.date);
      if (sortKey === 'merchant') cmp = a.merchant.localeCompare(b.merchant);
      if (sortKey === 'amount') {
        const av = a.type === 'expense' ? -a.amount : a.amount;
        const bv = b.type === 'expense' ? -b.amount : b.amount;
        cmp = av - bv;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [transactions, typeFilter, categoryFilter, monthFilter, search, sortKey, sortDir, categoryMap]);

  const totals = useMemo(() => {
    const income = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { income, expenses, net: income - expenses };
  }, [filtered]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'merchant' ? 'asc' : 'desc');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-gray-900 tracking-tight">
            Transactions
          </h1>
          <p className="text-xs text-gray-500 mt-0.5 tabular-nums">
            {filtered.length} entries · Income {formatCurrency(totals.income, currency)} · Expenses{' '}
            {formatCurrency(totals.expenses, currency)} · Net {totals.net >= 0 ? '+' : ''}
            {formatCurrency(totals.net, currency)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => exportTransactionsToCsv(filtered, categoryMap, currency)}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search merchant, category, or note"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-md focus:border-[#0f5c4d] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-md" role="group" aria-label="Filter by type">
          {(['all', 'expense', 'income'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                typeFilter === t ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {t === 'all' ? 'All' : t === 'expense' ? 'Expenses' : 'Income'}
            </button>
          ))}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="px-3 py-2 text-xs font-medium bg-white border border-gray-200 rounded-md text-gray-700 focus:border-[#0f5c4d] focus:outline-none"
        >
          <option value="all">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          aria-label="Filter by month"
          className="px-3 py-2 text-xs font-medium bg-white border border-gray-200 rounded-md text-gray-700 focus:border-[#0f5c4d] focus:outline-none"
        >
          <option value="all">All months</option>
          {monthOptions.map((m) => (
            <option key={m} value={m}>
              {formatMonthLabel(m, 'long')}
            </option>
          ))}
        </select>
      </div>

      {/* Data Table */}
      <section className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-gray-900">
              {transactions.length === 0 ? 'No transactions yet' : 'No matching transactions'}
            </p>
            <p className="text-xs text-gray-500 mt-1 mb-5">
              {transactions.length === 0
                ? 'Log your first expense or income entry to populate the ledger.'
                : 'Try adjusting your search query or filters.'}
            </p>
            {transactions.length === 0 && (
              <button
                type="button"
                onClick={onAddTransaction}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0f5c4d] hover:bg-[#0b473b] rounded-md cursor-pointer"
              >
                Add transaction
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/70 text-left text-xs font-medium text-gray-500">
                  <th className="py-3 pl-6 pr-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('date')}
                      className="hover:text-gray-900 cursor-pointer"
                    >
                      Date {sortKey === 'date' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </button>
                  </th>
                  <th className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('merchant')}
                      className="hover:text-gray-900 cursor-pointer"
                    >
                      Merchant {sortKey === 'merchant' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </button>
                  </th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Account</th>
                  <th className="py-3 pl-3 pr-6 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('amount')}
                      className="hover:text-gray-900 cursor-pointer"
                    >
                      Amount {sortKey === 'amount' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((tx) => {
                  const cat = categoryMap.get(tx.categoryId);
                  return (
                    <tr
                      key={tx.id}
                      onClick={() => onEditTransaction(tx)}
                      className="hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 pl-6 pr-3 text-xs font-mono tabular-nums text-gray-500 whitespace-nowrap">
                        {formatDisplayDate(tx.date)}
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-medium text-gray-900">{tx.merchant}</p>
                        {tx.note && (
                          <p className="text-xs text-gray-500 truncate max-w-[260px]">{tx.note}</p>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-gray-600 whitespace-nowrap">
                        {cat?.name || 'Uncategorized'}
                      </td>
                      <td className="py-3 px-3 text-xs text-gray-500 whitespace-nowrap">
                        {tx.account}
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
  );
}
