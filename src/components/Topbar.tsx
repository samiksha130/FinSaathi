import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, ShieldAlert, Upload } from 'lucide-react';
import { useFinSaathi } from '../context/FinSaathiContext';

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

const ROUTE_TITLES: Record<string, { section: string; page: string }> = {
  '/': { section: 'FinSaathi', page: 'Dashboard' },
  '/statements/upload': { section: 'Financial Intelligence', page: 'Statement Upload' },
  '/statements/analysis': { section: 'Financial Intelligence', page: 'Statement Analysis' },
  '/paysentry': { section: 'PaySentry', page: 'Pre-Payment Threat Check' },
  '/paysentry/results': { section: 'PaySentry', page: 'Threat Assessment Results' },
  '/risk-overview': { section: 'Personal Risk Intelligence', page: 'Prototype Exposure Overview' },
  '/workbench': { section: 'Banking Investigation', page: 'Analyst Workbench' },
  '/assistant': { section: 'Scoped Copilot', page: 'Evidence Assistant' },
};

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileMenu }) => {
  const location = useLocation();
  const { health, samplePreviewEnabled } = useFinSaathi();
  const routeInfo = ROUTE_TITLES[location.pathname] || { section: 'FinSaathi', page: 'Workspace' };

  const isOnPaySentry = location.pathname.startsWith('/paysentry');

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#0b1326]/95 backdrop-blur-md border-b border-[#1e293b] px-4 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden flex h-10 w-10 items-center justify-center rounded-lg bg-[#171f33] border border-[#334155] text-[#dae2fd] hover:border-[#14b8a6]"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0 text-sm">
          <span className="hidden sm:inline text-[#64748b] whitespace-nowrap">{routeInfo.section}</span>
          <span className="hidden sm:inline text-[#334155]" aria-hidden="true">
            /
          </span>
          <span className="font-[Space_Grotesk] font-semibold text-[#f8fafc] truncate">
            {routeInfo.page}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        <span className="hidden md:inline font-numeric text-xs text-[#94a3b8] whitespace-nowrap">
          {health.status === 'ok'
            ? `FastAPI live · ${health.gemini_model || 'configured'}`
            : samplePreviewEnabled
            ? 'Sample Preview Mode · FastAPI offline'
            : 'FastAPI offline · No live data'}
        </span>

        {isOnPaySentry ? (
          <Link
            to="/statements/upload"
            className="inline-flex items-center gap-2 rounded px-3.5 py-2 text-xs font-semibold bg-[#171f33] border border-[#334155] text-[#f8fafc] hover:border-[#14b8a6] hover:text-[#4fdbc8] transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Analyze Statement</span>
          </Link>
        ) : (
          <Link
            to="/paysentry"
            className="inline-flex items-center gap-2 rounded px-3.5 py-2 text-xs font-semibold bg-[#14b8a6] text-[#060e20] hover:bg-[#4fdbc8] transition-colors whitespace-nowrap shrink-0"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Run PaySentry Check</span>
          </Link>
        )}
      </div>
    </header>
  );
};
