import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'خطای غیرمنتظره‌ای در برنامه رخ داد.',
    };
  }

  override componentDidCatch(error: Error): void {
    console.error('STUDORA ErrorBoundary caught:', error);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#070B14] text-slate-100 flex items-center justify-center p-6"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-700/60 bg-[#0F1624] p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h1 className="text-lg font-semibold">مشکلی در اجرای صفحه پیش آمد</h1>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              لطفاً صفحه را بازنشانی کنید. اطلاعات حساب شما در فضای ابری محفوظ است.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium px-4 py-2 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>بارگذاری مجدد</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
