import React, { useEffect, useState } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { SCHEMA_LIMITS, StudyTask, TaskInput, TaskPriority } from '../types/studora';
import { getTodayIsoDate, sanitizeTaskInput } from '../lib/validation';

interface TaskModalProps {
  open: boolean;
  initialTask: StudyTask | null;
  saving: boolean;
  onClose: () => void;
  onSave: (input: TaskInput) => Promise<void>;
}

const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = [
  { value: 'low', label: 'کم' },
  { value: 'medium', label: 'متوسط' },
  { value: 'high', label: 'زیاد' },
];

export function TaskModal({ open, initialTask, saving, onClose, onSave }: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [estimatedMinutes, setEstimatedMinutes] = useState(25);
  const [dueDate, setDueDate] = useState(getTodayIsoDate());
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    if (initialTask) {
      setTitle(initialTask.title);
      setSubject(initialTask.subject);
      setPriority(initialTask.priority);
      setEstimatedMinutes(initialTask.estimatedMinutes);
      setDueDate(initialTask.dueDate);
      setNotes(initialTask.notes);
    } else {
      setTitle('');
      setSubject('');
      setPriority('medium');
      setEstimatedMinutes(25);
      setDueDate(getTodayIsoDate());
      setNotes('');
    }
  }, [open, initialTask]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const { value, error } = sanitizeTaskInput({
      title,
      subject,
      priority,
      estimatedMinutes,
      dueDate,
      notes,
    });
    if (error) {
      setFormError(error);
      return;
    }
    try {
      await onSave(value);
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'ذخیره تسک ناموفق بود.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-700/70 bg-[#0F1624] p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4">
          <h2 id="task-modal-title" className="text-lg font-semibold text-white">
            {initialTask ? 'ویرایش تسک مطالعه' : 'افزودن تسک جدید'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200"
          >
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="task-title" className="block text-xs font-medium text-slate-300">
              عنوان تسک
            </label>
            <input
              id="task-title"
              type="text"
              required
              maxLength={SCHEMA_LIMITS.TASK_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثلاً مرور فصل ۳ ریاضی مهندسی"
              className="w-full rounded-lg border border-slate-700/80 bg-[#070B14] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus-visible:border-indigo-400 transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="task-subject" className="block text-xs font-medium text-slate-300">
                درس یا دسته‌بندی
              </label>
              <input
                id="task-subject"
                type="text"
                maxLength={SCHEMA_LIMITS.SUBJECT_MAX}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="مثلاً ریاضی"
                className="w-full rounded-lg border border-slate-700/80 bg-[#070B14] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus-visible:border-indigo-400 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-minutes" className="block text-xs font-medium text-slate-300">
                مدت تخمینی (دقیقه)
              </label>
              <input
                id="task-minutes"
                type="number"
                min={SCHEMA_LIMITS.ESTIMATED_MINUTES_MIN}
                max={SCHEMA_LIMITS.ESTIMATED_MINUTES_MAX}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700/80 bg-[#070B14] px-3 py-2.5 text-sm font-mono tabular-nums text-white focus:outline-none focus-visible:border-indigo-400 transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-300">اولویت</span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#070B14] border border-slate-800">
                {PRIORITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPriority(opt.value)}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      priority === opt.value
                        ? 'bg-indigo-500 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-due" className="block text-xs font-medium text-slate-300">
                تاریخ سررسید
              </label>
              <input
                id="task-due"
                type="date"
                dir="ltr"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-[#070B14] px-3 py-2 text-sm font-mono tabular-nums text-white focus:outline-none focus-visible:border-indigo-400 transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-notes" className="block text-xs font-medium text-slate-300">
              یادداشت اختیاری
            </label>
            <textarea
              id="task-notes"
              rows={3}
              maxLength={SCHEMA_LIMITS.NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="نکات کلیدی، شماره صفحات یا منابع مورد نیاز..."
              className="w-full rounded-lg border border-slate-700/80 bg-[#070B14] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus-visible:border-indigo-400 transition-colors resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200 text-sm font-medium px-4 py-2 transition-colors whitespace-nowrap"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 disabled:opacity-60 text-white text-sm font-medium px-5 py-2 transition-colors whitespace-nowrap"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{initialTask ? 'ذخیره تغییرات' : 'افزودن تسک'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
