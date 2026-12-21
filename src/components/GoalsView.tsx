/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { GoalProgressChart, type GoalComparisonDatum } from './Charts';
import {
  formatCurrency,
  formatDisplayDate,
  type CurrencyCode,
  type SavingsGoal,
} from '../types/budget';

interface GoalsViewProps {
  goals: SavingsGoal[];
  currency: CurrencyCode;
  onNewGoal: () => void;
  onEditGoal: (goal: SavingsGoal) => void;
  onContribute: (goal: SavingsGoal, addedAmount: number) => Promise<void>;
}

export function GoalsView({
  goals,
  currency,
  onNewGoal,
  onEditGoal,
  onContribute,
}: GoalsViewProps) {
  const [contributingGoalId, setContributingGoalId] = useState<string | null>(null);
  const [contributionAmount, setContributionAmount] = useState('250');
  const [submitting, setSubmitting] = useState(false);

  const summary = useMemo(() => {
    const saved = goals.reduce((s, g) => s + g.currentAmount, 0);
    const target = goals.reduce((s, g) => s + g.targetAmount, 0);
    return { saved, target, pct: target > 0 ? (saved / target) * 100 : 0 };
  }, [goals]);

  const chartData: GoalComparisonDatum[] = useMemo(
    () =>
      goals.map((g) => ({
        id: g.id,
        name: g.name,
        current: g.currentAmount,
        remaining: Math.max(0, g.targetAmount - g.currentAmount),
        target: g.targetAmount,
        percent: g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0,
        color: g.color,
      })),
    [goals]
  );

  const handleQuickAdd = async (goal: SavingsGoal) => {
    const amount = Number(contributionAmount);
    if (!(amount > 0)) return;
    setSubmitting(true);
    try {
      await onContribute(goal, amount);
      setContributingGoalId(null);
      setContributionAmount('250');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-gray-900 tracking-tight">
            Savings goals
          </h1>
          <p className="text-xs text-gray-500 mt-0.5 tabular-nums">
            {formatCurrency(summary.saved, currency)} saved of {formatCurrency(summary.target, currency)} target
            {summary.target > 0 ? ` · ${summary.pct.toFixed(1)}% funded` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={onNewGoal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0f5c4d] hover:bg-[#0b473b] rounded-md transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New goal</span>
        </button>
      </div>

      {goals.length === 0 ? (
        <section className="bg-white border border-gray-200 rounded-lg px-6 py-16 text-center">
          <h2 className="font-display text-lg font-semibold text-gray-900">
            No savings goals yet
          </h2>
          <p className="text-sm text-gray-600 mt-1.5 max-w-md mx-auto">
            Set targets for an emergency fund, upcoming trip, or down payment and track your funding progress over time.
          </p>
          <button
            type="button"
            onClick={onNewGoal}
            className="mt-6 px-4 py-2 text-sm font-medium text-white bg-[#0f5c4d] hover:bg-[#0b473b] rounded-md cursor-pointer"
          >
            Create first goal
          </button>
        </section>
      ) : (
        <>
          <section className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="font-display text-base font-semibold text-gray-900 mb-1">
              Goal funding comparison
            </h2>
            <p className="text-xs text-gray-500 mb-4">Saved balance against total target</p>
            <GoalProgressChart data={chartData} currency={currency} />
          </section>

          <section className="bg-white border border-gray-200 rounded-lg divide-y divide-gray-100">
            {goals.map((goal) => {
              const pct = goal.targetAmount > 0 ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100) : 0;
              const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
              const isContributing = contributingGoalId === goal.id;

              return (
                <div key={goal.id} className="p-6 flex flex-col gap-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                          style={{ backgroundColor: goal.color }}
                          aria-hidden="true"
                        />
                        <h3 className="font-display text-base font-semibold text-gray-900">
                          {goal.name}
                        </h3>
                      </div>
                      <p className="text-xs text-gray-500 mt-1 tabular-nums">
                        Target date {formatDisplayDate(goal.targetDate)} ·{' '}
                        {remaining === 0 ? 'Fully funded' : `${formatCurrency(remaining, currency)} remaining`}
                      </p>
                    </div>

                    <div className="text-right font-mono tabular-nums">
                      <p className="text-base font-semibold text-gray-900">
                        {formatCurrency(goal.currentAmount, currency)}
                      </p>
                      <p className="text-xs text-gray-500">
                        of {formatCurrency(goal.targetAmount, currency)} ({Math.round(pct)}%)
                      </p>
                    </div>
                  </div>

                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: goal.color }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {isContributing ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={contributionAmount}
                          onChange={(e) => setContributionAmount(e.target.value)}
                          aria-label="Contribution amount"
                          className="w-28 px-2.5 py-1.5 text-xs font-mono tabular-nums border border-gray-300 rounded-md focus:border-[#0f5c4d] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(goal)}
                          disabled={submitting}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#0f5c4d] hover:bg-[#0b473b] disabled:opacity-60 rounded-md cursor-pointer"
                        >
                          {submitting ? 'Adding...' : 'Add funds'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setContributingGoalId(null)}
                          className="px-2 py-1.5 text-xs text-gray-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setContributingGoalId(goal.id)}
                        className="text-xs font-medium text-[#0f5c4d] hover:underline cursor-pointer"
                      >
                        Log contribution
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onEditGoal(goal)}
                      className="text-xs font-medium text-gray-600 hover:text-gray-900 cursor-pointer"
                    >
                      Edit goal
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
