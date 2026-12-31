import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

type AuthMode = 'login' | 'register' | 'reset';

const BACKDROP_URL = '/src/assets/images/cosmic_minimal_backdrop_1798734717545.jpg';

export function AuthScreen() {
  const { loginWithGoogle, loginWithEmail, registerWithEmail, sendResetPasswordEmail } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'ورود با گوگل ناموفق بود.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('لطفاً یک آدرس ایمیل معتبر وارد کنید.');
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await sendResetPasswordEmail(trimmedEmail);
        setSuccessMessage('لینک بازیابی رمز عبور به ایمیل شما ارسال شد. صندوق ورودی را بررسی کنید.');
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : 'ارسال لینک بازیابی ناموفق بود.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setErrorMessage('رمز عبور باید حداقل ۶ کاراکتر باشد.');
      return;
    }

    if (mode === 'register') {
      if (!displayName.trim()) {
        setErrorMessage('لطفاً نام خود را وارد کنید.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('رمز عبور و تکرار آن یکسان نیستند.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(trimmedEmail, password);
      } else {
        await registerWithEmail(displayName.trim(), trimmedEmail, password);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'عملیات ناموفق بود.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div dir="rtl" className="relative min-h-screen w-full bg-[#070B14] text-slate-100 flex items-center justify-center overflow-hidden">
      {/* Background image with measured scrim */}
      <img
        src={BACKDROP_URL}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070B14]/80 via-[#070B14]/70 to-[#070B14]/92"
      />

      <main className="relative z-10 w-full max-w-5xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Editorial Intro Column */}
        <section className="lg:col-span-6 space-y-6 text-right">
          <div className="space-y-3">
            <h1 className="text-4xl lg:text-5xl font-semibold tracking-tight text-white [text-wrap:balance]">
              استودورا
            </h1>
            <p className="text-lg text-slate-300 leading-relaxed max-w-md">
              فضای آرام و شخصی برای برنامه‌ریزی مطالعه، ثبت جلسات تمرکز عمیق و پیگیری پیشرفت روزانه.
            </p>
          </div>

          <div className="h-px w-20 bg-slate-700/80" />

          <div className="space-y-4 text-sm text-slate-300 max-w-md">
            <div className="flex items-start gap-3">
              <span className="font-mono text-xs text-indigo-300 pt-0.5 tabular-nums">۰۱</span>
              <p className="leading-relaxed">
                هر کاربر دارای حساب مستقل و شناسه اختصاصی است؛ تسک‌ها و جلسات شما فقط در حساب خودتان نمایش داده می‌شوند.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <span className="font-mono text-xs text-indigo-300 pt-0.5 tabular-nums">۰۲</span>
              <p className="leading-relaxed">
                تمامی داده‌های برنامه‌ریزی، آرشیو کارهای انجام‌شده و تنظیمات تایمر به‌صورت ابری ذخیره و بعد از ورود مجدد بازیابی می‌شوند.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <span className="font-mono text-xs text-indigo-300 pt-0.5 tabular-nums">۰۳</span>
              <p className="leading-relaxed">
                دسترسی سایر کاربران به پروفایل، ایمیل یا تاریخچه مطالعه شما در سطح قوانین امنیتی پایگاه داده مسدود است.
              </p>
            </div>
          </div>
        </section>

        {/* Auth Form Column */}
        <section className="lg:col-span-6 w-full max-w-md mx-auto lg:mr-auto lg:ml-0">
          <div className="rounded-2xl border border-slate-700/60 bg-[#0D1422]/90 backdrop-blur-md p-6 sm:p-8 space-y-6">
            {/* Mode Switcher */}
            {mode !== 'reset' ? (
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#070B14]/80 border border-slate-800/80">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ورود به حساب
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ثبت‌نام جدید
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-white">بازیابی رمز عبور</h2>
                <p className="text-xs text-slate-400">
                  ایمیل حساب خود را وارد کنید تا لینک تغییر رمز ارسال شود.
                </p>
              </div>
            )}

            {/* Alerts */}
            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200 leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200 leading-relaxed"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Email/Password Form */}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {mode === 'register' && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-name" className="block text-xs font-medium text-slate-300">
                    نام نمایشی
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-name"
                      type="text"
                      autoComplete="name"
                      maxLength={80}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="مثلاً سارا محمدی"
                      className="w-full rounded-lg border border-slate-700/80 bg-[#070B14]/80 pr-10 pl-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus-visible:border-indigo-400 transition-colors"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300">
                  ایمیل
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-email"
                    type="email"
                    dir="ltr"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-lg border border-slate-700/80 bg-[#070B14]/80 pr-10 pl-3 py-2.5 text-sm text-left text-white placeholder:text-slate-500 focus:outline-none focus-visible:border-indigo-400 transition-colors"
                  />
                </div>
              </div>

              {mode !== 'reset' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300">
                      رمز عبور
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="text-xs text-indigo-300 hover:text-indigo-200 transition-colors"
                      >
                        فراموشی رمز عبور؟
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-lg border border-slate-700/80 bg-[#070B14]/80 pr-10 pl-10 py-2.5 text-sm text-left text-white placeholder:text-slate-500 focus:outline-none focus-visible:border-indigo-400 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'register' && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-confirm" className="block text-xs font-medium text-slate-300">
                    تکرار رمز عبور
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-confirm"
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-lg border border-slate-700/80 bg-[#070B14]/80 pr-10 pl-3 py-2.5 text-sm text-left text-white placeholder:text-slate-500 focus:outline-none focus-visible:border-indigo-400 transition-colors"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || googleLoading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 disabled:opacity-60 text-white text-sm font-medium py-2.5 px-4 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {mode === 'login'
                    ? 'ورود با ایمیل'
                    : mode === 'register'
                      ? 'ساخت حساب کاربری'
                      : 'ارسال لینک بازیابی'}
                </span>
              </button>

              {mode === 'reset' && (
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="w-full text-center text-xs text-slate-400 hover:text-slate-200 transition-colors py-1"
                >
                  بازگشت به صفحه ورود
                </button>
              )}
            </form>

            {mode !== 'reset' && (
              <>
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-800" />
                  <span className="text-xs text-slate-500">یا</span>
                  <div className="h-px flex-1 bg-slate-800" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={googleLoading || submitting}
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-slate-700/80 bg-[#0A101D] hover:bg-slate-800/80 disabled:opacity-60 text-slate-100 text-sm font-medium py-2.5 px-4 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
                >
                  {googleLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12z"
                      />
                    </svg>
                  )}
                  <span>ورود سریع با حساب گوگل</span>
                </button>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
