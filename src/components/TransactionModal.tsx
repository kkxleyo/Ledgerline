/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  ACCOUNT_OPTIONS,
  BLUEPRINT_LIMITS,
  getTodayIsoDate,
  type AccountType,
  type BudgetCategory,
  type TransactionKind,
  type TransactionRecord,
} from '../types/budget';

interface TransactionModalProps {
  open: boolean;
  editingTransaction: TransactionRecord | null;
  categories: BudgetCategory[];
  onClose: () => void;
  onSave: (data: {
    id?: string;
    categoryId: string;
    type: TransactionKind;
    amount: number;
    merchant: string;
    note: string;
    account: AccountType;
    date: string;
  }) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  onRequestNewCategory: (kind: TransactionKind) => void;
}

export function TransactionModal({
  open,
  editingTransaction,
  categories,
  onClose,
  onSave,
  onDelete,
  onRequestNewCategory,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionKind>('expense');
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [account, setAccount] = useState<AccountType>('Checking');
  const [date, setDate] = useState(getTodayIsoDate());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matchingCategories = categories.filter((c) => c.kind === type);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    if (editingTransaction) {
      setType(editingTransaction.type);
      setCategoryId(editingTransaction.categoryId);
      setAmount(String(editingTransaction.amount));
      setMerchant(editingTransaction.merchant);
      setAccount(editingTransaction.account);
      setDate(editingTransaction.date);
      setNote(editingTransaction.note);
    } else {
      setType('expense');
      const firstExpense = categories.find((c) => c.kind === 'expense');
      setCategoryId(firstExpense?.id || '');
      setAmount('');
      setMerchant('');
      setAccount('Checking');
      setDate(getTodayIsoDate());
      setNote('');
    }
  }, [open, editingTransaction, categories]);

  // Keep selected category synced when switching expense/income tabs
  useEffect(() => {
    if (!open) return;
    const valid = matchingCategories.some((c) => c.id === categoryId);
    if (!valid) {
      setCategoryId(matchingCategories[0]?.id || '');
    }
  }, [type, categories, open, categoryId, matchingCategories]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAmount = Number(amount);
    if (!merchant.trim()) {
      setError('Enter a merchant or payee name.');
      return;
    }
    if (!(parsedAmount > 0 && parsedAmount <= BLUEPRINT_LIMITS.maxAmount)) {
      setError('Enter a valid amount greater than 0.');
      return;
    }
    if (!categoryId) {
      setError(`Create an ${type} category before saving this transaction.`);
      return;
    }
    if (!BLUEPRINT_LIMITS.isoDate.test(date)) {
      setError('Choose a valid date.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id: editingTransaction?.id,
        categoryId,
        type,
        amount: parsedAmount,
        merchant: merchant.trim(),
        note: note.trim(),
        account,
        date,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save transaction.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingTransaction || !onDelete) return;
    setDeleting(true);
    setError(null);
    try {
      await onDelete(editingTransaction.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete transaction.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="bg-white border border-gray-200 rounded-lg w-full max-w-lg max-h-[92vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 id="tx-modal-title" className="font-display text-base font-semibold text-gray-900">
            {editingTransaction ? 'Edit transaction' : 'Add transaction'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-md cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Segmented Type Control */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-gray-100 rounded-md">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`py-2 text-sm font-medium rounded transition-colors cursor-pointer ${
                type === 'expense'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`py-2 text-sm font-medium rounded transition-colors cursor-pointer ${
                type === 'income'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Income
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-amount" className="block text-xs font-medium text-gray-700 mb-1.5">
                Amount
              </label>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.01"
                max={BLUEPRINT_LIMITS.maxAmount}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-gray-300 rounded-md focus:border-[#0f5c4d] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="tx-date" className="block text-xs font-medium text-gray-700 mb-1.5">
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-gray-300 rounded-md focus:border-[#0f5c4d] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tx-merchant" className="block text-xs font-medium text-gray-700 mb-1.5">
              {type === 'expense' ? 'Merchant or payee' : 'Income source'}
            </label>
            <input
              id="tx-merchant"
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.merchant.max}
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              placeholder={type === 'expense' ? 'e.g. Fresh Market Co.' : 'e.g. Monthly Payroll'}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:border-[#0f5c4d] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="tx-category" className="text-xs font-medium text-gray-700">
                  Category
                </label>
                <button
                  type="button"
                  onClick={() => onRequestNewCategory(type)}
                  className="text-xs font-medium text-[#0f5c4d] hover:underline cursor-pointer"
                >
                  New category
                </button>
              </div>
              {matchingCategories.length > 0 ? (
                <select
                  id="tx-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md bg-white focus:border-[#0f5c4d] focus:outline-none"
                >
                  {matchingCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  onClick={() => onRequestNewCategory(type)}
                  className="w-full px-3 py-2 text-sm text-[#0f5c4d] border border-dashed border-[#0f5c4d]/50 rounded-md hover:bg-[#eaf3f1] text-left cursor-pointer"
                >
                  Create your first {type} category
                </button>
              )}
            </div>

            <div>
              <label htmlFor="tx-account" className="block text-xs font-medium text-gray-700 mb-1.5">
                Account
              </label>
              <select
                id="tx-account"
                value={account}
                onChange={(e) => setAccount(e.target.value as AccountType)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md bg-white focus:border-[#0f5c4d] focus:outline-none"
              >
                {ACCOUNT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tx-note" className="block text-xs font-medium text-gray-700 mb-1.5">
              Note (optional)
            </label>
            <input
              id="tx-note"
              type="text"
              maxLength={BLUEPRINT_LIMITS.note.max}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add context for this entry"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:border-[#0f5c4d] focus:outline-none"
            />
          </div>

          {error && (
            <p className="text-xs text-[#be123c]" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-3">
            {editingTransaction && onDelete ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#be123c] hover:bg-[#9f1239] disabled:opacity-60 rounded-md cursor-pointer"
                  >
                    {deleting ? 'Deleting...' : 'Confirm delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-1.5 text-xs text-gray-600 hover:text-gray-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#be123c] hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-md transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !categoryId}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0f5c4d] hover:bg-[#0b473b] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
              >
                {saving ? 'Saving...' : editingTransaction ? 'Save changes' : 'Add transaction'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
