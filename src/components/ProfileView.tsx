import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MailCheck,
  RefreshCw,
} from 'lucide-react';
import { ProfileUpdateInput, SCHEMA_LIMITS, UserProfile } from '../types/studora';
import { sanitizeProfileUpdate } from '../lib/validation';
import { useAuth } from '../context/AuthContext';

interface ProfileViewProps {
  profile: UserProfile;
  onSaveProfile: (input: ProfileUpdateInput) => Promise<void>;
}

export function ProfileView({ profile, onSaveProfile }: ProfileViewProps) {
  const { user, resendVerificationEmail, refreshUserVerification } = useAuth();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [studyField, setStudyField] = useState(profile.studyField);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(profile.dailyGoalMinutes);
  const [focusDurationMinutes, setFocusDurationMinutes] = useState(profile.focusDurationMinutes);
  const [shortBreakMinutes, setShortBreakMinutes] = useState(profile.shortBreakMinutes);
  const [longBreakMinutes, setLongBreakMinutes] = useState(profile.longBreakMinutes);
  const [autoStartBreaks, setAutoStartBreaks] = useState(profile.autoStartBreaks);
  const [soundEnabled, setSoundEnabled] = useState(profile.soundEnabled);
  const [ambientStarsEnabled, setAmbientStarsEnabled] = useState(profile.ambientStarsEnabled);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setStudyField(profile.studyField);
    setDailyGoalMinutes(profile.dailyGoalMinutes);
    setFocusDurationMinutes(profile.focusDurationMinutes);
    setShortBreakMinutes(profile.shortBreakMinutes);
    setLongBreakMinutes(profile.longBreakMinutes);
    setAutoStartBreaks(profile.autoStartBreaks);
    setSoundEnabled(profile.soundEnabled);
    setAmbientStarsEnabled(profile.ambientStarsEnabled);
  }, [profile]);

  const handleCopyUid = async () => {
    try {
      await navigator.clipboard.writeText(profile.uid);
      setCopiedUid(true);
      window.setTimeout(() => setCopiedUid(false), 1800);
    } catch {
      // Clipboard may be restricted in some iframe contexts.
    }
  };

  const handleResendVerification = async () => {
    setVerifyBusy(true);
    setVerifyNotice(null);
    setErrorMessage(null);
    try {
      await resendVerificationEmail();
      setVerifyNotice('ایمیل تایید دوباره ارسال شد. صندوق ورودی و پوشه Spam را بررسی کنید.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'ارسال ایمیل تایید ناموفق بود.');
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleRefreshVerification = async () => {
    setVerifyBusy(true);
    setVerifyNotice(null);
    try {
      const verified = await refreshUserVerification();
      setVerifyNotice(
        verified ? 'ایمیل حساب شما با موفقیت تایید شده است.' : 'ایمیل هنوز تایید نشده است.'
      );
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSavedNotice(false);

    const { value, error } = sanitizeProfileUpdate({
      displayName,
      studyField,
      dailyGoalMinutes,
      focusDurationMinutes,
      shortBreakMinutes,
      longBreakMinutes,
      autoStartBreaks,
      soundEnabled,
      ambientStarsEnabled,
    });

    if (error) {
      setErrorMessage(error);
      return;
    }

    setSaving(true);
    try {
      await onSaveProfile(value);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'ذخیره تنظیمات ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-8">
      <div className="space-y-1 border-b border-slate-800/80 pb-5">
        <h1 className="text-2xl font-semibold text-white">پروفایل و تنظیمات حساب</h1>
        <p className="text-sm text-slate-400">
          اطلاعات شخصی و تنظیمات تایمر شما مستقیماً در فضای خصوصی حساب ذخیره می‌شوند.
        </p>
      </div>

      {/* Account Identity Overview */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0D1422]/80 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-white">هویت حساب کاربری</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="space-y-1">
            <p className="text-xs text-slate-400">ایمیل حساب</p>
            <p dir="ltr" className="text-right font-mono text-xs text-slate-200 break-all">
              {profile.email}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-400">شناسه یکتا (Firebase UID)</p>
            <div className="flex items-center gap-2">
              <p dir="ltr" className="font-mono text-xs text-slate-300 truncate">
                {profile.uid}
              </p>
              <button
                type="button"
                onClick={handleCopyUid}
                aria-label="کپی شناسه کاربری"
                className="inline-flex items-center gap-1 rounded border border-slate-700 hover:bg-slate-800 px-2 py-1 text-[11px] text-slate-300 transition-colors shrink-0"
              >
                {copiedUid ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedUid ? 'کپی شد' : 'کپی'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Email verification status */}
        <div className="pt-3 border-t border-slate-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <MailCheck
              className={`w-4 h-4 shrink-0 ${
                user?.emailVerified ? 'text-emerald-400' : 'text-amber-400'
              }`}
            />
            <span className={user?.emailVerified ? 'text-emerald-300' : 'text-amber-200'}>
              {user?.emailVerified ? 'ایمیل حساب تایید شده است.' : 'ایمیل حساب هنوز تایید نشده است.'}
            </span>
          </div>

          {!user?.emailVerified && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={verifyBusy}
                onClick={handleResendVerification}
                className="rounded-lg border border-slate-700 hover:bg-slate-800 text-xs text-slate-200 px-3 py-1.5 transition-colors whitespace-nowrap"
              >
                ارسال مجدد ایمیل تایید
              </button>
              <button
                type="button"
                disabled={verifyBusy}
                onClick={handleRefreshVerification}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs text-slate-200 px-3 py-1.5 transition-colors whitespace-nowrap"
              >
                <RefreshCw className={`w-3 h-3 ${verifyBusy ? 'animate-spin' : ''}`} />
                <span>بررسی وضعیت</span>
              </button>
            </div>
          )}
        </div>

        {verifyNotice && <p className="text-xs text-indigo-200">{verifyNotice}</p>}
      </section>

      {/* Editable Profile & Study Preferences */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-800/90 bg-[#0D1422]/80 p-6 space-y-6"
      >
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-white">اطلاعات شخصی</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="pref-name" className="block text-xs font-medium text-slate-300">
                نام نمایشی
              </label>
              <input
                id="pref-name"
                type="text"
                required
                maxLength={SCHEMA_LIMITS.DISPLAY_NAME_MAX}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-[#070B14] px-3 py-2.5 text-sm text-white focus:outline-none focus-visible:border-indigo-400 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pref-field" className="block text-xs font-medium text-slate-300">
                رشته یا هدف اصلی مطالعه
              </label>
              <input
                id="pref-field"
                type="text"
                maxLength={SCHEMA_LIMITS.STUDY_FIELD_MAX}
                value={studyField}
                onChange={(e) => setStudyField(e.target.value)}
                placeholder="مثلاً مهندسی کامپیوتر، کنکور، زبان"
                className="w-full rounded-lg border border-slate-700/80 bg-[#070B14] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus-visible:border-indigo-400 transition-colors"
              />
            </div>
          </div>
        </div>

        <div className="h-px bg-slate-800/80" />

        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-white">تنظیمات مطالعه و تایمر</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="pref-goal" className="block text-xs text-slate-400">
                هدف روزانه (دقیقه)
              </label>
              <input
                id="pref-goal"
                type="number"
                min={SCHEMA_LIMITS.DAILY_GOAL_MIN}
                max={SCHEMA_LIMITS.DAILY_GOAL_MAX}
                value={dailyGoalMinutes}
                onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700/80 bg-[#070B14] px-3 py-2 text-sm font-mono tabular-nums text-white focus:outline-none focus-visible:border-indigo-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pref-focus" className="block text-xs text-slate-400">
                تمرکز (دقیقه)
              </label>
              <input
                id="pref-focus"
                type="number"
                min={SCHEMA_LIMITS.FOCUS_MIN}
                max={SCHEMA_LIMITS.FOCUS_MAX}
                value={focusDurationMinutes}
                onChange={(e) => setFocusDurationMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700/80 bg-[#070B14] px-3 py-2 text-sm font-mono tabular-nums text-white focus:outline-none focus-visible:border-indigo-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pref-short" className="block text-xs text-slate-400">
                استراحت کوتاه (دقیقه)
              </label>
              <input
                id="pref-short"
                type="number"
                min={SCHEMA_LIMITS.SHORT_BREAK_MIN}
                max={SCHEMA_LIMITS.SHORT_BREAK_MAX}
                value={shortBreakMinutes}
                onChange={(e) => setShortBreakMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700/80 bg-[#070B14] px-3 py-2 text-sm font-mono tabular-nums text-white focus:outline-none focus-visible:border-indigo-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pref-long" className="block text-xs text-slate-400">
                استراحت بلند (دقیقه)
              </label>
              <input
                id="pref-long"
                type="number"
                min={SCHEMA_LIMITS.LONG_BREAK_MIN}
                max={SCHEMA_LIMITS.LONG_BREAK_MAX}
                value={longBreakMinutes}
                onChange={(e) => setLongBreakMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700/80 bg-[#070B14] px-3 py-2 text-sm font-mono tabular-nums text-white focus:outline-none focus-visible:border-indigo-400"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <label className="flex items-center gap-3 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={autoStartBreaks}
                onChange={(e) => setAutoStartBreaks(e.target.checked)}
                className="w-4 h-4 accent-indigo-500 rounded"
              />
              <span>شروع خودکار استراحت کوتاه پس از پایان جلسه تمرکز</span>
            </label>

            <label className="flex items-center gap-3 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => setSoundEnabled(e.target.checked)}
                className="w-4 h-4 accent-indigo-500 rounded"
              />
              <span>پخش زنگ آرام هنگام پایان تایمر</span>
            </label>

            <label className="flex items-center gap-3 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={ambientStarsEnabled}
                onChange={(e) => setAmbientStarsEnabled(e.target.checked)}
                className="w-4 h-4 accent-indigo-500 rounded"
              />
              <span>نمایش زمینه ستاره‌ای ملایم در فضای مطالعه</span>
            </label>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200"
          >
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-4 pt-2">
          <div>
            {savedNotice && (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 text-xs text-emerald-300"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>تغییرات در حساب شما ذخیره شد.</span>
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 disabled:opacity-60 text-white text-sm font-medium px-5 py-2.5 transition-colors whitespace-nowrap"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>ذخیره تغییرات</span>
          </button>
        </div>
      </form>
    </div>
  );
}
