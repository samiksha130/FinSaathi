import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  FileSearch,
  Info,
  LayoutDashboard,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { useFinSaathi } from '../context/FinSaathiContext';

interface AppShellProps {
  children: React.ReactNode;
}

const MOBILE_TABS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/statements/analysis', label: 'Statements', icon: FileSearch },
  { to: '/paysentry', label: 'PaySentry', icon: ShieldAlert },
  { to: '/risk-overview', label: 'Risk Intel', icon: Activity },
  { to: '/assistant', label: 'Assistant', icon: Bot },
];

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { health, samplePreviewEnabled, setSamplePreviewEnabled, toasts, dismissToast } = useFinSaathi();

  return (
    <div className="min-h-screen bg-[#0b1326] text-[#dae2fd] flex">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        {/* Explicit Sample Fixture Banner — never disguise sample data as real analysis */}
        {health.status !== 'ok' && (
          <div className="bg-[#131b2e] border-b border-[#334155] px-4 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-[#ffb95f]">
              <Info className="h-4 w-4 shrink-0" />
              <span>
                {samplePreviewEnabled ? (
                  <>
                    <strong className="font-semibold">Sample Fixture Preview:</strong> Displaying clearly labelled development fixtures while the Python FastAPI server (
                    <span className="font-numeric">{health.api_base_url}</span>) is offline. Submissions always call the real FastAPI endpoints.
                  </>
                ) : (
                  <>
                    <strong className="font-semibold">FastAPI Backend Offline:</strong> Start the Python server at{' '}
                    <span className="font-numeric">{health.api_base_url}</span> or enable sample preview fixtures to inspect layouts.
                  </>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSamplePreviewEnabled(!samplePreviewEnabled)}
              className="font-numeric text-[11px] font-semibold text-[#4fdbc8] hover:underline whitespace-nowrap"
            >
              {samplePreviewEnabled ? 'Hide Sample Fixtures' : 'Preview Sample Fixtures'}
            </button>
          </div>
        )}

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile bottom tab bar matching Stitch export */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 pb-safe bg-[#060e20]/95 backdrop-blur-xl border-t border-[#1e293b]"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 text-[11px] transition-colors ${
                    isActive ? 'text-[#4fdbc8] font-semibold' : 'text-[#94a3b8] hover:text-[#f8fafc]'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span className="leading-none truncate">{tab.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Toast stack (replaces window.alert) */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`rounded-lg border p-3.5 shadow-xl bg-[#0f172a] flex items-start gap-3 ${
                t.tone === 'error'
                  ? 'border-[#ef4444]'
                  : t.tone === 'warning'
                  ? 'border-[#f59e0b]'
                  : t.tone === 'success'
                  ? 'border-[#14b8a6]'
                  : 'border-[#334155]'
              }`}
            >
              {t.tone === 'error' && <XCircle className="h-4.5 w-4.5 text-[#ef4444] shrink-0 mt-0.5" />}
              {t.tone === 'warning' && <AlertTriangle className="h-4.5 w-4.5 text-[#f59e0b] shrink-0 mt-0.5" />}
              {t.tone === 'success' && <CheckCircle2 className="h-4.5 w-4.5 text-[#14b8a6] shrink-0 mt-0.5" />}
              {t.tone === 'info' && <Info className="h-4.5 w-4.5 text-[#4fdbc8] shrink-0 mt-0.5" />}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#f8fafc]">{t.title}</p>
                <p className="text-xs text-[#94a3b8] mt-0.5 leading-relaxed">{t.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="text-[#64748b] hover:text-[#f8fafc]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
