/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  CHART_COLORS,
  getTodayIsoDate,
  type SavingsGoal,
} from '../types/budget';

interface GoalModalProps {
  open: boolean;
  editingGoal: SavingsGoal | null;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    color: string;
  }) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export function GoalModal({ open, editingGoal, onClose, onSave, onDelete }: GoalModalProps) {
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [color, setColor] = useState(CHART_COLORS[0]);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    if (editingGoal) {
      setName(editingGoal.name);
      setTargetAmount(String(editingGoal.targetAmount));
      setCurrentAmount(String(editingGoal.currentAmount));
      setTargetDate(editingGoal.targetDate);
      setColor(editingGoal.color);
    } else {
      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      setName('');
      setTargetAmount('10000');
      setCurrentAmount('0');
      setTargetDate(`${nextYear.getFullYear()}-${String(nextYear.getMonth() + 1).padStart(2, '0')}-01`);
      setColor(CHART_COLORS[0]);
    }
  }, [open, editingGoal]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const target = Number(targetAmount);
    const current = Number(currentAmount || 0);

    if (!name.trim()) {
      setError('Enter a goal name.');
      return;
    }
    if (!(target > 0 && target <= BLUEPRINT_LIMITS.maxAmount)) {
      setError('Enter a valid target amount greater than 0.');
      return;
    }
    if (Number.isNaN(current) || current < 0 || current > BLUEPRINT_LIMITS.maxAmount) {
      setError('Enter a valid saved amount.');
      return;
    }
    if (!BLUEPRINT_LIMITS.isoDate.test(targetDate)) {
      setError('Choose a valid target date.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id: editingGoal?.id,
        name: name.trim(),
        targetAmount: target,
        currentAmount: current,
        targetDate,
        color,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save goal.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingGoal || !onDelete) return;
    setDeleting(true);
    setError(null);
    try {
      await onDelete(editingGoal.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete goal.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-modal-title"
    >
      <div className="bg-white border border-gray-200 rounded-lg w-full max-w-md">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 id="goal-modal-title" className="font-display text-base font-semibold text-gray-900">
            {editingGoal ? 'Edit savings goal' : 'New savings goal'}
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
          <div>
            <label htmlFor="goal-name" className="block text-xs font-medium text-gray-700 mb-1.5">
              Goal name
            </label>
            <input
              id="goal-name"
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.goalName.max}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Emergency fund"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:border-[#0f5c4d] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="goal-target" className="block text-xs font-medium text-gray-700 mb-1.5">
                Target amount
              </label>
              <input
                id="goal-target"
                type="number"
                step="0.01"
                min="1"
                required
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-gray-300 rounded-md focus:border-[#0f5c4d] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="goal-current" className="block text-xs font-medium text-gray-700 mb-1.5">
                Saved so far
              </label>
              <input
                id="goal-current"
                type="number"
                step="0.01"
                min="0"
                value={currentAmount}
                onChange={(e) => setCurrentAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-gray-300 rounded-md focus:border-[#0f5c4d] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="goal-date" className="block text-xs font-medium text-gray-700 mb-1.5">
              Target date
            </label>
            <input
              id="goal-date"
              type="date"
              min={editingGoal ? undefined : getTodayIsoDate()}
              required
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-gray-300 rounded-md focus:border-[#0f5c4d] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-gray-700 mb-2">Bar color</span>
            <div className="flex flex-wrap gap-2">
              {CHART_COLORS.slice(0, 8).map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setColor(swatch)}
                  className={`w-7 h-7 rounded-md cursor-pointer ${
                    color.toLowerCase() === swatch.toLowerCase()
                      ? 'ring-2 ring-offset-2 ring-gray-900'
                      : ''
                  }`}
                  style={{ backgroundColor: swatch }}
                  aria-label={`Select color ${swatch}`}
                />
              ))}
            </div>
          </div>

          {error && (
            <p className="text-xs text-[#be123c]" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-3">
            {editingGoal && onDelete ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#be123c] rounded-md cursor-pointer"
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
                {saving ? 'Saving...' : editingGoal ? 'Save changes' : 'Create goal'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
