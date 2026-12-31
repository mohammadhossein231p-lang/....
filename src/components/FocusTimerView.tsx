import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Pause, Play, RotateCcw, Save } from 'lucide-react';
import { FocusMode, FocusSessionInput, StudyTask, UserProfile } from '../types/studora';
import { toPersianDigits } from '../lib/validation';

interface FocusTimerViewProps {
  profile: UserProfile;
  activeTasks: StudyTask[];
  initialTaskId: string;
  onRecordSession: (input: FocusSessionInput) => Promise<void>;
}

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.15);
  } catch {
    // Audio playback optional if blocked by browser policy.
  }
}

function getDurationForMode(mode: FocusMode, profile: UserProfile): number {
  if (mode === 'short_break') return profile.shortBreakMinutes;
  if (mode === 'long_break') return profile.longBreakMinutes;
  return profile.focusDurationMinutes;
}

export function FocusTimerView({
  profile,
  activeTasks,
  initialTaskId,
  onRecordSession,
}: FocusTimerViewProps) {
  const [mode, setMode] = useState<FocusMode>('focus');
  const [selectedTaskId, setSelectedTaskId] = useState(initialTaskId);
  const [secondsLeft, setSecondsLeft] = useState(profile.focusDurationMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const completedRef = useRef(false);

  const totalSeconds = getDurationForMode(mode, profile) * 60;
  const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft);
  const elapsedMinutes = Math.floor(elapsedSeconds / 60);

  useEffect(() => {
    if (initialTaskId) {
      setSelectedTaskId(initialTaskId);
    }
  }, [initialTaskId]);

  // Reset timer duration if user updates preferences while stopped at initial time.
  useEffect(() => {
    if (!isRunning) {
      setSecondsLeft(getDurationForMode(mode, profile) * 60);
    }
  }, [
    mode,
    profile.focusDurationMinutes,
    profile.shortBreakMinutes,
    profile.longBreakMinutes,
  ]);

  const persistSession = async (sessionMode: FocusMode, durationMinutes: number) => {
    const task = activeTasks.find((t) => t.id === selectedTaskId);
    setSaving(true);
    setErrorMessage(null);
    try {
      await onRecordSession({
        taskId: task?.id ?? '',
        taskTitle: task?.title ?? '',
        subject: task?.subject ?? '',
        mode: sessionMode,
        durationMinutes: Math.max(1, Math.min(180, durationMinutes)),
      });
      setStatusMessage(`جلسه ${toPersianDigits(durationMinutes)} دقیقه‌ای در حساب شما ثبت شد.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'ثبت جلسه تمرکز ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  useEffect(() => {
    if (secondsLeft === 0 && isRunning && !completedRef.current) {
      completedRef.current = true;
      setIsRunning(false);
      if (profile.soundEnabled) playGentleChime();
      const duration = getDurationForMode(mode, profile);
      void persistSession(mode, duration).then(() => {
        if (mode === 'focus' && profile.autoStartBreaks) {
          setMode('short_break');
          setSecondsLeft(profile.shortBreakMinutes * 60);
          completedRef.current = false;
          setIsRunning(true);
        }
      });
    }
    if (secondsLeft > 0) {
      completedRef.current = false;
    }
  }, [secondsLeft, isRunning, mode, profile]);

  const handleModeChange = (nextMode: FocusMode) => {
    setIsRunning(false);
    setStatusMessage(null);
    setErrorMessage(null);
    setMode(nextMode);
    setSecondsLeft(getDurationForMode(nextMode, profile) * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    setStatusMessage(null);
    setErrorMessage(null);
    setSecondsLeft(getDurationForMode(mode, profile) * 60);
  };

  const handleManualSave = async () => {
    if (elapsedMinutes < 1) {
      setErrorMessage('حداقل ۱ دقیقه باید سپری شده باشد تا جلسه ثبت شود.');
      return;
    }
    setIsRunning(false);
    await persistSession(mode, elapsedMinutes);
    setSecondsLeft(getDurationForMode(mode, profile) * 60);
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const progressRatio = totalSeconds > 0 ? (totalSeconds - secondsLeft) / totalSeconds : 0;

  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressRatio);

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="text-center space-y-1.5">
        <h1 className="text-2xl font-semibold text-white">تایمر تمرکز عمیق</h1>
        <p className="text-sm text-slate-400">
          جلسات تکمیل‌شده به‌صورت خودکار در حساب ابری شما ذخیره می‌شوند.
        </p>
      </div>

      {/* Mode Selector */}
      <div className="flex items-center justify-center">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0D1422] border border-slate-800">
          {(
            [
              { id: 'focus', label: `تمرکز (${toPersianDigits(profile.focusDurationMinutes)} د)` },
              { id: 'short_break', label: `استراحت کوتاه (${toPersianDigits(profile.shortBreakMinutes)} د)` },
              { id: 'long_break', label: `استراحت بلند (${toPersianDigits(profile.longBreakMinutes)} د)` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleModeChange(item.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === item.id
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cosmic Minimal Timer Ring */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0D1422]/80 p-8 sm:p-10 flex flex-col items-center gap-8">
        <div className="relative w-64 h-64 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 256 256" aria-hidden="true">
            <circle
              cx="128"
              cy="128"
              r={radius}
              fill="none"
              stroke="rgba(51, 65, 85, 0.45)"
              strokeWidth="6"
            />
            <circle
              cx="128"
              cy="128"
              r={radius}
              fill="none"
              stroke={mode === 'focus' ? '#818CF8' : '#34D399'}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-500 ease-linear"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5">
            <span
              dir="ltr"
              className="font-mono text-5xl font-medium tracking-tight text-white tabular-nums"
            >
              {formattedTime}
            </span>
            <span className="text-xs text-slate-400">
              {mode === 'focus'
                ? 'زمان تمرکز'
                : mode === 'short_break'
                  ? 'استراحت کوتاه'
                  : 'استراحت بلند'}
            </span>
          </div>
        </div>

        {/* Linked Task Selector */}
        <div className="w-full max-w-sm space-y-1.5">
          <label htmlFor="focus-task" className="block text-xs font-medium text-slate-400">
            اتصال به تسک مطالعه (اختیاری)
          </label>
          <select
            id="focus-task"
            value={selectedTaskId}
            onChange={(e) => setSelectedTaskId(e.target.value)}
            className="w-full rounded-lg border border-slate-700/80 bg-[#070B14] px-3 py-2.5 text-sm text-white focus:outline-none focus-visible:border-indigo-400 transition-colors"
          >
            <option value="">جلسه آزاد (بدون تسک مشخص)</option>
            {activeTasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
                {task.subject ? ` (${task.subject})` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setStatusMessage(null);
              setErrorMessage(null);
              setIsRunning((r) => !r);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium px-6 py-2.5 transition-colors whitespace-nowrap"
          >
            {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isRunning ? 'توقف موقت' : 'شروع'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200 text-sm font-medium px-4 py-2.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>بازنشانی</span>
          </button>

          <button
            type="button"
            onClick={handleManualSave}
            disabled={saving || elapsedMinutes < 1}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 hover:bg-slate-800 disabled:opacity-45 text-slate-200 text-sm font-medium px-4 py-2.5 transition-colors whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'در حال ثبت...' : 'ثبت جلسه'}</span>
          </button>
        </div>

        {statusMessage && (
          <div
            role="status"
            className="inline-flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3.5 py-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <p role="alert" className="text-xs text-rose-300 text-center">
            {errorMessage}
          </p>
        )}
      </div>
    </div>
  );
}
