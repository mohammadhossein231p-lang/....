import {
  FocusSessionInput,
  ProfileUpdateInput,
  SCHEMA_LIMITS,
  SCHEMA_PATTERNS,
  TaskInput,
} from '../types/studora';

export function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function sanitizeTaskInput(input: TaskInput): { value: TaskInput; error: string | null } {
  const title = input.title.trim().slice(0, SCHEMA_LIMITS.TASK_TITLE_MAX);
  const subject = input.subject.trim().slice(0, SCHEMA_LIMITS.SUBJECT_MAX);
  const notes = input.notes.trim().slice(0, SCHEMA_LIMITS.NOTES_MAX);
  const dueDate = input.dueDate.trim();
  const estimatedMinutes = clampNumber(
    input.estimatedMinutes,
    SCHEMA_LIMITS.ESTIMATED_MINUTES_MIN,
    SCHEMA_LIMITS.ESTIMATED_MINUTES_MAX,
    25
  );

  if (title.length < SCHEMA_LIMITS.TASK_TITLE_MIN) {
    return { value: { ...input, title, subject, notes, dueDate, estimatedMinutes }, error: 'عنوان تسک نمی‌تواند خالی باشد.' };
  }

  if (!SCHEMA_PATTERNS.DUE_DATE.test(dueDate)) {
    return {
      value: { ...input, title, subject, notes, dueDate: '', estimatedMinutes },
      error: 'فرمت تاریخ سررسید نامعتبر است (YYYY-MM-DD).',
    };
  }

  const priority =
    input.priority === 'low' || input.priority === 'medium' || input.priority === 'high'
      ? input.priority
      : 'medium';

  return {
    value: {
      title,
      subject,
      priority,
      estimatedMinutes,
      dueDate,
      notes,
    },
    error: null,
  };
}

export function sanitizeProfileUpdate(
  input: ProfileUpdateInput
): { value: ProfileUpdateInput; error: string | null } {
  const displayName = input.displayName.trim().slice(0, SCHEMA_LIMITS.DISPLAY_NAME_MAX);
  const studyField = input.studyField.trim().slice(0, SCHEMA_LIMITS.STUDY_FIELD_MAX);

  if (displayName.length < SCHEMA_LIMITS.DISPLAY_NAME_MIN) {
    return {
      value: { ...input, displayName, studyField },
      error: 'نام نمایشی نمی‌تواند خالی باشد.',
    };
  }

  const dailyGoalMinutes = clampNumber(
    input.dailyGoalMinutes,
    SCHEMA_LIMITS.DAILY_GOAL_MIN,
    SCHEMA_LIMITS.DAILY_GOAL_MAX,
    120
  );
  const focusDurationMinutes = clampNumber(
    input.focusDurationMinutes,
    SCHEMA_LIMITS.FOCUS_MIN,
    SCHEMA_LIMITS.FOCUS_MAX,
    25
  );
  const shortBreakMinutes = clampNumber(
    input.shortBreakMinutes,
    SCHEMA_LIMITS.SHORT_BREAK_MIN,
    SCHEMA_LIMITS.SHORT_BREAK_MAX,
    5
  );
  const longBreakMinutes = clampNumber(
    input.longBreakMinutes,
    SCHEMA_LIMITS.LONG_BREAK_MIN,
    SCHEMA_LIMITS.LONG_BREAK_MAX,
    15
  );

  return {
    value: {
      displayName,
      studyField,
      dailyGoalMinutes,
      focusDurationMinutes,
      shortBreakMinutes,
      longBreakMinutes,
      autoStartBreaks: Boolean(input.autoStartBreaks),
      soundEnabled: Boolean(input.soundEnabled),
      ambientStarsEnabled: Boolean(input.ambientStarsEnabled),
    },
    error: null,
  };
}

export function sanitizeFocusSessionInput(input: FocusSessionInput): FocusSessionInput {
  const rawTaskId = input.taskId.trim();
  const taskId = SCHEMA_PATTERNS.OPTIONAL_ID.test(rawTaskId)
    ? rawTaskId.slice(0, SCHEMA_LIMITS.UID_MAX)
    : '';
  const mode =
    input.mode === 'focus' || input.mode === 'short_break' || input.mode === 'long_break'
      ? input.mode
      : 'focus';

  return {
    taskId,
    taskTitle: input.taskTitle.trim().slice(0, SCHEMA_LIMITS.TASK_TITLE_MAX),
    subject: input.subject.trim().slice(0, SCHEMA_LIMITS.SUBJECT_MAX),
    mode,
    durationMinutes: clampNumber(
      input.durationMinutes,
      SCHEMA_LIMITS.SESSION_DURATION_MIN,
      SCHEMA_LIMITS.SESSION_DURATION_MAX,
      25
    ),
  };
}

export function toPersianDigits(input: string | number): string {
  const map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(input).replace(/\d/g, (digit) => map[Number(digit)] ?? digit);
}

export function formatMinutesPersian(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) return `${toPersianDigits(safe)} دقیقه`;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (m === 0) return `${toPersianDigits(h)} ساعت`;
  return `${toPersianDigits(h)} ساعت و ${toPersianDigits(m)} دقیقه`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatPersianDate(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return '—';
  const date = typeof dateInput === 'string' ? new Date(`${dateInput}T00:00:00`) : dateInput;
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatPersianTime(dateInput: Date | null | undefined): string {
  if (!dateInput || Number.isNaN(dateInput.getTime())) return '—';
  return new Intl.DateTimeFormat('fa-IR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(dateInput);
}
