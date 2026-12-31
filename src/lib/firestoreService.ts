import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  FocusSession,
  FocusSessionInput,
  ProfileUpdateInput,
  SCHEMA_LIMITS,
  StudyTask,
  TaskInput,
  UserProfile,
} from '../types/studora';
import { db, handleFirestoreError, OperationType } from './firebase';
import { sanitizeFocusSessionInput, sanitizeProfileUpdate, sanitizeTaskInput } from './validation';

const MAX_TASKS_QUERY = 200;
const MAX_SESSIONS_QUERY = 200;

const inFlightProfiles = new Map<string, Promise<UserProfile>>();

export async function getOrCreateUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
}): Promise<UserProfile> {
  const existingPromise = inFlightProfiles.get(params.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = (async (): Promise<UserProfile> => {
    const path = `users/${params.uid}`;
    const ref = doc(db, 'users', params.uid);

    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data();
        return {
          uid: String(data.uid ?? params.uid),
          email: String(data.email ?? params.email),
          displayName: String(data.displayName ?? params.displayName),
          studyField: String(data.studyField ?? ''),
          dailyGoalMinutes: Number(data.dailyGoalMinutes ?? 120),
          focusDurationMinutes: Number(data.focusDurationMinutes ?? 25),
          shortBreakMinutes: Number(data.shortBreakMinutes ?? 5),
          longBreakMinutes: Number(data.longBreakMinutes ?? 15),
          autoStartBreaks: Boolean(data.autoStartBreaks ?? false),
          soundEnabled: Boolean(data.soundEnabled ?? true),
          ambientStarsEnabled: Boolean(data.ambientStarsEnabled ?? true),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      }

      const safeName =
        params.displayName.trim().slice(0, SCHEMA_LIMITS.DISPLAY_NAME_MAX) ||
        params.email.split('@')[0]?.slice(0, SCHEMA_LIMITS.DISPLAY_NAME_MAX) ||
        'کاربر استودورا';

      const newProfile = {
        uid: params.uid,
        email: params.email.trim().slice(0, SCHEMA_LIMITS.EMAIL_MAX),
        displayName: safeName,
        studyField: '',
        dailyGoalMinutes: 120,
        focusDurationMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        autoStartBreaks: false,
        soundEnabled: true,
        ambientStarsEnabled: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(ref, newProfile);
      const createdSnap = await getDoc(ref);
      const saved = createdSnap.data();

      return {
        uid: String(saved?.uid ?? params.uid),
        email: String(saved?.email ?? newProfile.email),
        displayName: String(saved?.displayName ?? newProfile.displayName),
        studyField: String(saved?.studyField ?? ''),
        dailyGoalMinutes: Number(saved?.dailyGoalMinutes ?? 120),
        focusDurationMinutes: Number(saved?.focusDurationMinutes ?? 25),
        shortBreakMinutes: Number(saved?.shortBreakMinutes ?? 5),
        longBreakMinutes: Number(saved?.longBreakMinutes ?? 15),
        autoStartBreaks: Boolean(saved?.autoStartBreaks ?? false),
        soundEnabled: Boolean(saved?.soundEnabled ?? true),
        ambientStarsEnabled: Boolean(saved?.ambientStarsEnabled ?? true),
        createdAt: saved?.createdAt ?? null,
        updatedAt: saved?.updatedAt ?? null,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      inFlightProfiles.delete(params.uid);
    }
  })();

  inFlightProfiles.set(params.uid, promise);
  return promise;
}

export function subscribeToUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      onData({
        uid: String(data.uid ?? uid),
        email: String(data.email ?? ''),
        displayName: String(data.displayName ?? 'کاربر استودورا'),
        studyField: String(data.studyField ?? ''),
        dailyGoalMinutes: Number(data.dailyGoalMinutes ?? 120),
        focusDurationMinutes: Number(data.focusDurationMinutes ?? 25),
        shortBreakMinutes: Number(data.shortBreakMinutes ?? 5),
        longBreakMinutes: Number(data.longBreakMinutes ?? 15),
        autoStartBreaks: Boolean(data.autoStartBreaks ?? false),
        soundEnabled: Boolean(data.soundEnabled ?? true),
        ambientStarsEnabled: Boolean(data.ambientStarsEnabled ?? true),
        createdAt: data.createdAt ?? null,
        updatedAt: data.updatedAt ?? null,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function updateUserProfile(uid: string, input: ProfileUpdateInput): Promise<void> {
  const sanitized = sanitizeProfileUpdate(input);
  if (sanitized.error) {
    throw new Error(sanitized.error);
  }
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: sanitized.value.displayName,
      studyField: sanitized.value.studyField,
      dailyGoalMinutes: sanitized.value.dailyGoalMinutes,
      focusDurationMinutes: sanitized.value.focusDurationMinutes,
      shortBreakMinutes: sanitized.value.shortBreakMinutes,
      longBreakMinutes: sanitized.value.longBreakMinutes,
      autoStartBreaks: sanitized.value.autoStartBreaks,
      soundEnabled: sanitized.value.soundEnabled,
      ambientStarsEnabled: sanitized.value.ambientStarsEnabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToTasks(
  uid: string,
  onData: (tasks: StudyTask[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = `users/${uid}/tasks`;
  const q = query(
    collection(db, 'users', uid, 'tasks'),
    where('ownerId', '==', uid),
    limit(MAX_TASKS_QUERY)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: StudyTask[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? uid),
          title: String(data.title ?? ''),
          subject: String(data.subject ?? ''),
          priority:
            data.priority === 'low' || data.priority === 'medium' || data.priority === 'high'
              ? data.priority
              : 'medium',
          status: data.status === 'completed' ? 'completed' : 'active',
          estimatedMinutes: Number(data.estimatedMinutes ?? 25),
          dueDate: String(data.dueDate ?? ''),
          notes: String(data.notes ?? ''),
          completedAt: data.completedAt ?? null,
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      items.sort((a, b) => (b.createdAt?.toMillis() ?? Date.now()) - (a.createdAt?.toMillis() ?? Date.now()));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createTask(uid: string, input: TaskInput): Promise<string> {
  const sanitized = sanitizeTaskInput(input);
  if (sanitized.error) {
    throw new Error(sanitized.error);
  }
  const path = `users/${uid}/tasks`;
  try {
    const docRef = await addDoc(collection(db, 'users', uid, 'tasks'), {
      ownerId: uid,
      title: sanitized.value.title,
      subject: sanitized.value.subject,
      priority: sanitized.value.priority,
      status: 'active',
      estimatedMinutes: sanitized.value.estimatedMinutes,
      dueDate: sanitized.value.dueDate,
      notes: sanitized.value.notes,
      completedAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTaskDetails(
  uid: string,
  taskId: string,
  input: TaskInput
): Promise<void> {
  const sanitized = sanitizeTaskInput(input);
  if (sanitized.error) {
    throw new Error(sanitized.error);
  }
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      title: sanitized.value.title,
      subject: sanitized.value.subject,
      priority: sanitized.value.priority,
      estimatedMinutes: sanitized.value.estimatedMinutes,
      dueDate: sanitized.value.dueDate,
      notes: sanitized.value.notes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleTaskStatus(
  uid: string,
  taskId: string,
  nextStatus: 'active' | 'completed'
): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      status: nextStatus,
      completedAt: nextStatus === 'completed' ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTask(uid: string, taskId: string): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToFocusSessions(
  uid: string,
  onData: (sessions: FocusSession[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = `users/${uid}/focusSessions`;
  const q = query(
    collection(db, 'users', uid, 'focusSessions'),
    where('ownerId', '==', uid),
    limit(MAX_SESSIONS_QUERY)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: FocusSession[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? uid),
          taskId: String(data.taskId ?? ''),
          taskTitle: String(data.taskTitle ?? ''),
          subject: String(data.subject ?? ''),
          mode:
            data.mode === 'short_break' || data.mode === 'long_break' || data.mode === 'focus'
              ? data.mode
              : 'focus',
          durationMinutes: Number(data.durationMinutes ?? 25),
          createdAt: data.createdAt ?? null,
        };
      });
      items.sort((a, b) => (b.createdAt?.toMillis() ?? Date.now()) - (a.createdAt?.toMillis() ?? Date.now()));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function recordFocusSession(
  uid: string,
  input: FocusSessionInput
): Promise<string> {
  const clean = sanitizeFocusSessionInput(input);
  const path = `users/${uid}/focusSessions`;
  try {
    const docRef = await addDoc(collection(db, 'users', uid, 'focusSessions'), {
      ownerId: uid,
      taskId: clean.taskId,
      taskTitle: clean.taskTitle,
      subject: clean.subject,
      mode: clean.mode,
      durationMinutes: clean.durationMinutes,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteFocusSession(uid: string, sessionId: string): Promise<void> {
  const path = `users/${uid}/focusSessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'focusSessions', sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
