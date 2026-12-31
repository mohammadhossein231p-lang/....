import { Timestamp } from 'firebase/firestore';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'active' | 'completed';
export type FocusMode = 'focus' | 'short_break' | 'long_break';
export type AppView = 'dashboard' | 'planner' | 'focus' | 'archive' | 'profile';

export const SCHEMA_LIMITS = {
  UID_MAX: 128,
  EMAIL_MIN: 3,
  EMAIL_MAX: 254,
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 80,
  STUDY_FIELD_MAX: 80,
  DAILY_GOAL_MIN: 15,
  DAILY_GOAL_MAX: 720,
  FOCUS_MIN: 5,
  FOCUS_MAX: 120,
  SHORT_BREAK_MIN: 1,
  SHORT_BREAK_MAX: 30,
  LONG_BREAK_MIN: 5,
  LONG_BREAK_MAX: 60,
  TASK_TITLE_MIN: 1,
  TASK_TITLE_MAX: 140,
  SUBJECT_MAX: 60,
  ESTIMATED_MINUTES_MIN: 5,
  ESTIMATED_MINUTES_MAX: 480,
  DUE_DATE_MAX: 10,
  NOTES_MAX: 600,
  SESSION_DURATION_MIN: 1,
  SESSION_DURATION_MAX: 180,
} as const;

export const SCHEMA_PATTERNS = {
  ID: /^[a-zA-Z0-9_\-]+$/,
  OPTIONAL_ID: /^$|^[a-zA-Z0-9_\-]+$/,
  EMAIL: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
  DUE_DATE: /^$|^\d{4}-\d{2}-\d{2}$/,
} as const;

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  studyField: string;
  dailyGoalMinutes: number;
  focusDurationMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  autoStartBreaks: boolean;
  soundEnabled: boolean;
  ambientStarsEnabled: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface StudyTask {
  id: string;
  ownerId: string;
  title: string;
  subject: string;
  priority: TaskPriority;
  status: TaskStatus;
  estimatedMinutes: number;
  dueDate: string;
  notes: string;
  completedAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TaskInput {
  title: string;
  subject: string;
  priority: TaskPriority;
  estimatedMinutes: number;
  dueDate: string;
  notes: string;
}

export interface FocusSession {
  id: string;
  ownerId: string;
  taskId: string;
  taskTitle: string;
  subject: string;
  mode: FocusMode;
  durationMinutes: number;
  createdAt: Timestamp | null;
}

export interface FocusSessionInput {
  taskId: string;
  taskTitle: string;
  subject: string;
  mode: FocusMode;
  durationMinutes: number;
}

export interface ProfileUpdateInput {
  displayName: string;
  studyField: string;
  dailyGoalMinutes: number;
  focusDurationMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  autoStartBreaks: boolean;
  soundEnabled: boolean;
  ambientStarsEnabled: boolean;
}
