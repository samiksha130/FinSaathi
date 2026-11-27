import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  Bot,
  Briefcase,
  FileSearch,
  FileUp,
  LayoutDashboard,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useFinSaathi } from '../context/FinSaathiContext';

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const NAV_GROUPS = [
  {
    heading: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/risk-overview', label: 'Personal Risk Overview', icon: Activity },
    ],
  },
  {
    heading: 'Financial Intelligence',
    items: [
      { to: '/statements/upload', label: 'Statement Upload', icon: FileUp },
      { to: '/statements/analysis', label: 'Statement Analysis', icon: FileSearch },
    ],
  },
  {
    heading: 'PaySentry & Investigation',
    items: [
      { to: '/paysentry', label: 'PaySentry Check', icon: ShieldAlert },
      { to: '/paysentry/results', label: 'PaySentry Results', icon: ShieldCheck },
      { to: '/workbench', label: 'Investigation Workbench', icon: Briefcase },
    ],
  },
  {
    heading: 'Scoped Copilot',
    items: [{ to: '/assistant', label: 'Assistant', icon: Bot }],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen = false, onCloseMobile }) => {
  const { health, refreshHealth, samplePreviewEnabled, setSamplePreviewEnabled } = useFinSaathi();

  const content = (
    <div className="flex h-full flex-col bg-[#060e20] border-r border-[#1e293b] text-[#dae2fd]">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#1e293b]">
        <NavLink
          to="/"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#14b8a6] rounded"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#14b8a6]/15 border border-[#14b8a6]/40 text-[#4fdbc8]">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div className="leading-tight">
            <span className="block font-[Space_Grotesk] text-lg font-bold tracking-tight text-[#f8fafc]">
              FinSaathi
            </span>
            <span className="block text-[10px] font-medium tracking-wide text-[#4fdbc8]">
              Understand. Detect. Protect.
            </span>
          </div>
        </NavLink>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden flex h-9 w-9 items-center justify-center rounded text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#171f33]"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation groups */}
      <nav aria-label="Primary Navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.heading} className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-medium tracking-wide text-[#64748b]">
              {group.heading}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#171f33] text-[#4fdbc8] border border-[#14b8a6]/30'
                        : 'text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#131b2e] border border-transparent'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Backend connection & Sample preview control */}
      <div className="border-t border-[#1e293b] p-4 space-y-3 bg-[#081024]">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#f8fafc]">FastAPI Backend</p>
            <p className="font-numeric text-[11px] text-[#94a3b8] truncate">
              {health.status === 'ok' ? 'Connected' : 'Offline (Port 8000)'}
            </p>
          </div>
          <button
            type="button"
            onClick={refreshHealth}
            title="Retry FastAPI /api/health check"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[#171f33] border border-[#334155] text-[#94a3b8] hover:text-[#4fdbc8] hover:border-[#14b8a6] transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>

        <label className="flex items-center justify-between gap-2 cursor-pointer pt-2 border-t border-[#1e293b]">
          <span className="text-xs text-[#bbcac6]">Sample preview fixtures</span>
          <button
            type="button"
            role="switch"
            aria-checked={samplePreviewEnabled}
            onClick={() => setSamplePreviewEnabled(!samplePreviewEnabled)}
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
              samplePreviewEnabled ? 'bg-[#ee9800]' : 'bg-[#2d3449]'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-[#060e20] transition-transform ${
                samplePreviewEnabled ? 'translate-x-4.5' : 'translate-x-1'
              }`}
            />
          </button>
        </label>

        <p className="text-[11px] leading-snug text-[#64748b]">
          Decision support only. Never initiates, blocks, or reverses payments.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 z-30">
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{content}</div>
        </div>
      )}
    </>
  );
};
