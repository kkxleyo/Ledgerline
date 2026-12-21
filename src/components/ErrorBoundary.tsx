/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '../lib/firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', isQuotaError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let rawMessage = error?.message || 'An unexpected error occurred.';
    let isQuota = false;

    if (rawMessage.includes('Quota exceeded')) {
      isQuota = true;
    }

    try {
      const parsed = JSON.parse(rawMessage) as { error?: string; operationType?: string; path?: string };
      if (parsed.error) {
        if (parsed.error.includes('Quota exceeded')) {
          isQuota = true;
        }
        rawMessage = parsed.error.includes('Missing or insufficient permissions')
          ? `Permission denied while trying to ${parsed.operationType || 'access'} ${parsed.path || 'data'}. Please sign in again or verify access.`
          : parsed.error;
      }
    } catch {
      // Plain error string
    }

    return { hasError: true, message: rawMessage, isQuotaError: isQuota };
  }

  render() {
    if (this.state.hasError) {
      const upgradeUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data?openUpgradeDialog=true`;

      return (
        <div className="min-h-screen bg-[#f7f8f9] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-gray-200 rounded-lg p-8">
            <h1 className="font-display text-xl font-semibold text-gray-900 mb-2">
              {this.state.isQuotaError ? 'Daily database limit reached' : 'Unable to load view'}
            </h1>
            <p className="text-sm text-gray-600 leading-relaxed mb-6">
              {this.state.isQuotaError
                ? 'Your Firestore free-tier daily quota has been reached. It resets at midnight Pacific.'
                : this.state.message}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0f5c4d] hover:bg-[#0b473b] rounded-md transition-colors cursor-pointer"
              >
                Reload page
              </button>
              {this.state.isQuotaError && (
                <a
                  href={upgradeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 hover:bg-gray-50 rounded-md transition-colors"
                >
                  Open Firebase console
                </a>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
