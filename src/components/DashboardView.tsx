import { ArrowLeft, Check, Plus, Play } from 'lucide-react';
import { AppView, FocusSession, StudyTask, UserProfile } from '../types/studora';
import {
  formatMinutesPersian,
  formatPersianDate,
  formatPersianTime,
  getTodayIsoDate,
  toPersianDigits,
} from '../lib/validation';

interface DashboardViewProps {
  profile: UserProfile;
  tasks: StudyTask[];
  sessions: FocusSession[];
  loading: boolean;
  onAddTask: () => void;
  onNavigate: (view: AppView) => void;
  onToggleTask: (task: StudyTask) => void;
  onStartFocusWithTask: (task: StudyTask) => void;
}

const PRIORITY_LABELS: Record<StudyTask['priority'], { label: string; className: string }> = {
  high: { label: 'اولویت زیاد', className: 'text-rose-300' },
  medium: { label: 'اولویت متوسط', className: 'text-amber-300' },
  low: { label: 'اولویت کم', className: 'text-slate-400' },
};

function isSameLocalDay(ts: Date | null): boolean {
  if (!ts) return false;
  const now = new Date();
  return (
    ts.getFullYear() === now.getFullYear() &&
    ts.getMonth() === now.getMonth() &&
    ts.getDate() === now.getDate()
  );
}

