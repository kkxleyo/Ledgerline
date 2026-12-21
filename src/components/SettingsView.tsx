/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  BLUEPRINT_LIMITS,
  CURRENCY_OPTIONS,
  type CurrencyCode,
  type UserProfile,
} from '../types/budget';

interface SettingsViewProps {
  profile: UserProfile | null;
  onSavePreferences: (updates: { displayName: string; currency: CurrencyCode }) => Promise<void>;
  onSignOut: () => void;
  transactionCount: number;
  categoryCount: number;
  goalCount: number;
}

export function SettingsView({
  profile,
  onSavePreferences,
  onSignOut,
  transactionCount,
  categoryCount,
  goalCount,
}: SettingsViewProps) {
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [currency, setCurrency] = useState<CurrencyCode>(profile?.currency || 'USD');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setCurrency(profile.currency);
    }
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);
    if (!displayName.trim()) {
      setError('Display name is required.');
      return;
    }
    setSaving(true);
    try {
      await onSavePreferences({ displayName: displayName.trim(), currency });
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-gray-900 tracking-tight">
          Settings
        </h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Manage your profile and display currency preferences
        </p>
      </div>

      <section className="bg-white border border-gray-200 rounded-lg p-6">
        <h2 className="font-display text-base font-semibold text-gray-900 mb-5">
          Account preferences
        </h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="settings-name" className="block text-xs font-medium text-gray-700 mb-1.5">
              Display name
            </label>
            <input
              id="settings-name"
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.displayName.max}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:border-[#0f5c4d] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="settings-email" className="block text-xs font-medium text-gray-700 mb-1.5">
              Email address
            </label>
            <input
              id="settings-email"
              type="email"
              disabled
              value={profile?.email || ''}
              className="w-full px-3 py-2 text-sm bg-gray-50 text-gray-500 border border-gray-200 rounded-md"
            />
          </div>

          <div>
            <label htmlFor="settings-currency" className="block text-xs font-medium text-gray-700 mb-1.5">
              Display currency
            </label>
            <select
              id="settings-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md bg-white focus:border-[#0f5c4d] focus:outline-none"
            >
              {CURRENCY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <p className="text-xs text-[#be123c]" role="alert">
              {error}
            </p>
          )}
          {savedNotice && (
            <p className="text-xs text-[#0f5c4d]" role="status">
              Preferences saved.
            </p>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0f5c4d] hover:bg-[#0b473b] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save preferences'}
            </button>
          </div>
        </form>
      </section>

      <section className="bg-white border border-gray-200 rounded-lg p-6">
        <h2 className="font-display text-base font-semibold text-gray-900 mb-3">
          Workspace records
        </h2>
        <p className="text-sm text-gray-600 tabular-nums">
          {transactionCount} transactions · {categoryCount} categories · {goalCount} savings goals
        </p>
        <div className="mt-5 pt-5 border-t border-gray-100">
          <button
            type="button"
            onClick={onSignOut}
            className="px-4 py-2 text-sm font-medium text-[#be123c] border border-gray-300 hover:bg-gray-50 rounded-md transition-colors cursor-pointer"
          >
            Sign out of Ledgerline
          </button>
        </div>
      </section>
    </div>
  );
}
