/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Security test suite specification for Ledgerline firestore.rules.
 * Covers all 12 adversarial payloads defined in security_spec.md.
 * Run against the Firestore Emulator when @firebase/rules-unit-testing is installed.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Unverified Email Spoof',
    operation: 'create',
    path: 'users/u1/transactions/t1',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: false },
    payload: { ownerId: 'u1', categoryId: 'c1', type: 'expense', amount: 42 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-User Read (PII Leak)',
    operation: 'get',
    path: 'users/u1',
    auth: { uid: 'u2', email: 'u2@example.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Owner ID Spoofing',
    operation: 'create',
    path: 'users/u1/categories/c1',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    payload: { ownerId: 'u2', name: 'Housing', kind: 'expense', monthlyLimit: 1500, color: '#0F5C4D' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Create',
    operation: 'create',
    path: 'users/u1',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    payload: { uid: 'u1', displayName: 'Alex', email: 'u1@example.com', currency: 'USD', sampleSeeded: false, isAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow Field Injection on Update',
    operation: 'update',
    path: 'users/u1/categories/c1',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    payload: { name: 'Groceries', role: 'superadmin' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'ID Poisoning',
    operation: 'create',
    path: `users/u1/transactions/${'a'.repeat(150)}`,
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    payload: { ownerId: 'u1', categoryId: 'c1', type: 'expense', amount: 10 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned Category Reference',
    operation: 'create',
    path: 'users/u1/transactions/t_orphan',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    payload: { ownerId: 'u1', categoryId: 'nonexistent_cat', type: 'expense', amount: 15, merchant: 'Cafe', note: '', account: 'Card', date: '2026-12-05', monthKey: '2026-12' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Invalid Monetary Value',
    operation: 'create',
    path: 'users/u1/transactions/t_neg',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    payload: { ownerId: 'u1', categoryId: 'c1', type: 'expense', amount: -50, merchant: 'Cafe', note: '', account: 'Cash', date: '2026-12-05', monthKey: '2026-12' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: 'users/u1/goals/g1',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    payload: { ownerId: 'u1', name: 'Emergency', targetAmount: 5000, currentAmount: 500, targetDate: '2027-06-01', color: '#0F5C4D', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable Field Mutation',
    operation: 'update',
    path: 'users/u1/transactions/t1',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    payload: { ownerId: 'u2' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Malformed Date / Month Key Mismatch',
    operation: 'create',
    path: 'users/u1/transactions/t_date',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    payload: { ownerId: 'u1', categoryId: 'c1', type: 'expense', amount: 25, merchant: 'Shop', note: '', account: 'Checking', date: '2026-12-05', monthKey: '2025-01' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Blanket String / Resource Exhaustion',
    operation: 'create',
    path: 'users/u1/transactions/t_long',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    payload: { ownerId: 'u1', categoryId: 'c1', type: 'expense', amount: 12, merchant: 'Store', note: 'x'.repeat(500), account: 'Cash', date: '2026-12-05', monthKey: '2026-12' },
    expectedResult: 'PERMISSION_DENIED',
  },
];
