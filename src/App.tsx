/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AppShell } from './components/AppShell';
import { AuthLanding } from './components/AuthLanding';
import { BudgetsView } from './components/BudgetsView';
import { CategoryModal } from './components/CategoryModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GoalModal } from './components/GoalModal';
import { GoalsView } from './components/GoalsView';
import { OverviewView } from './components/OverviewView';
import { SettingsView } from './components/SettingsView';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';
import { auth, googleProvider } from './lib/firebase';
import {
  contributeToGoal,
  createCategory,
  createGoal,
  createTransaction,
  deleteCategory,
  deleteGoal,
  deleteTransaction,
  ensureUserProfile,
  loadSampleBudget,
  subscribeCategories,
  subscribeGoals,
  subscribeTransactions,
  subscribeUserProfile,
  updateCategory,
  updateGoal,
  updateTransaction,
  updateUserPreferences,
} from './services/budgetService';
import {
  formatMonthLabel,
  getCurrentMonthKey,
  type AccountType,
  type BudgetCategory,
  type CurrencyCode,
  type NavSection,
  type SavingsGoal,
  type TransactionKind,
  type TransactionRecord,
  type UserProfile,
} from './types/budget';

function LedgerlineApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [runtimeError, setRuntimeError] = useState<Error | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [monthKey, setMonthKey] = useState<string>(getCurrentMonthKey());
  const [seeding, setSeeding] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modal states
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<BudgetCategory | null>(null);
  const [newCatDefaultKind, setNewCatDefaultKind] = useState<TransactionKind>('expense');

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);

  if (runtimeError) {
    throw runtimeError;
  }

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setCategories([]);
        setTransactions([]);
        setGoals([]);
        setDataLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid || !user) return;

    let cancelled = false;
    setDataLoading(true);

    let loadedCount = 0;
    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= 3 && !cancelled) {
        setDataLoading(false);
      }
    };

    const unsubs: (() => void)[] = [];

    ensureUserProfile(user)
      .then((ensured) => {
        if (cancelled) return;
        setProfile(ensured);

        unsubs.push(
          subscribeUserProfile(
            uid,
            (nextProfile) => setProfile(nextProfile),
            (err) => setRuntimeError(err)
          )
        );
        unsubs.push(
          subscribeCategories(
            uid,
            (items) => {
              setCategories(items);
              markLoaded();
            },
            (err) => setRuntimeError(err)
          )
        );
        unsubs.push(
          subscribeTransactions(
            uid,
            (items) => {
              setTransactions(items);
              markLoaded();
            },
            (err) => setRuntimeError(err)
          )
        );
        unsubs.push(
          subscribeGoals(
            uid,
            (items) => {
              setGoals(items);
              markLoaded();
            },
            (err) => setRuntimeError(err)
          )
        );
      })
      .catch((err) => {
        if (!cancelled) setRuntimeError(err instanceof Error ? err : new Error(String(err)));
      });

    return () => {
      cancelled = true;
      unsubs.forEach((u) => u());
    };
  }, [authReady, uid, user]);

  const handleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to sign in.';
      if (!message.includes('popup-closed-by-user')) {
        setAuthError(message);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveSection('overview');
  };

  const handleSaveTransaction = async (data: {
    id?: string;
    categoryId: string;
    type: TransactionKind;
    amount: number;
    merchant: string;
    note: string;
    account: AccountType;
    date: string;
  }) => {
    if (!uid) return;
    if (data.id) {
      await updateTransaction(uid, data.id, data);
      showToast('Transaction updated.');
    } else {
      await createTransaction(uid, data);
      setMonthKey(data.date.slice(0, 7));
      showToast('Transaction added.');
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!uid) return;
    await deleteTransaction(uid, id);
    showToast('Transaction deleted.');
  };

  const handleSaveCategory = async (data: {
    id?: string;
    name: string;
    kind: TransactionKind;
    monthlyLimit: number;
    color: string;
  }) => {
    if (!uid) return;
    if (data.id) {
      await updateCategory(uid, data.id, data);
      showToast('Category updated.');
    } else {
      await createCategory(uid, data);
      showToast('Category created.');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!uid) return;
    await deleteCategory(uid, id);
    showToast('Category deleted.');
  };

  const handleSaveGoal = async (data: {
    id?: string;
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    color: string;
  }) => {
    if (!uid) return;
    if (data.id) {
      await updateGoal(uid, data.id, data);
      showToast('Goal updated.');
    } else {
      await createGoal(uid, data);
      showToast('Goal created.');
    }
  };

  const handleContributeGoal = async (goal: SavingsGoal, addedAmount: number) => {
    if (!uid) return;
    await contributeToGoal(uid, goal.id, goal.currentAmount + addedAmount);
    showToast(`Added contribution to ${goal.name}.`);
  };

  const handleDeleteGoal = async (id: string) => {
    if (!uid) return;
    await deleteGoal(uid, id);
    showToast('Goal deleted.');
  };

  const handleLoadSample = async () => {
    if (!uid) return;
    setSeeding(true);
    try {
      await loadSampleBudget(uid);
      showToast('Sample budget loaded.');
    } catch (err) {
      setRuntimeError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setSeeding(false);
    }
  };

  const handleSavePreferences = async (updates: { displayName: string; currency: CurrencyCode }) => {
    if (!uid) return;
    await updateUserPreferences(uid, updates);
    showToast('Preferences saved.');
  };

  const linkedTransactionCount = useMemo(() => {
    if (!editingCat) return 0;
    return transactions.filter((t) => t.categoryId === editingCat.id).length;
  }, [editingCat, transactions]);

  const currency: CurrencyCode = profile?.currency || 'USD';

  const contextLabel =
    activeSection === 'overview' || activeSection === 'budgets'
      ? formatMonthLabel(monthKey, 'long')
      : activeSection === 'transactions'
        ? `${transactions.length} entries`
        : activeSection === 'goals'
          ? `${goals.length} targets`
          : currency;

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f7f8f9] flex items-center justify-center">
        <p className="text-sm text-gray-500">Loading Ledgerline...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthLanding onSignIn={handleSignIn} signingIn={signingIn} error={authError} />;
  }

  return (
    <AppShell
      activeSection={activeSection}
      onNavigate={setActiveSection}
      userDisplayName={profile?.displayName || user.displayName || 'Member'}
      userEmail={profile?.email || user.email || ''}
      contextLabel={contextLabel}
      onAddTransaction={() => {
        setEditingTx(null);
        setTxModalOpen(true);
      }}
      onSignOut={handleSignOut}
    >
      {dataLoading ? (
        <div className="space-y-6" aria-label="Loading budget data">
          <div className="h-24 bg-white border border-gray-200 rounded-lg animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 h-80 bg-white border border-gray-200 rounded-lg animate-pulse" />
            <div className="lg:col-span-4 h-80 bg-white border border-gray-200 rounded-lg animate-pulse" />
          </div>
        </div>
      ) : (
        <>
          {activeSection === 'overview' && (
            <OverviewView
              monthKey={monthKey}
              onChangeMonth={setMonthKey}
              categories={categories}
              transactions={transactions}
              currency={currency}
              sampleSeeded={Boolean(profile?.sampleSeeded)}
              seeding={seeding}
              onLoadSample={handleLoadSample}
              onAddTransaction={() => {
                setEditingTx(null);
                setTxModalOpen(true);
              }}
              onEditTransaction={(tx) => {
                setEditingTx(tx);
                setTxModalOpen(true);
              }}
              onViewAllTransactions={() => setActiveSection('transactions')}
              onManageBudgets={() => setActiveSection('budgets')}
            />
          )}

          {activeSection === 'transactions' && (
            <TransactionsView
              transactions={transactions}
              categories={categories}
              currency={currency}
              onAddTransaction={() => {
                setEditingTx(null);
                setTxModalOpen(true);
              }}
              onEditTransaction={(tx) => {
                setEditingTx(tx);
                setTxModalOpen(true);
              }}
            />
          )}

          {activeSection === 'budgets' && (
            <BudgetsView
              monthKey={monthKey}
              onChangeMonth={setMonthKey}
              categories={categories}
              transactions={transactions}
              currency={currency}
              onNewCategory={() => {
                setEditingCat(null);
                setNewCatDefaultKind('expense');
                setCatModalOpen(true);
              }}
              onEditCategory={(cat) => {
                setEditingCat(cat);
                setCatModalOpen(true);
              }}
            />
          )}

          {activeSection === 'goals' && (
            <GoalsView
              goals={goals}
              currency={currency}
              onNewGoal={() => {
                setEditingGoal(null);
                setGoalModalOpen(true);
              }}
              onEditGoal={(goal) => {
                setEditingGoal(goal);
                setGoalModalOpen(true);
              }}
              onContribute={handleContributeGoal}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              profile={profile}
              onSavePreferences={handleSavePreferences}
              onSignOut={handleSignOut}
              transactionCount={transactions.length}
              categoryCount={categories.length}
              goalCount={goals.length}
            />
          )}
        </>
      )}

      <TransactionModal
        open={txModalOpen}
        editingTransaction={editingTx}
        categories={categories}
        onClose={() => setTxModalOpen(false)}
        onSave={handleSaveTransaction}
        onDelete={handleDeleteTransaction}
        onRequestNewCategory={(kind) => {
          setEditingCat(null);
          setNewCatDefaultKind(kind);
          setCatModalOpen(true);
        }}
      />

      <CategoryModal
        open={catModalOpen}
        editingCategory={editingCat}
        defaultKind={newCatDefaultKind}
        linkedTransactionCount={linkedTransactionCount}
        onClose={() => setCatModalOpen(false)}
        onSave={handleSaveCategory}
        onDelete={handleDeleteCategory}
      />

      <GoalModal
        open={goalModalOpen}
        editingGoal={editingGoal}
        onClose={() => setGoalModalOpen(false)}
        onSave={handleSaveGoal}
        onDelete={handleDeleteGoal}
      />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-gray-900 text-white text-xs font-medium px-4 py-2.5 rounded-md shadow-md"
        >
          {toastMessage}
        </div>
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LedgerlineApp />
    </ErrorBoundary>
  );
}
