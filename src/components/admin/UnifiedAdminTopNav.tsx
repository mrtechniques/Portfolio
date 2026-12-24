'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Camera, Code2, ExternalLink, Globe, Layers, LogOut } from 'lucide-react';

interface UnifiedAdminTopNavProps {
  username: string;
  role: string;
}

const ADMIN_TABS = [
  { href: '/admin/media', label: 'Media', icon: Camera, accent: 'amber' as const, previewHref: '/media' },
  { href: '/admin/software', label: 'Software', icon: Code2, accent: 'cyan' as const, previewHref: '/software' },
  { href: '/admin/home', label: 'Home', icon: Globe, accent: 'blue' as const, previewHref: '/home' },
  { href: '/admin/common', label: 'Common', icon: Layers, accent: 'violet' as const, previewHref: '/home' },
];

export default function UnifiedAdminTopNav({ username, role }: UnifiedAdminTopNavProps) {
  const pathname = usePathname();
  const router = useRouter();

  const activeTab =
    ADMIN_TABS.find((t) => pathname === t.href || pathname.startsWith(`${t.href}/`)) || ADMIN_TABS[2];

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/90 bg-[#050814]/95 backdrop-blur-md">
      <div className="h-14 px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Brand */}
        <Link href="/admin/home" className="flex items-center gap-2.5 shrink-0 select-none">
          <div className="w-7 h-7 rounded-md border border-cyan-400/40 bg-cyan-500/10 flex items-center justify-center font-mono text-[10px] font-bold text-cyan-300">
            MT
          </div>
          <div className="hidden sm:flex flex-col leading-none">
            <span className="font-mono text-[11px] font-semibold tracking-[0.18em] uppercase text-white">
              MR TECHNIQUES
            </span>
            <span className="font-mono text-[9px] tracking-[0.14em] uppercase text-slate-400 mt-0.5">
              Central Admin
            </span>
          </div>
        </Link>

        {/* Persistent Top Navigation: Media · Software · Home · Common */}
        <nav
          aria-label="Central admin dashboards"
          className="flex items-center gap-1 rounded-full border border-slate-800 bg-[#0a0f22] p-1 overflow-x-auto max-w-full"
        >
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive =
              pathname === tab.href ||
              pathname.startsWith(`${tab.href}/`) ||
              (pathname === '/admin' && tab.href === '/admin/home');

            const activeClasses =
              tab.accent === 'amber'
                ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                : tab.accent === 'cyan'
                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                : tab.accent === 'violet'
                ? 'bg-violet-500/20 text-violet-200 border-violet-400/40'
                : 'bg-blue-500/20 text-blue-200 border-blue-400/40';

            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider border transition-all whitespace-nowrap ${
                  isActive
                    ? activeClasses
                    : 'border-transparent text-slate-400 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={activeTab.previewHref}
            target="_blank"
            rel="noreferrer"
            title={`Open live ${activeTab.label} site`}
            className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300 hover:text-white hover:border-cyan-400/50 transition-colors"
          >
            <span>Live</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <span className="hidden xl:inline font-mono text-[10px] text-slate-500">
            {username} ({role})
          </span>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out of Central Admin"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300 hover:text-rose-200 hover:border-rose-400/50 transition-colors cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
