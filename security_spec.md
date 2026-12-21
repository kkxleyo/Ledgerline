# Ledgerline Security Specification (Phase 0 TDD)

## 1. Data Invariants & Master Source of Truth

- **Ownership Root**: Every record lives under `/users/{userId}` and is strictly accessible only to the verified authenticated user whose `request.auth.uid == userId`.
- **PII Isolation**: `UserProfile` holds `email` and is readable/writable strictly by `isOwner(userId)` (`request.auth != null && request.auth.token.email_verified == true && request.auth.uid == userId`). No cross-user reads or collection listings on `/users`.
- **Relational Integrity**: A `Transaction` must reference a `categoryId` that exists under `/users/{userId}/categories/{categoryId}` (checked via `existsAfter` so both single writes and atomic sample-seed batches succeed while orphaned category references fail).
- **Temporal & Field Immutability**: `createdAt` and `ownerId`/`uid` are immutable after creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
- **No Shadow Fields**: Strict `hasAll` and `hasOnly` checks on create; named action branches with `diff(existing()).affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unverified Email Spoof**: User with `email_verified: false` tries to create `/users/u1/transactions/t1`. Must return `PERMISSION_DENIED`.
2. **Cross-User Read (PII Leak)**: User `u2` calls `get` on `/users/u1` or `list` on `/users/u1/transactions`. Must return `PERMISSION_DENIED`.
3. **Owner ID Spoofing**: User `u1` creates `/users/u1/categories/c1` with `ownerId: "u2"`. Must return `PERMISSION_DENIED`.
4. **Shadow Field Injection on Create**: User `u1` creates `/users/u1` with an extra field `isAdmin: true`. Must return `PERMISSION_DENIED`.
5. **Shadow Field Injection on Update**: User `u1` updates `/users/u1/categories/c1` adding `role: "superadmin"`. Must return `PERMISSION_DENIED`.
6. **ID Poisoning**: User `u1` creates `/users/u1/transactions/<150-char-id>` or `/users/u1/transactions/bad id!`. Must return `PERMISSION_DENIED`.
7. **Orphaned Category Reference**: User `u1` creates a transaction with `categoryId: "nonexistent_cat"`. Must return `PERMISSION_DENIED`.
8. **Invalid Monetary Value**: User `u1` creates a transaction with `amount: -50` or `amount: "100"`. Must return `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: User `u1` creates a goal with a hardcoded past `createdAt` instead of server `request.time`. Must return `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: User `u1` updates a transaction changing `ownerId` or `createdAt`. Must return `PERMISSION_DENIED`.
11. **Malformed Date / Month Key**: User `u1` creates a transaction with `date: "2026-12-05"` and `monthKey: "2025-01"` (mismatch) or `date: "12/05/2026"`. Must return `PERMISSION_DENIED`.
12. **Blanket String / Resource Exhaustion**: User `u1` creates a transaction with a 500-character `note` (max is 240) or invalid hex `color: "red"`. Must return `PERMISSION_DENIED`.
