/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BLUEPRINT_LIMITS,
  getCurrentMonthKey,
  shiftMonthKey,
  type AccountType,
  type BudgetCategory,
  type CurrencyCode,
  type SavingsGoal,
  type TransactionKind,
  type TransactionRecord,
  type UserProfile,
} from '../types/budget';

function generateCleanId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const time = Date.now().toString(36);
  return `${prefix}_${time}_${rand}`.slice(0, 64);
}

function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const fallbackName = user.email ? user.email.split('@')[0] : 'Member';
    const displayName = clampString(user.displayName || fallbackName, BLUEPRINT_LIMITS.displayName.max) || 'Member';
    const email = (user.email || '').slice(0, BLUEPRINT_LIMITS.email.max);

    const payload = {
      uid: user.uid,
      displayName,
      email,
      currency: 'USD' as CurrencyCode,
      sampleSeeded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    const created = await getDoc(ref);
    return created.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as UserProfile) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
      }
    }
  );
}

export async function updateUserPreferences(
  uid: string,
  updates: { displayName: string; currency: CurrencyCode }
): Promise<void> {
  const path = `users/${uid}`;
  const displayName = clampString(updates.displayName, BLUEPRINT_LIMITS.displayName.max);
  if (displayName.length < BLUEPRINT_LIMITS.displayName.min) {
    throw new Error('Display name is required.');
  }
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName,
      currency: updates.currency,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeCategories(
  uid: string,
  onData: (categories: BudgetCategory[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/categories`;
  const q = query(
    collection(db, 'users', uid, 'categories'),
    where('ownerId', '==', uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: BudgetCategory[] = snap.docs
        .map((d) => ({
          ...(d.data() as Omit<BudgetCategory, 'id'>),
          id: d.id,
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
      }
    }
  );
}

export function subscribeTransactions(
  uid: string,
  onData: (transactions: TransactionRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/transactions`;
  const q = query(
    collection(db, 'users', uid, 'transactions'),
    where('ownerId', '==', uid),
    limit(500)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: TransactionRecord[] = snap.docs
        .map((d) => ({
          ...(d.data() as Omit<TransactionRecord, 'id'>),
          id: d.id,
        }))
        .sort((a, b) => b.date.localeCompare(a.date));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
      }
    }
  );
}

export function subscribeGoals(
  uid: string,
  onData: (goals: SavingsGoal[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/goals`;
  const q = query(
    collection(db, 'users', uid, 'goals'),
    where('ownerId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: SavingsGoal[] = snap.docs
        .map((d) => ({
          ...(d.data() as Omit<SavingsGoal, 'id'>),
          id: d.id,
        }))
        .sort((a, b) => a.targetDate.localeCompare(b.targetDate));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
      }
    }
  );
}

export async function createCategory(
  uid: string,
  input: { name: string; kind: TransactionKind; monthlyLimit: number; color: string }
): Promise<string> {
  const id = generateCleanId('cat');
  const path = `users/${uid}/categories/${id}`;
  const name = clampString(input.name, BLUEPRINT_LIMITS.categoryName.max);
  const monthlyLimit = Math.max(0, Math.min(Number(input.monthlyLimit) || 0, BLUEPRINT_LIMITS.maxMonthlyLimit));
  if (!name) throw new Error('Category name is required.');
  if (!BLUEPRINT_LIMITS.hexColor.test(input.color)) throw new Error('Invalid color code.');

  try {
    await setDoc(doc(db, 'users', uid, 'categories', id), {
      ownerId: uid,
      name,
      kind: input.kind,
      monthlyLimit: Math.round(monthlyLimit * 100) / 100,
      color: input.color,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCategory(
  uid: string,
  categoryId: string,
  input: { name: string; kind: TransactionKind; monthlyLimit: number; color: string }
): Promise<void> {
  const path = `users/${uid}/categories/${categoryId}`;
  const name = clampString(input.name, BLUEPRINT_LIMITS.categoryName.max);
  const monthlyLimit = Math.max(0, Math.min(Number(input.monthlyLimit) || 0, BLUEPRINT_LIMITS.maxMonthlyLimit));
  if (!name) throw new Error('Category name is required.');
  if (!BLUEPRINT_LIMITS.hexColor.test(input.color)) throw new Error('Invalid color code.');

  try {
    await updateDoc(doc(db, 'users', uid, 'categories', categoryId), {
      name,
      kind: input.kind,
      monthlyLimit: Math.round(monthlyLimit * 100) / 100,
      color: input.color,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCategory(uid: string, categoryId: string): Promise<void> {
  const path = `users/${uid}/categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createTransaction(
  uid: string,
  input: {
    categoryId: string;
    type: TransactionKind;
    amount: number;
    merchant: string;
    note: string;
    account: AccountType;
    date: string;
  }
): Promise<string> {
  const id = generateCleanId('tx');
  const path = `users/${uid}/transactions/${id}`;
  const merchant = clampString(input.merchant, BLUEPRINT_LIMITS.merchant.max);
  const note = clampString(input.note, BLUEPRINT_LIMITS.note.max);
  const amount = Math.round(Number(input.amount) * 100) / 100;
  if (!merchant) throw new Error('Merchant or payee is required.');
  if (!(amount > 0 && amount <= BLUEPRINT_LIMITS.maxAmount)) throw new Error('Enter a valid positive amount.');
  if (!BLUEPRINT_LIMITS.isoDate.test(input.date)) throw new Error('Enter a valid date (YYYY-MM-DD).');

  try {
    await setDoc(doc(db, 'users', uid, 'transactions', id), {
      ownerId: uid,
      categoryId: input.categoryId,
      type: input.type,
      amount,
      merchant,
      note,
      account: input.account,
      date: input.date,
      monthKey: input.date.slice(0, 7),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTransaction(
  uid: string,
  transactionId: string,
  input: {
    categoryId: string;
    type: TransactionKind;
    amount: number;
    merchant: string;
    note: string;
    account: AccountType;
    date: string;
  }
): Promise<void> {
  const path = `users/${uid}/transactions/${transactionId}`;
  const merchant = clampString(input.merchant, BLUEPRINT_LIMITS.merchant.max);
  const note = clampString(input.note, BLUEPRINT_LIMITS.note.max);
  const amount = Math.round(Number(input.amount) * 100) / 100;
  if (!merchant) throw new Error('Merchant or payee is required.');
  if (!(amount > 0 && amount <= BLUEPRINT_LIMITS.maxAmount)) throw new Error('Enter a valid positive amount.');
  if (!BLUEPRINT_LIMITS.isoDate.test(input.date)) throw new Error('Enter a valid date (YYYY-MM-DD).');

  try {
    await updateDoc(doc(db, 'users', uid, 'transactions', transactionId), {
      categoryId: input.categoryId,
      type: input.type,
      amount,
      merchant,
      note,
      account: input.account,
      date: input.date,
      monthKey: input.date.slice(0, 7),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTransaction(uid: string, transactionId: string): Promise<void> {
  const path = `users/${uid}/transactions/${transactionId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'transactions', transactionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createGoal(
  uid: string,
  input: {
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    color: string;
  }
): Promise<string> {
  const id = generateCleanId('goal');
  const path = `users/${uid}/goals/${id}`;
  const name = clampString(input.name, BLUEPRINT_LIMITS.goalName.max);
  const targetAmount = Math.round(Number(input.targetAmount) * 100) / 100;
  const currentAmount = Math.round(Math.max(0, Number(input.currentAmount) || 0) * 100) / 100;
  if (!name) throw new Error('Goal name is required.');
  if (!(targetAmount > 0 && targetAmount <= BLUEPRINT_LIMITS.maxAmount)) {
    throw new Error('Enter a valid target amount.');
  }
  if (!BLUEPRINT_LIMITS.isoDate.test(input.targetDate)) throw new Error('Enter a valid target date.');

  try {
    await setDoc(doc(db, 'users', uid, 'goals', id), {
      ownerId: uid,
      name,
      targetAmount,
      currentAmount: Math.min(currentAmount, BLUEPRINT_LIMITS.maxAmount),
      targetDate: input.targetDate,
      color: input.color,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateGoal(
  uid: string,
  goalId: string,
  input: {
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    color: string;
  }
): Promise<void> {
  const path = `users/${uid}/goals/${goalId}`;
  const name = clampString(input.name, BLUEPRINT_LIMITS.goalName.max);
  const targetAmount = Math.round(Number(input.targetAmount) * 100) / 100;
  const currentAmount = Math.round(Math.max(0, Number(input.currentAmount) || 0) * 100) / 100;
  if (!name) throw new Error('Goal name is required.');
  if (!(targetAmount > 0 && targetAmount <= BLUEPRINT_LIMITS.maxAmount)) {
    throw new Error('Enter a valid target amount.');
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'goals', goalId), {
      name,
      targetAmount,
      currentAmount: Math.min(currentAmount, BLUEPRINT_LIMITS.maxAmount),
      targetDate: input.targetDate,
      color: input.color,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function contributeToGoal(
  uid: string,
  goalId: string,
  newAmount: number
): Promise<void> {
  const path = `users/${uid}/goals/${goalId}`;
  const clamped = Math.round(Math.max(0, Math.min(newAmount, BLUEPRINT_LIMITS.maxAmount)) * 100) / 100;
  try {
    await updateDoc(doc(db, 'users', uid, 'goals', goalId), {
      currentAmount: clamped,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGoal(uid: string, goalId: string): Promise<void> {
  const path = `users/${uid}/goals/${goalId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'goals', goalId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Explicit, user-triggered one-time sample budget load (strictly <= 10 writes in a single atomic batch).
 * Guarded by profile.sampleSeeded flag so it can only run once.
 */
export async function loadSampleBudget(uid: string): Promise<void> {
  const path = `users/${uid}`;
  const currMonth = getCurrentMonthKey();
  const prevMonth = shiftMonthKey(currMonth, -1);

  try {
    const batch = writeBatch(db);

    // 4 categories (3 expense + 1 income)
    const cats = [
      { id: 'sample_cat_housing', name: 'Housing', kind: 'expense' as const, monthlyLimit: 1800, color: '#334155' },
      { id: 'sample_cat_groceries', name: 'Groceries', kind: 'expense' as const, monthlyLimit: 650, color: '#0F5C4D' },
      { id: 'sample_cat_dining', name: 'Dining & Leisure', kind: 'expense' as const, monthlyLimit: 400, color: '#B45309' },
      { id: 'sample_cat_salary', name: 'Salary', kind: 'income' as const, monthlyLimit: 0, color: '#0E7490' },
    ];

    for (const c of cats) {
      batch.set(doc(db, 'users', uid, 'categories', c.id), {
        ownerId: uid,
        name: c.name,
        kind: c.kind,
        monthlyLimit: c.monthlyLimit,
        color: c.color,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // 5 transactions across current & previous month so charts immediately show comparison
    const txs = [
      {
        id: 'sample_tx_1',
        categoryId: 'sample_cat_salary',
        type: 'income' as const,
        amount: 5400,
        merchant: 'Monthly Payroll',
        note: 'Direct deposit',
        account: 'Checking' as AccountType,
        date: `${currMonth}-01`,
      },
      {
        id: 'sample_tx_2',
        categoryId: 'sample_cat_housing',
        type: 'expense' as const,
        amount: 1650,
        merchant: 'Oakridge Apartments',
        note: 'Monthly rent',
        account: 'Checking' as AccountType,
        date: `${currMonth}-02`,
      },
      {
        id: 'sample_tx_3',
        categoryId: 'sample_cat_groceries',
        type: 'expense' as const,
        amount: 428.5,
        merchant: 'Fresh Market Co.',
        note: 'Household groceries',
        account: 'Credit Card' as AccountType,
        date: `${currMonth}-06`,
      },
      {
        id: 'sample_tx_4',
        categoryId: 'sample_cat_dining',
        type: 'expense' as const,
        amount: 214.25,
        merchant: 'Bistro & Coffee',
        note: 'Dinner and weekend coffee',
        account: 'Credit Card' as AccountType,
        date: `${currMonth}-11`,
      },
      {
        id: 'sample_tx_5',
        categoryId: 'sample_cat_salary',
        type: 'income' as const,
        amount: 5400,
        merchant: 'Monthly Payroll',
        note: 'Previous month deposit',
        account: 'Checking' as AccountType,
        date: `${prevMonth}-01`,
      },
    ];

    for (const t of txs) {
      batch.set(doc(db, 'users', uid, 'transactions', t.id), {
        ownerId: uid,
        categoryId: t.categoryId,
        type: t.type,
        amount: t.amount,
        merchant: t.merchant,
        note: t.note,
        account: t.account,
        date: t.date,
        monthKey: t.date.slice(0, 7),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // 1 profile sentinel update (total 10 writes in batch)
    batch.update(doc(db, 'users', uid), {
      sampleSeeded: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
