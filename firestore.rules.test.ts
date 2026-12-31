/**
 * STUDORA Firestore Security Rules Contract Tests
 * Mirrors the "Dirty Dozen" adversarial payloads defined in security_spec.md.
 * Run against the Firebase Local Emulator with @firebase/rules-unit-testing if installed locally.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  actorUid: string | null;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
  rationale: string;
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Cross-UID profile read',
    actorUid: 'userB',
    operation: 'get',
    path: 'users/userA',
    expected: 'PERMISSION_DENIED',
    rationale: 'isOwner(uid) rejects reads where request.auth.uid !== uid.',
  },
  {
    id: 2,
    name: 'User collection enumeration',
    actorUid: 'userB',
    operation: 'list',
    path: 'users',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow list: if false prevents scraping user emails/profiles.',
  },
  {
    id: 3,
    name: 'Spoofed profile UID on create',
    actorUid: 'userA',
    operation: 'create',
    path: 'users/userA',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidUserProfile enforces data.uid == request.auth.uid && data.uid == uid.',
  },
  {
    id: 4,
    name: 'Shadow field injection on profile',
    actorUid: 'userA',
    operation: 'create',
    path: 'users/userA',
    expected: 'PERMISSION_DENIED',
    rationale: 'hasOnly allowlist rejects unexpected fields like isAdmin.',
  },
  {
    id: 5,
    name: 'Immutable email mutation',
    actorUid: 'userA',
    operation: 'update',
    path: 'users/userA',
    expected: 'PERMISSION_DENIED',
    rationale: 'incoming().email == existing().email blocks email changes.',
  },
  {
    id: 6,
    name: 'Client-forged timestamp on task create',
    actorUid: 'userA',
    operation: 'create',
    path: 'users/userA/tasks/task_1',
    expected: 'PERMISSION_DENIED',
    rationale: 'incoming().createdAt == request.time blocks forged timestamps.',
  },
  {
    id: 7,
    name: 'Cross-UID task list',
    actorUid: 'userB',
    operation: 'list',
    path: 'users/userA/tasks',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow list enforces isOwner(uid) && resource.data.ownerId == request.auth.uid.',
  },
  {
    id: 8,
    name: 'Spoofed task ownerId',
    actorUid: 'userA',
    operation: 'create',
    path: 'users/userA/tasks/task_2',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidStudyTask enforces data.ownerId == request.auth.uid && data.ownerId == uid.',
  },
  {
    id: 9,
    name: 'Value poisoning on task update',
    actorUid: 'userA',
    operation: 'update',
    path: 'users/userA/tasks/task_1',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidStudyTask enforces title length <= 140 and strict types on update.',
  },
  {
    id: 10,
    name: 'Invalid status on task create',
    actorUid: 'userA',
    operation: 'create',
    path: 'users/userA/tasks/task_3',
    expected: 'PERMISSION_DENIED',
    rationale: 'Tasks must be created with status active and completedAt null.',
  },
  {
    id: 11,
    name: 'Focus session tampering',
    actorUid: 'userA',
    operation: 'update',
    path: 'users/userA/focusSessions/session_1',
    expected: 'PERMISSION_DENIED',
    rationale: 'Focus sessions are append-only historical logs (allow update: if false).',
  },
  {
    id: 12,
    name: 'ID poisoning',
    actorUid: 'userA',
    operation: 'create',
    path: 'users/userA/tasks/bad$id!with*spaces',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId enforces ^[a-zA-Z0-9_\\-]+$ and max length 128.',
  },
];
