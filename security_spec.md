# STUDORA Firestore Security Specification

## 1. Data Invariants
1. **Strict Per-UID Ownership**: Every user document lives at `users/{uid}` where `uid == request.auth.uid`. No user may read, list, create, update, or delete another user's profile or subcollections.
2. **No Cross-User Listing**: Listing `/users` is strictly denied (`allow list: if false;`) to prevent account enumeration and PII exposure.
3. **Parent Gate (Master Gate)**: Creating or updating documents inside `users/{uid}/tasks/{taskId}` or `users/{uid}/focusSessions/{sessionId}` requires the parent `users/{uid}` profile document to exist.
4. **Immutable Ownership & Timestamps**: `uid`, `email`, `ownerId`, and `createdAt` cannot be modified after creation. All server timestamps (`createdAt`, `updatedAt`, and `completedAt` on completion) must equal `request.time`.
5. **No Shadow Fields**: Every `create` verifies exact `hasAll` + `hasOnly` keys. Every `update` uses action-based `affectedKeys().hasOnly(...)` allowlists.
6. **Immutable Focus Log**: `focusSessions` records cannot be mutated (`allow update: if false;`), only created, read, listed by owner, or deleted by owner.
7. **Defensive Field Bounds**: Every string and number enforces exact bounds matching `firebase-blueprint.json` and client validators. Every single-doc ID matches `^[a-zA-Z0-9_\-]+$` (length <= 128).

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-UID Profile Read**: User B attempts `get /users/userA`. Expected: `PERMISSION_DENIED`.
2. **User Collection Enumeration**: User B attempts `list /users`. Expected: `PERMISSION_DENIED`.
3. **Spoofed Profile UID on Create**: User A creates `/users/userA` with `{ uid: "userB", ... }`. Expected: `PERMISSION_DENIED`.
4. **Shadow Field Injection on Profile**: User A creates `/users/userA` with extra key `{ isAdmin: true }`. Expected: `PERMISSION_DENIED`.
5. **Immutable Email Mutation**: User A updates `/users/userA` changing `email` to `"attacker@example.com"`. Expected: `PERMISSION_DENIED`.
6. **Client-Forged Timestamp on Create**: User A creates `/users/userA/tasks/t1` with `createdAt: 2020-01-01T00:00:00Z`. Expected: `PERMISSION_DENIED`.
7. **Cross-UID Task Read/List**: User B attempts `list /users/userA/tasks` or `get /users/userA/tasks/t1`. Expected: `PERMISSION_DENIED`.
8. **Spoofed Task ownerId**: User A creates `/users/userA/tasks/t1` with `{ ownerId: "userB" }`. Expected: `PERMISSION_DENIED`.
9. **Value Poisoning on Task Update**: User A updates `title` with a 500-character string (limit 140) or non-string boolean. Expected: `PERMISSION_DENIED`.
10. **Invalid Status Transition on Create**: User A creates a task with `status: "completed"` and `completedAt: null`. Expected: `PERMISSION_DENIED`.
11. **Focus Session Tampering**: User A attempts `update /users/userA/focusSessions/s1` changing `durationMinutes: 180`. Expected: `PERMISSION_DENIED`.
12. **ID Poisoning**: User A attempts `create /users/userA/tasks/bad$id!with*spaces` or a 200-char ID. Expected: `PERMISSION_DENIED`.
