import { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { FocusSession, StudyTask } from '../types/studora';
import {
  formatMinutesPersian,
  formatPersianDate,
  formatPersianTime,
  toPersianDigits,
} from '../lib/validation';

interface ArchiveViewProps {
  tasks: StudyTask[];
  sessions: FocusSession[];
  loading: boolean;
  onReopenTask: (task: StudyTask) => void;
  onDeleteTask: (task: StudyTask) => void;
  onDeleteSession: (session: FocusSession) => void;
}

export function ArchiveView({
  tasks,
  sessions,
  loading,
  onReopenTask,
  onDeleteTask,
  onDeleteSession,
}: ArchiveViewProps) {
  const [tab, setTab] = useState<'tasks' | 'sessions'>('tasks');

  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const totalFocusMinutes = sessions
    .filter((s) => s.mode === 'focus')
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-white">آرشیو و تاریخچه</h1>
          <p className="text-xs text-slate-400 tabular-nums">
            {toPersianDigits(completedTasks.length)} تسک تکمیل‌شده ·{' '}
            {formatMinutesPersian(totalFocusMinutes)} تمرکز ثبت‌شده
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0D1422] border border-slate-800">
          <button
            type="button"
            onClick={() => setTab('tasks')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'tasks' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            تسک‌های انجام‌شده ({toPersianDigits(completedTasks.length)})
          </button>
          <button
            type="button"
            onClick={() => setTab('sessions')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'sessions'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            جلسات تمرکز ({toPersianDigits(sessions.length)})
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800/90 bg-[#0D1422]/80 overflow-hidden">
        {loading ? (
          <div className="divide-y divide-slate-800/70">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 flex items-center justify-between animate-pulse">
                <div className="h-4 w-1/3 rounded bg-slate-800" />
                <div className="h-3.5 w-20 rounded bg-slate-800/60" />
              </div>
            ))}
          </div>
        ) : tab === 'tasks' ? (
          completedTasks.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-200">
                هنوز هیچ تسکی تکمیل نشده است.
              </p>
              <p className="text-xs text-slate-400">
                وقتی تسکی را در برنامه‌ریز یا داشبورد تیک بزنید، به‌طور خودکار به اینجا منتقل می‌شود.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-800/70">
              {completedTasks.map((task) => {
                const completedDate = task.completedAt?.toDate() ?? null;
                return (
                  <li
                    key={task.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-medium text-slate-300 line-through break-words">
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-400">
                        {task.subject ? `${task.subject} · ` : ''}
                        <span className="tabular-nums">
                          {toPersianDigits(task.estimatedMinutes)} دقیقه
                        </span>
                        {completedDate && (
                          <>
                            {' · '}
                            <span className="tabular-nums">
                              تکمیل در {formatPersianDate(completedDate)}
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onReopenTask(task)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs text-slate-200 px-3 py-1.5 transition-colors whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>بازگردانی</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task)}
                        aria-label={`حذف ${task.title}`}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        ) : sessions.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-200">
              تاریخچه جلسات تمرکز شما خالی است.
            </p>
            <p className="text-xs text-slate-400">
              پس از پایان یا ثبت دستی یک جلسه در بخش تایمر تمرکز، اطلاعات آن اینجا نمایش داده می‌شود.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="border-b border-slate-800 text-xs text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-medium">جلسه / تسک</th>
                  <th className="py-3 px-4 font-medium">نوع</th>
                  <th className="py-3 px-4 font-medium">مدت</th>
                  <th className="py-3 px-4 font-medium">زمان ثبت</th>
                  <th className="py-3 px-4 font-medium text-left">اقدام</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {sessions.map((session) => {
                  const dt = session.createdAt?.toDate() ?? null;
                  const modeLabel =
                    session.mode === 'focus'
                      ? 'تمرکز عمیق'
                      : session.mode === 'short_break'
                        ? 'استراحت کوتاه'
                        : 'استراحت بلند';
                  return (
                    <tr key={session.id} className="hover:bg-slate-800/25 transition-colors">
                      <td className="py-3 px-4 text-slate-100">
                        <p className="font-medium">{session.taskTitle || 'جلسه آزاد'}</p>
                        {session.subject && (
                          <p className="text-xs text-slate-400">{session.subject}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-300 whitespace-nowrap">
                        {modeLabel}
                      </td>
                      <td className="py-3 px-4 text-xs text-indigo-300 tabular-nums whitespace-nowrap">
                        {formatMinutesPersian(session.durationMinutes)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-400 tabular-nums whitespace-nowrap">
                        {formatPersianDate(dt)} · {formatPersianTime(dt)}
                      </td>
                      <td className="py-3 px-4 text-left">
                        <button
                          type="button"
                          onClick={() => onDeleteSession(session)}
                          aria-label="حذف جلسه"
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
