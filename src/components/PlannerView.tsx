import { useMemo, useState } from 'react';
import { Check, Pencil, Play, Plus, Search, Trash2 } from 'lucide-react';
import { StudyTask } from '../types/studora';
import { formatPersianDate, getTodayIsoDate, toPersianDigits } from '../lib/validation';

interface PlannerViewProps {
  tasks: StudyTask[];
  loading: boolean;
  onAddTask: () => void;
  onEditTask: (task: StudyTask) => void;
  onDeleteTask: (task: StudyTask) => void;
  onToggleTask: (task: StudyTask) => void;
  onStartFocusWithTask: (task: StudyTask) => void;
}

type PlannerFilter = 'all' | 'today' | 'high';

const PRIORITY_TEXT: Record<StudyTask['priority'], { label: string; color: string }> = {
  high: { label: 'زیاد', color: 'text-rose-300' },
  medium: { label: 'متوسط', color: 'text-amber-300' },
  low: { label: 'کم', color: 'text-slate-400' },
};

export function PlannerView({
  tasks,
  loading,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onToggleTask,
  onStartFocusWithTask,
}: PlannerViewProps) {
  const [filter, setFilter] = useState<PlannerFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const todayIso = getTodayIsoDate();

  const activeTasks = useMemo(() => tasks.filter((t) => t.status === 'active'), [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeTasks.filter((task) => {
      if (filter === 'today' && task.dueDate !== todayIso) return false;
      if (filter === 'high' && task.priority !== 'high') return false;
      if (
        q &&
        !task.title.toLowerCase().includes(q) &&
        !task.subject.toLowerCase().includes(q) &&
        !task.notes.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeTasks, filter, searchQuery, todayIso]);

  const totalMinutes = filteredTasks.reduce((sum, t) => sum + t.estimatedMinutes, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-white">برنامه‌ریز مطالعه</h1>
          <p className="text-xs text-slate-400 tabular-nums">
            {toPersianDigits(filteredTasks.length)} تسک فعال · مجموع تخمینی{' '}
            {toPersianDigits(totalMinutes)} دقیقه
          </p>
        </div>
        <button
          type="button"
          onClick={onAddTask}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium px-4 py-2 transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>تسک جدید</span>
        </button>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0D1422] border border-slate-800">
          {(
            [
              { id: 'all', label: 'همه فعال' },
              { id: 'today', label: 'امروز' },
              { id: 'high', label: 'اولویت زیاد' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === item.id
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو در عنوان یا درس..."
            className="w-full rounded-lg border border-slate-800 bg-[#0D1422] pr-9 pl-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus-visible:border-indigo-400 transition-colors"
          />
        </div>
      </div>

      {/* Task List */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0D1422]/80 overflow-hidden">
        {loading ? (
          <div className="divide-y divide-slate-800/70">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-4 flex items-center gap-3 animate-pulse">
                <div className="w-5 h-5 rounded border border-slate-700 bg-slate-800/70" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-2/5 rounded bg-slate-800" />
                  <div className="h-3 w-1/3 rounded bg-slate-800/60" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-200">
              {activeTasks.length === 0
                ? 'برنامه‌ریز شما هنوز خالی است.'
                : 'تسکی مطابق با فیلتر یا جستجوی فعلی پیدا نشد.'}
            </p>
            <p className="text-xs text-slate-400">
              {activeTasks.length === 0
                ? 'با افزودن اولین تسک، برنامه مطالعه شخصی خود را در حساب ابری بسازید.'
                : 'عبارت جستجو را پاک کنید یا فیلتر را به «همه فعال» تغییر دهید.'}
            </p>
            {activeTasks.length === 0 ? (
              <button
                type="button"
                onClick={onAddTask}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-medium px-4 py-2 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن اولین تسک</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearchQuery('');
                }}
                className="inline-flex items-center rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200 text-xs font-medium px-4 py-2 transition-colors"
              >
                پاک کردن فیلترها
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-800/70">
            {filteredTasks.map((task) => {
              const priority = PRIORITY_TEXT[task.priority];
              return (
                <li
                  key={task.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-slate-800/25 transition-colors"
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task)}
                      aria-label={`علامت‌گذاری ${task.title} به‌عنوان انجام‌شده`}
                      className="mt-0.5 w-5 h-5 rounded border border-slate-600 hover:border-emerald-400 flex items-center justify-center shrink-0 transition-colors"
                    >
                      <Check className="w-3 h-3 text-transparent hover:text-emerald-400 transition-colors" />
                    </button>

                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-medium text-white break-words">{task.title}</p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                        {task.subject && <span>{task.subject}</span>}
                        {task.subject && <span aria-hidden="true">·</span>}
                        <span className={priority.color}>اولویت {priority.label}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {toPersianDigits(task.estimatedMinutes)} دقیقه
                        </span>
                        {task.dueDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              سررسید {formatPersianDate(task.dueDate)}
                            </span>
                          </>
                        )}
                      </div>
                      {task.notes && (
                        <p className="text-xs text-slate-400 leading-relaxed pt-1 line-clamp-2">
                          {task.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 mr-8 sm:mr-0 shrink-0">
                    <button
                      type="button"
                      onClick={() => onStartFocusWithTask(task)}
                      title="شروع جلسه تمرکز برای این تسک"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 hover:border-indigo-400/60 hover:text-indigo-200 px-2.5 py-1.5 text-xs text-slate-200 transition-colors whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>تمرکز</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditTask(task)}
                      aria-label={`ویرایش ${task.title}`}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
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
        )}
      </div>
    </div>
  );
}