export function DashboardView({
  profile,
  tasks,
  sessions,
  loading,
  onAddTask,
  onNavigate,
  onToggleTask,
  onStartFocusWithTask,
}: DashboardViewProps) {
  const activeTasks = tasks.filter((t) => t.status === 'active');
  const completedTasks = tasks.filter((t) => t.status === 'completed');

  const todayFocusMinutes = sessions
    .filter((s) => s.mode === 'focus' && isSameLocalDay(s.createdAt?.toDate() ?? null))
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const goalProgress = Math.min(
    100,
    Math.round((todayFocusMinutes / Math.max(1, profile.dailyGoalMinutes)) * 100)
  );

  const todayIso = getTodayIsoDate();
  const priorityTasks = [...activeTasks]
    .sort((a, b) => {
      const rank = { high: 0, medium: 1, low: 2 };
      if (rank[a.priority] !== rank[b.priority]) return rank[a.priority] - rank[b.priority];
      if (a.dueDate === todayIso && b.dueDate !== todayIso) return -1;
      if (b.dueDate === todayIso && a.dueDate !== todayIso) return 1;
      return 0;
    })
    .slice(0, 5);

  const recentSessions = sessions.slice(0, 5);

  return (
    <div className="space-y-10">
      {/* Greeting Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            سلام، {profile.displayName}
          </h1>
          <p className="text-sm text-slate-400">
            {profile.studyField ? `${profile.studyField} · ` : ''}
            {formatPersianDate(new Date())}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('focus')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700/80 hover:bg-slate-800/70 text-slate-100 text-sm font-medium px-4 py-2 transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4" />
            <span>شروع تمرکز</span>
          </button>
          <button
            type="button"
            onClick={onAddTask}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium px-4 py-2 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>تسک جدید</span>
          </button>
        </div>
      </section>

      {/* Summary Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800/90 bg-[#0D1422]/80 p-5 space-y-2">
          <p className="text-xs text-slate-400">تمرکز امروز</p>
          <p className="text-2xl font-semibold text-white tabular-nums">
            {toPersianDigits(todayFocusMinutes)}
            <span className="text-sm font-normal text-slate-400 mr-1.5">دقیقه</span>
          </p>
          <p className="text-xs text-slate-400 tabular-nums">
            از هدف {toPersianDigits(profile.dailyGoalMinutes)} دقیقه
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0D1422]/80 p-5 space-y-2">
          <p className="text-xs text-slate-400">پیشرفت هدف روزانه</p>
          <p className="text-2xl font-semibold text-white tabular-nums">
            {toPersianDigits(goalProgress)}٪
          </p>
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-indigo-400 rounded-full transition-transform duration-300 origin-right"
              style={{ width: `${goalProgress}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0D1422]/80 p-5 space-y-2">
          <p className="text-xs text-slate-400">تسک‌های فعال</p>
          <p className="text-2xl font-semibold text-white tabular-nums">
            {toPersianDigits(activeTasks.length)}
          </p>
          <p className="text-xs text-slate-400">در صف برنامه‌ریز شما</p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0D1422]/80 p-5 space-y-2">
          <p className="text-xs text-slate-400">تسک‌های انجام‌شده</p>
          <p className="text-2xl font-semibold text-white tabular-nums">
            {toPersianDigits(completedTasks.length)}
          </p>
          <p className="text-xs text-slate-400 tabular-nums">
            {toPersianDigits(sessions.filter((s) => s.mode === 'focus').length)} جلسه تمرکز ثبت‌شده
          </p>
        </div>
      </section>

      {/* Main Split Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Priority Tasks */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-white">اولویت‌های بعدی</h2>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-300 hover:text-indigo-200 transition-colors whitespace-nowrap"
            >
              <span>مشاهده برنامه‌ریز</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#0D1422]/80 overflow-hidden">
            {loading ? (
              <div className="divide-y divide-slate-800/70">
                {[1, 2, 3].map((row) => (
                  <div key={row} className="p-4 flex items-center gap-3 animate-pulse">
                    <div className="w-5 h-5 rounded border border-slate-700 bg-slate-800/70" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-2/5 rounded bg-slate-800" />
                      <div className="h-3 w-1/4 rounded bg-slate-800/60" />
                    </div>
                  </div>
                ))}
              </div>
            ) : priorityTasks.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm text-slate-300">هنوز تسک فعالی در برنامه‌ریز خود ندارید.</p>
                <p className="text-xs text-slate-500">
                  اولین تسک مطالعه را اضافه کنید تا در حساب شخصی شما ذخیره شود.
                </p>
                <button
                  type="button"
                  onClick={onAddTask}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-medium px-4 py-2 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>افزودن اولین تسک</span>
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-800/70">
                {priorityTasks.map((task) => {
                  const pr = PRIORITY_LABELS[task.priority];
                  return (
                    <li
                      key={task.id}
                      className="p-4 flex items-center gap-3 hover:bg-slate-800/30 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTask(task)}
                        aria-label={`تکمیل تسک ${task.title}`}
                        className="w-5 h-5 rounded border border-slate-600 hover:border-indigo-400 flex items-center justify-center shrink-0 transition-colors"
                      >
                        {task.status === 'completed' && (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-sm font-medium text-slate-100 truncate">{task.title}</p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                          {task.subject && <span>{task.subject}</span>}
                          {task.subject && <span aria-hidden="true">·</span>}
                          <span className={pr.className}>{pr.label}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {toPersianDigits(task.estimatedMinutes)} دقیقه
                          </span>
                          {task.dueDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{formatPersianDate(task.dueDate)}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onStartFocusWithTask(task)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 hover:border-indigo-400/60 hover:text-indigo-200 px-2.5 py-1.5 text-xs text-slate-300 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Play className="w-3 h-3" />
                        <span>تمرکز</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Recent Focus Sessions */}
        <section className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-white">آخرین جلسات تمرکز</h2>
            <button
              type="button"
              onClick={() => onNavigate('archive')}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-300 hover:text-indigo-200 transition-colors whitespace-nowrap"
            >
              <span>آرشیو کامل</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#0D1422]/80 overflow-hidden">
            {loading ? (
              <div className="divide-y divide-slate-800/70">
                {[1, 2, 3].map((row) => (
                  <div key={row} className="p-4 flex items-center justify-between animate-pulse">
                    <div className="h-3.5 w-1/2 rounded bg-slate-800" />
                    <div className="h-3.5 w-16 rounded bg-slate-800/60" />
                  </div>
                ))}
              </div>
            ) : recentSessions.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm text-slate-300">هنوز جلسه تمرکزی ثبت نشده است.</p>
                <p className="text-xs text-slate-500">
                  پس از پایان هر تایمر تمرکز، سابقه آن اینجا ذخیره می‌شود.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('focus')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-100 text-xs font-medium px-4 py-2 transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>شروع اولین جلسه</span>
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-800/70">
                {recentSessions.map((session) => {
                  const dateObj = session.createdAt?.toDate() ?? null;
                  const modeLabel =
                    session.mode === 'focus'
                      ? 'تمرکز عمیق'
                      : session.mode === 'short_break'
                        ? 'استراحت کوتاه'
                        : 'استراحت بلند';
                  return (
                    <li
                      key={session.id}
                      className="p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-medium text-slate-100 truncate">
                          {session.taskTitle || modeLabel}
                        </p>
                        <p className="text-xs text-slate-400">
                          {modeLabel}
                          {session.subject ? ` · ${session.subject}` : ''}
                          {' · '}
                          <span className="tabular-nums">
                            {formatPersianDate(dateObj)} {formatPersianTime(dateObj)}
                          </span>
                        </p>
                      </div>
                      <span className="text-xs font-medium text-indigo-300 tabular-nums whitespace-nowrap shrink-0">
                        {formatMinutesPersian(session.durationMinutes)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
