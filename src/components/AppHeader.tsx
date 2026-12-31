import React from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import { AppView } from '../types/studora';

interface AppHeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onLogout: () => void;
  loggingOut: boolean;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'dashboard', label: 'داشبورد' },
  { id: 'planner', label: 'برنامه‌ریز' },
  { id: 'focus', label: 'تمرکز' },
  { id: 'archive', label: 'آرشیو' },
  { id: 'profile', label: 'پروفایل' },
];

export function AppHeader({ activeView, onNavigate, onLogout, loggingOut }: AppHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const handleSelect = (view: AppView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070B14]/88 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 rounded"
        >
          استودورا
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="ناوبری اصلی" className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 rounded ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 right-0 left-0 h-0.5 bg-indigo-400 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 hover:border-slate-500 hover:bg-slate-800/60 disabled:opacity-60 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>خروج</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'بستن منو' : 'باز کردن منو'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-800 text-slate-200 hover:bg-slate-800/60 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-800/80 bg-[#0A101D] px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-500/15 text-indigo-200'
                    : 'text-slate-300 hover:bg-slate-800/60'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 mt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onLogout();
              }}
              disabled={loggingOut}
              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-300 hover:bg-rose-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>خروج از حساب</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
