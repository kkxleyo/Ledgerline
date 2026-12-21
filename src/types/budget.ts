/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Timestamp } from 'firebase/firestore';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY' | 'INR';
export type AccountType = 'Checking' | 'Credit Card' | 'Savings' | 'Cash' | 'Investment';
export type TransactionKind = 'expense' | 'income';

export const CURRENCY_OPTIONS: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'USD', label: 'US Dollar (USD)', symbol: '$' },
  { code: 'EUR', label: 'Euro (EUR)', symbol: '€' },
  { code: 'GBP', label: 'British Pound (GBP)', symbol: '£' },
  { code: 'CAD', label: 'Canadian Dollar (CAD)', symbol: 'CA$' },
  { code: 'AUD', label: 'Australian Dollar (AUD)', symbol: 'A$' },
  { code: 'JPY', label: 'Japanese Yen (JPY)', symbol: '¥' },
  { code: 'INR', label: 'Indian Rupee (INR)', symbol: '₹' },
];

export const ACCOUNT_OPTIONS: AccountType[] = [
  'Checking',
  'Credit Card',
  'Savings',
  'Cash',
  'Investment',
];

// Curated muted editorial palette for charts & categories
export const CHART_COLORS: string[] = [
  '#0F5C4D', // Deep Pine
  '#334155', // Slate
  '#2563EB', // Cobalt
  '#B45309', // Warm Ochre
  '#BE123C', // Muted Crimson
  '#0E7490', // Deep Teal
  '#6D28D9', // Muted Plum
  '#4D7C0F', // Olive
  '#7C2D12', // Umber
  '#475569', // Steel
];

// Validation Synchronicity — matches firebase-blueprint.json verbatim
export const BLUEPRINT_LIMITS = {
  id: { min: 1, max: 128, pattern: /^[a-zA-Z0-9_-]+$/ },
  displayName: { min: 1, max: 100 },
  email: { min: 3, max: 254 },
  categoryName: { min: 1, max: 48 },
  merchant: { min: 1, max: 80 },
  note: { max: 240 },
  goalName: { min: 1, max: 60 },
  hexColor: /^#[0-9a-fA-F]{6}$/,
  isoDate: /^\d{4}-\d{2}-\d{2}$/,
  monthKey: /^\d{4}-\d{2}$/,
  maxMonthlyLimit: 10000000,
  maxAmount: 100000000,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  currency: CurrencyCode;
  sampleSeeded: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface BudgetCategory {
  id: string;
  ownerId: string;
  name: string;
  kind: TransactionKind;
  monthlyLimit: number;
  color: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TransactionRecord {
  id: string;
  ownerId: string;
  categoryId: string;
  type: TransactionKind;
  amount: number;
  merchant: string;
  note: string;
  account: AccountType;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface SavingsGoal {
  id: string;
  ownerId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD
  color: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type NavSection = 'overview' | 'transactions' | 'budgets' | 'goals' | 'settings';

export function formatCurrency(amount: number, currency: CurrencyCode = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: currency === 'JPY' ? 0 : 2,
      maximumFractionDigits: currency === 'JPY' ? 0 : 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

export function formatCompactCurrency(amount: number, currency: CurrencyCode = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      notation: Math.abs(amount) >= 10000 ? 'compact' : 'standard',
      maximumFractionDigits: Math.abs(amount) >= 10000 ? 1 : 0,
    }).format(amount);
  } catch {
    return `$${Math.round(amount)}`;
  }
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y, m - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string, style: 'long' | 'short' = 'long'): string {
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('en-US', {
    month: style,
    year: style === 'long' ? 'numeric' : undefined,
  });
}

export function formatDisplayDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getRecentMonthKeys(anchorMonthKey: string, count = 6): string[] {
  const list: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    list.push(shiftMonthKey(anchorMonthKey, -i));
  }
  return list;
}

// Protect CSV exports against spreadsheet formula injection
export function escapeCsvCell(value: string | number): string {
  const raw = String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function exportTransactionsToCsv(
  transactions: TransactionRecord[],
  categoryMap: Map<string, BudgetCategory>,
  currency: CurrencyCode
): void {
  const header = ['Date', 'Merchant', 'Category', 'Type', 'Account', `Amount (${currency})`, 'Note'];
  const rows = transactions.map((tx) => {
    const categoryName = categoryMap.get(tx.categoryId)?.name ?? 'Uncategorized';
    const signedAmount = tx.type === 'expense' ? -tx.amount : tx.amount;
    return [
      escapeCsvCell(tx.date),
      escapeCsvCell(tx.merchant),
      escapeCsvCell(categoryName),
      escapeCsvCell(tx.type),
      escapeCsvCell(tx.account),
      escapeCsvCell(signedAmount.toFixed(2)),
      escapeCsvCell(tx.note),
    ].join(',');
  });
  const csvContent = [header.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ledgerline-transactions-${getTodayIsoDate()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
