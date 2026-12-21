/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ArrowRight } from 'lucide-react';
import {
  CashFlowTrendChart,
  CategoryBreakdownChart,
  type CashFlowDatum,
  type CategorySliceDatum,
} from './Charts';

const PREVIEW_CASH_FLOW: CashFlowDatum[] = [
  { monthKey: '2026-07', label: 'Jul', income: 5400, expenses: 3820, net: 1580 },
  { monthKey: '2026-08', label: 'Aug', income: 5400, expenses: 4110, net: 1290 },
  { monthKey: '2026-09', label: 'Sep', income: 5650, expenses: 3690, net: 1960 },
  { monthKey: '2026-10', label: 'Oct', income: 5400, expenses: 3940, net: 1460 },
  { monthKey: '2026-11', label: 'Nov', income: 5900, expenses: 4280, net: 1620 },
  { monthKey: '2026-12', label: 'Dec', income: 5400, expenses: 3560, net: 1840 },
];

const PREVIEW_CATEGORIES: CategorySliceDatum[] = [
  { id: 'h', name: 'Housing', value: 1650, color: '#334155', percent: 46.3 },
  { id: 'g', name: 'Groceries', value: 610, color: '#0F5C4D', percent: 17.1 },
  { id: 'd', name: 'Dining & Leisure', value: 490, color: '#B45309', percent: 13.8 },
  { id: 'u', name: 'Utilities', value: 320, color: '#0E7490', percent: 9.0 },
  { id: 't', name: 'Transport', value: 490, color: '#6D28D9', percent: 13.8 },
];

interface AuthLandingProps {
  onSignIn: () => void;
  signingIn: boolean;
  error: string | null;
}

export function AuthLanding({ onSignIn, signingIn, error }: AuthLandingProps) {
  return (
    <div className="min-h-screen bg-[#f7f8f9] text-gray-900 flex flex-col">
      <header className="h-16 bg-white border-b border-gray-200 px-6 lg:px-12 flex items-center justify-between gap-8">
        <span className="font-display text-lg font-bold tracking-tight text-gray-900 whitespace-nowrap shrink-0">
          Ledgerline
        </span>
        <button
          type="button"
          onClick={onSignIn}
          disabled={signingIn}
          className="px-4 py-2 text-sm font-medium text-white bg-[#0f5c4d] hover:bg-[#0b473b] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {signingIn ? 'Signing in...' : 'Sign in with Google'}
        </button>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 lg:px-12 py-12 lg:py-16 flex flex-col gap-12">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl lg:text-[44px] font-bold tracking-tight text-gray-900 leading-[1.12] [text-wrap:balance]">
            Track every dollar with calm, clear charts.
          </h1>
          <p className="mt-4 text-base text-gray-600 leading-relaxed max-w-xl">
            Monitor monthly income, category spending, budget targets, and savings goals in one private workspace synced to your Google account.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0f5c4d] hover:bg-[#0b473b] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              <span>{signingIn ? 'Connecting account...' : 'Continue with Google'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <span className="text-xs text-gray-500">
              Private cloud storage · Free personal workspace
            </span>
          </div>
          {error && (
            <p className="mt-4 text-sm text-[#be123c]" role="alert">
              {error}
            </p>
          )}
        </div>

        {/* Honest read-only sample preview of dashboard charts */}
        <section
          aria-label="Sample budget dashboard preview"
          className="bg-white border border-gray-200 rounded-lg overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-display font-semibold text-gray-900">Sample preview</span>
              <span className="text-gray-300" aria-hidden="true">·</span>
              <span className="text-gray-500">Sign in to track your real numbers</span>
            </div>
            <span className="font-mono text-xs text-gray-500 tabular-nums">Jul – Dec 2026</span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-gray-100 border-b border-gray-100">
            <div className="px-6 py-5">
              <p className="text-xs text-gray-500">Monthly income</p>
              <p className="font-mono text-xl font-semibold tabular-nums text-gray-900 mt-1">$5,400.00</p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs text-gray-500">Monthly expenses</p>
              <p className="font-mono text-xl font-semibold tabular-nums text-gray-900 mt-1">$3,560.00</p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs text-gray-500">Net cash flow</p>
              <p className="font-mono text-xl font-semibold tabular-nums text-[#0f5c4d] mt-1">+$1,840.00</p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs text-gray-500">Budget remaining</p>
              <p className="font-mono text-xl font-semibold tabular-nums text-gray-900 mt-1">$640.00</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-gray-100">
            <div className="lg:col-span-8 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-sm font-semibold text-gray-900">
                  Cash flow trend
                </h2>
                <div className="flex items-center gap-4 text-xs text-gray-500">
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
              <CashFlowTrendChart data={PREVIEW_CASH_FLOW} currency="USD" height={270} />
            </div>

            <div className="lg:col-span-4 p-6">
              <h2 className="font-display text-sm font-semibold text-gray-900 mb-4">
                Spending by category
              </h2>
              <CategoryBreakdownChart
                data={PREVIEW_CATEGORIES}
                currency="USD"
                totalSpent={3560}
                activeCategoryId={null}
              />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
