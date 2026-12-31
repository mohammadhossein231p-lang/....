import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { AppHeader } from './components/AppHeader';
import { ArchiveView } from './components/ArchiveView';
import { AuthScreen } from './components/AuthScreen';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FocusTimerView } from './components/FocusTimerView';
import { PlannerView } from './components/PlannerView';
import { ProfileView } from './components/ProfileView';
import { TaskModal } from './components/TaskModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { extractFriendlyFirestoreError } from './lib/firebase';
import {
  createTask,
  deleteFocusSession,
  deleteTask,
  recordFocusSession,
  subscribeToFocusSessions,
  subscribeToTasks,
  toggleTaskStatus,
  updateTaskDetails,
  updateUserProfile,
} from './lib/firestoreService';
import {
  AppView,
  FocusSession,
  FocusSessionInput,
  ProfileUpdateInput,
  StudyTask,
  TaskInput,
} from './types/studora';

function StudoraWorkspace() {
  const { user, profile, authReady, profileLoading, profileError, logout, retryProfileLoad } =
    useAuth();

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
  const [taskSaving, setTaskSaving] = useState(false);

  const [focusTaskId, setFocusTaskId] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'task'; item: StudyTask }
    | { kind: 'session'; item: FocusSession }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid || !profile) {
      setTasks([]);
      setSessions([]);
      setSyncError(null);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    setSyncError(null);

    let tasksLoaded = false;
    let sessionsLoaded = false;

    const markLoaded = () => {
      if (tasksLoaded && sessionsLoaded) {
        setDataLoading(false);
      }
    };

    const unsubTasks = subscribeToTasks(
      uid,
      (nextTasks) => {
        setTasks(nextTasks);
        tasksLoaded = true;
        markLoaded();
      },
      (err) => {
        setSyncError(extractFriendlyFirestoreError(err));
        tasksLoaded = true;
        markLoaded();
      }
    );

    const unsubSessions = subscribeToFocusSessions(
      uid,
      (nextSessions) => {
        setSessions(nextSessions);
        sessionsLoaded = true;
        markLoaded();
      },
      (err) => {
        setSyncError(extractFriendlyFirestoreError(err));
        sessionsLoaded = true;
        markLoaded();
      }
    );

    return () => {
      unsubTasks();
      unsubSessions();
    };
  }, [authReady, uid, Boolean(profile)]);

  const handleOpenAddTask = useCallback(() => {
    setEditingTask(null);
    setTaskModalOpen(true);
  }, []);

  const handleOpenEditTask = useCallback((task: StudyTask) => {
    setEditingTask(task);
    setTaskModalOpen(true);
  }, []);

  const handleSaveTask = useCallback(
    async (input: TaskInput) => {
      if (!uid) return;
      setTaskSaving(true);
      setSyncError(null);
      try {
        if (editingTask) {
          await updateTaskDetails(uid, editingTask.id, input);
        } else {
          await createTask(uid, input);
        }
      } catch (err) {
        const message = extractFriendlyFirestoreError(err);
        setSyncError(message);
        throw new Error(message);
      } finally {
        setTaskSaving(false);
      }
    },
    [uid, editingTask]
  );

  const handleToggleTask = useCallback(
    async (task: StudyTask) => {
      if (!uid) return;
      setSyncError(null);
      try {
        const nextStatus = task.status === 'completed' ? 'active' : 'completed';
        await toggleTaskStatus(uid, task.id, nextStatus);
      } catch (err) {
        setSyncError(extractFriendlyFirestoreError(err));
      }
    },
    [uid]
  );

  const handleStartFocusWithTask = useCallback((task: StudyTask) => {
    setFocusTaskId(task.id);
    setActiveView('focus');
  }, []);

  const handleRecordSession = useCallback(
    async (input: FocusSessionInput) => {
      if (!uid) return;
      setSyncError(null);
      try {
        await recordFocusSession(uid, input);
      } catch (err) {
        const message = extractFriendlyFirestoreError(err);
        setSyncError(message);
        throw new Error(message);
      }
    },
    [uid]
  );

  const handleSaveProfile = useCallback(
    async (input: ProfileUpdateInput) => {
      if (!uid) return;
      setSyncError(null);
      try {
        await updateUserProfile(uid, input);
      } catch (err) {
        const message = extractFriendlyFirestoreError(err);
        setSyncError(message);
        throw new Error(message);
      }
    },
    [uid]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!uid || !deleteTarget) return;
    setDeleting(true);
    setSyncError(null);
    try {
      if (deleteTarget.kind === 'task') {
        await deleteTask(uid, deleteTarget.item.id);
      } else {
        await deleteFocusSession(uid, deleteTarget.item.id);
      }
      setDeleteTarget(null);
    } catch (err) {
      setSyncError(extractFriendlyFirestoreError(err));
    } finally {
      setDeleting(false);
    }
  }, [uid, deleteTarget]);

  const handleLogout = useCallback(async () => {
    setLoggingOut(true);
    try {
      await logout();
      setActiveView('dashboard');
      setFocusTaskId('');
      setTaskModalOpen(false);
      setEditingTask(null);
      setDeleteTarget(null);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'خروج از حساب ناموفق بود.');
    } finally {
      setLoggingOut(false);
    }
  }, [logout]);

  if (!authReady) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#070B14] text-slate-200 flex flex-col items-center justify-center gap-3 p-6"
      >
        <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
        <p className="text-sm text-slate-400">در حال بررسی وضعیت حساب کاربری...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  if (profileLoading && !profile) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#070B14] text-slate-200 flex flex-col items-center justify-center gap-3 p-6"
      >
        <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
        <p className="text-sm text-slate-400">در حال بارگذاری پروفایل و اطلاعات حساب شما...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#070B14] text-slate-100 flex items-center justify-center p-6"
      >
        <div className="w-full max-w-md rounded-2xl border border-slate-700/70 bg-[#0F1624] p-6 space-y-4">
          <div className="flex items-start gap-2.5 text-rose-300">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h1 className="text-base font-semibold text-white">بارگذاری پروفایل ناموفق بود</h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                {profileError || 'ارتباط با پایگاه داده ابری برقرار نشد.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={retryProfileLoad}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-medium px-4 py-2 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تلاش مجدد</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200 text-xs font-medium px-4 py-2 transition-colors"
            >
              خروج از حساب
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeTasks = tasks.filter((t) => t.status === 'active');

  return (
    <div
      dir="rtl"
      className={`min-h-screen bg-[#070B14] text-slate-100 flex flex-col ${
        profile.ambientStarsEnabled ? 'cosmic-starfield' : ''
      }`}
    >
      <AppHeader
        activeView={activeView}
        onNavigate={setActiveView}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {syncError && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{syncError}</span>
            </div>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              className="text-rose-300 hover:text-white whitespace-nowrap"
            >
              بستن
            </button>
          </div>
        )}

        {activeView === 'dashboard' && (
          <DashboardView
            profile={profile}
            tasks={tasks}
            sessions={sessions}
            loading={dataLoading}
            onAddTask={handleOpenAddTask}
            onNavigate={setActiveView}
            onToggleTask={handleToggleTask}
            onStartFocusWithTask={handleStartFocusWithTask}
          />
        )}

        {activeView === 'planner' && (
          <PlannerView
            tasks={tasks}
            loading={dataLoading}
            onAddTask={handleOpenAddTask}
            onEditTask={handleOpenEditTask}
            onDeleteTask={(item) => setDeleteTarget({ kind: 'task', item })}
            onToggleTask={handleToggleTask}
            onStartFocusWithTask={handleStartFocusWithTask}
          />
        )}

        {activeView === 'focus' && (
          <FocusTimerView
            profile={profile}
            activeTasks={activeTasks}
            initialTaskId={focusTaskId}
            onRecordSession={handleRecordSession}
          />
        )}

        {activeView === 'archive' && (
          <ArchiveView
            tasks={tasks}
            sessions={sessions}
            loading={dataLoading}
            onReopenTask={handleToggleTask}
            onDeleteTask={(item) => setDeleteTarget({ kind: 'task', item })}
            onDeleteSession={(item) => setDeleteTarget({ kind: 'session', item })}
          />
        )}

        {activeView === 'profile' && (
          <ProfileView profile={profile} onSaveProfile={handleSaveProfile} />
        )}
      </main>

      <footer className="border-t border-slate-800/70 py-5 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>استودورا · فضای مطالعه و تمرکز شخصی</span>
          <span>داده‌ها فقط در حساب کاربری شما ذخیره می‌شوند</span>
        </div>
      </footer>

      <TaskModal
        open={taskModalOpen}
        initialTask={editingTask}
        saving={taskSaving}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.kind === 'task' ? 'حذف تسک مطالعه' : 'حذف سابقه جلسه'}
        description={
          deleteTarget?.kind === 'task'
            ? `آیا از حذف «${deleteTarget.item.title}» مطمئن هستید؟ این عملیات قابل بازگشت نیست.`
            : 'آیا از حذف این جلسه از تاریخچه تمرکز مطمئن هستید؟'
        }
        confirmLabel="حذف"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <StudoraWorkspace />
      </AuthProvider>
    </ErrorBoundary>
  );
}
