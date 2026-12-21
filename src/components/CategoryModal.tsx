/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  CHART_COLORS,
  type BudgetCategory,
  type TransactionKind,
} from '../types/budget';

interface CategoryModalProps {
  open: boolean;
  editingCategory: BudgetCategory | null;
  defaultKind?: TransactionKind;
  linkedTransactionCount: number;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    name: string;
    kind: TransactionKind;
    monthlyLimit: number;
    color: string;
  }) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export function CategoryModal({
  open,
  editingCategory,
  defaultKind = 'expense',
  linkedTransactionCount,
  onClose,
  onSave,
  onDelete,
}: CategoryModalProps) {
  const [name, setName] = useState('');
  const [kind, setKind] = useState<TransactionKind>('expense');
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [color, setColor] = useState(CHART_COLORS[0]);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    if (editingCategory) {
      setName(editingCategory.name);
      setKind(editingCategory.kind);
      setMonthlyLimit(editingCategory.monthlyLimit > 0 ? String(editingCategory.monthlyLimit) : '');
      setColor(editingCategory.color);
    } else {
      setName('');
      setKind(defaultKind);
      setMonthlyLimit(defaultKind === 'expense' ? '500' : '0');
      setColor(CHART_COLORS[Math.floor(Math.random() * CHART_COLORS.length)]);
    }
  }, [open, editingCategory, defaultKind]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Enter a category name.');
      return;
    }

    const parsedLimit = kind === 'income' ? 0 : Number(monthlyLimit || 0);
    if (Number.isNaN(parsedLimit) || parsedLimit < 0 || parsedLimit > BLUEPRINT_LIMITS.maxMonthlyLimit) {
      setError('Enter a valid monthly budget amount.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id: editingCategory?.id,
        name: name.trim(),
        kind,
        monthlyLimit: parsedLimit,
        color,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingCategory || !onDelete) return;
    if (linkedTransactionCount > 0) {
      setError(
        `Move or delete the ${linkedTransactionCount} transaction${linkedTransactionCount === 1 ? '' : 's'} using this category first.`
      );
      setConfirmDelete(false);
      return;
    }
    setDeleting(true);
    setError(null);
    try {
      await onDelete(editingCategory.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete category.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cat-modal-title"
    >
      <div className="bg-white border border-gray-200 rounded-lg w-full max-w-md">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 id="cat-modal-title" className="font-display text-base font-semibold text-gray-900">
            {editingCategory ? 'Edit category' : 'New category'}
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
          {!editingCategory && (
            <div className="grid grid-cols-2 gap-1 p-1 bg-gray-100 rounded-md">
              <button
                type="button"
                onClick={() => setKind('expense')}
                className={`py-2 text-sm font-medium rounded transition-colors cursor-pointer ${
                  kind === 'expense' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600'
                }`}
              >
                Expense
              </button>
              <button
                type="button"
                onClick={() => setKind('income')}
                className={`py-2 text-sm font-medium rounded transition-colors cursor-pointer ${
                  kind === 'income' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600'
                }`}
              >
                Income
              </button>
            </div>
          )}

          <div>
            <label htmlFor="cat-name" className="block text-xs font-medium text-gray-700 mb-1.5">
              Category name
            </label>
            <input
              id="cat-name"
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.categoryName.max}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={kind === 'expense' ? 'e.g. Groceries' : 'e.g. Salary'}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:border-[#0f5c4d] focus:outline-none"
            />
          </div>

          {kind === 'expense' && (
            <div>
              <label htmlFor="cat-limit" className="block text-xs font-medium text-gray-700 mb-1.5">
                Monthly budget limit
              </label>
              <input
                id="cat-limit"
                type="number"
                step="1"
                min="0"
                max={BLUEPRINT_LIMITS.maxMonthlyLimit}
                value={monthlyLimit}
                onChange={(e) => setMonthlyLimit(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-gray-300 rounded-md focus:border-[#0f5c4d] focus:outline-none"
              />
              <p className="text-xs text-gray-500 mt-1">
                Leave at 0 to track spending without a target limit.
              </p>
            </div>
          )}

          <div>
            <span className="block text-xs font-medium text-gray-700 mb-2">Chart color</span>
            <div className="flex flex-wrap gap-2">
              {CHART_COLORS.map((swatch) => {
                const selected = color.toLowerCase() === swatch.toLowerCase();
                return (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColor(swatch)}
                    className={`w-7 h-7 rounded-md transition-transform cursor-pointer ${
                      selected ? 'ring-2 ring-offset-2 ring-gray-900 scale-105' : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch }}
                    aria-label={`Select color ${swatch}`}
                    aria-pressed={selected}
                  />
                );
              })}
            </div>
          </div>

          {error && (
            <p className="text-xs text-[#be123c]" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-3">
            {editingCategory && onDelete ? (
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
                    className="px-2 py-1.5 text-xs text-gray-600 cursor-pointer"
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
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0f5c4d] hover:bg-[#0b473b] disabled:opacity-60 rounded-md cursor-pointer"
              >
                {saving ? 'Saving...' : editingCategory ? 'Save changes' : 'Create category'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
