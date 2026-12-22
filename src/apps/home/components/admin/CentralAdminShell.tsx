'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Camera,
  CheckCircle2,
  Code2,
  FolderOpen,
  Globe,
  History,
  LayoutDashboard,
  Layers,
  LogOut,
  Plus,
  Rocket,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import {
  AuditLogEntry,
  CentralAsset,
  CentralOverviewResponse,
  CmsScope,
  CommonDataDocument,
  ScopeMeta,
  VersionSnapshotMeta,
} from '@home/types/centralCms';
import { GraphDocument } from '@home/types/graph';
import {
  MAIN_HOME_URL,
  MEDIA_PORTFOLIO_URL,
  SOFTWARE_PORTFOLIO_URL,
} from '@home/lib/portfolioLinks';
import AdminDashboard from './AdminDashboard';

type AdminTab =
  | 'dashboard'
  | 'home'
  | 'software'
  | 'media'
  | 'common'
  | 'assets'
  | 'publishing'
  | 'logs'
  | 'settings';

interface CentralAdminShellProps {
  initialAuthenticated: boolean;
  initialUsername: string;
  initialRole: string;
  initialGraph: GraphDocument | null;
}

const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'home', label: 'Home', icon: Globe },
  { id: 'software', label: 'Software', icon: Code2 },
  { id: 'media', label: 'Media', icon: Camera },
  { id: 'common', label: 'Common Data', icon: Layers },
  { id: 'assets', label: 'Asset Library', icon: FolderOpen },
  { id: 'publishing', label: 'Publishing', icon: Rocket },
  { id: 'logs', label: 'Activity Logs', icon: Activity },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function CentralAdminShell({
  initialAuthenticated,
  initialUsername,
  initialRole,
  initialGraph,
}: CentralAdminShellProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [username, setUsername] = useState(initialUsername);
  const [role, setRole] = useState(initialRole || 'owner');
  const [loginUser, setLoginUser] = useState('admin');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);

  const [overview, setOverview] = useState<CentralOverviewResponse | null>(null);
  const [scopeData, setScopeData] = useState<Record<CmsScope, Record<string, unknown> | null>>({
    home: null,
    software: null,
    media: null,
    common: null,
  });
  const [scopeMeta, setScopeMeta] = useState<Record<CmsScope, ScopeMeta | null>>({
    home: null,
    software: null,
    media: null,
    common: null,
  });
  const [rawJsonMode, setRawJsonMode] = useState<Record<string, boolean>>({});
  const [rawJsonText, setRawJsonText] = useState<Record<string, string>>({});

  const [assets, setAssets] = useState<CentralAsset[]>([]);
  const [assetFilter, setAssetFilter] = useState<string>('all');
  const [assetSearch, setAssetSearch] = useState('');
  const [uploadFolder, setUploadFolder] = useState<'general' | 'branding' | 'home' | 'software' | 'media'>('general');
  const [uploading, setUploading] = useState(false);

  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [logScope, setLogScope] = useState<string>('all');

  const [versionsByScope, setVersionsByScope] = useState<Record<CmsScope, VersionSnapshotMeta[]>>({
    home: [],
    software: [],
    media: [],
    common: [],
  });

  const notify = useCallback((text: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ text, kind });
    setTimeout(() => setToast((cur) => (cur?.text === text ? null : cur)), 3600);
  }, []);

  const loadOverview = useCallback(async () => {
    const res = await fetch('/api/central/overview', { cache: 'no-store' });
    if (res.ok) {
      const json = (await res.json()) as CentralOverviewResponse;
      setOverview(json);
    }
  }, []);

  const loadScope = useCallback(async (scope: CmsScope) => {
    const res = await fetch(`/api/central/scope/${scope}`, { cache: 'no-store' });
    if (!res.ok) return;
    const json = (await res.json()) as {
      draft: Record<string, unknown>;
      meta: ScopeMeta;
    };
    setScopeData((p) => ({ ...p, [scope]: json.draft }));
    setScopeMeta((p) => ({ ...p, [scope]: json.meta }));
    setRawJsonText((p) => ({ ...p, [scope]: JSON.stringify(json.draft, null, 2) }));
  }, []);

  const loadAssets = useCallback(async () => {
    const res = await fetch('/api/central/assets', { cache: 'no-store' });
    if (res.ok) {
      const json = (await res.json()) as { assets: CentralAsset[] };
      setAssets(json.assets);
    }
  }, []);

  const loadLogs = useCallback(async (scope = 'all') => {
    const res = await fetch(`/api/central/audit?scope=${encodeURIComponent(scope)}&limit=120`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const json = (await res.json()) as { logs: AuditLogEntry[] };
      setLogs(json.logs);
    }
  }, []);

  const loadVersions = useCallback(async (scope: CmsScope) => {
    const res = await fetch(`/api/central/versions/${scope}`, { cache: 'no-store' });
    if (res.ok) {
      const json = (await res.json()) as { versions: VersionSnapshotMeta[] };
      setVersionsByScope((p) => ({ ...p, [scope]: json.versions }));
    }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    const t = setTimeout(() => {
      void loadOverview();
    }, 0);
    return () => clearTimeout(t);
  }, [authenticated, loadOverview]);

  useEffect(() => {
    if (!authenticated) return;
    const t = setTimeout(() => {
      if (tab === 'software' || tab === 'media' || tab === 'common') {
        void loadScope(tab);
      } else if (tab === 'assets') {
        void loadAssets();
      } else if (tab === 'logs') {
        void loadLogs(logScope);
      } else if (tab === 'publishing') {
        void loadOverview();
        (['home', 'software', 'media', 'common'] as CmsScope[]).forEach((s) => void loadVersions(s));
      } else if (tab === 'dashboard') {
        void loadOverview();
      }
    }, 0);
    return () => clearTimeout(t);
  }, [authenticated, tab, logScope, loadOverview, loadScope, loadAssets, loadLogs, loadVersions]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    setLoginError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUser, password: loginPass }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; username?: string; role?: string };
      if (!res.ok) {
        setLoginError(json.error || 'Login failed');
        return;
      }
      setUsername(json.username || loginUser);
      setRole(json.role || 'owner');
      setAuthenticated(true);
      notify('Signed into MR TECHNIQUES Control Center');
    } catch {
      setLoginError('Network error while signing in');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthenticated(false);
    setDirty(false);
  };

  const saveDraft = async (scope: CmsScope) => {
    let payload = scopeData[scope];
    if (rawJsonMode[scope]) {
      try {
        payload = JSON.parse(rawJsonText[scope] || '{}') as Record<string, unknown>;
      } catch {
        notify('Invalid JSON syntax — please fix before saving.', 'err');
        return;
      }
    }
    if (!payload) return;

    const res = await fetch(`/api/central/scope/${scope}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: payload }),
    });
    const json = (await res.json()) as { ok?: boolean; data?: Record<string, unknown>; meta?: ScopeMeta; error?: string };
    if (!res.ok) {
      notify(json.error || 'Failed to save draft', 'err');
      return;
    }
    if (json.data) {
      setScopeData((p) => ({ ...p, [scope]: json.data || null }));
      setRawJsonText((p) => ({ ...p, [scope]: JSON.stringify(json.data, null, 2) }));
    }
    if (json.meta) setScopeMeta((p) => ({ ...p, [scope]: json.meta || null }));
    setDirty(false);
    notify(`${scope.toUpperCase()} draft saved`);
    void loadOverview();
  };

  const handlePublish = async (scope: CmsScope, action: 'publish' | 'unpublish' = 'publish') => {
    if (action === 'unpublish' && !confirm(`Unpublish ${scope.toUpperCase()}? Public API will return unpublished.`)) {
      return;
    }
    const res = await fetch(`/api/central/publish/${scope}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const json = (await res.json()) as { ok?: boolean; meta?: ScopeMeta; error?: string };
    if (!res.ok) {
      notify(json.error || 'Publish failed', 'err');
      return;
    }
    if (json.meta) setScopeMeta((p) => ({ ...p, [scope]: json.meta || null }));
    notify(action === 'publish' ? `${scope.toUpperCase()} published live!` : `${scope.toUpperCase()} unpublished`);
    void loadOverview();
    void loadVersions(scope);
  };

  const handleRestoreVersion = async (scope: CmsScope, versionId: string) => {
    if (!confirm(`Restore snapshot ${versionId} into ${scope.toUpperCase()} draft?`)) return;
    const res = await fetch(`/api/central/versions/${scope}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ versionId }),
    });
    if (!res.ok) {
      notify('Failed to restore version', 'err');
      return;
    }
    notify(`Restored ${versionId} into draft — review & publish when ready.`);
    void loadScope(scope);
    void loadOverview();
  };

  const handleUploadAsset = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', uploadFolder);
      const res = await fetch('/api/central/assets', { method: 'POST', body: fd });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        notify(json.error || 'Upload failed', 'err');
        return;
      }
      notify(`Uploaded ${file.name}`);
      void loadAssets();
      void loadOverview();
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteAsset = async (asset: CentralAsset) => {
    if (!confirm(`Delete "${asset.originalName}" permanently?`)) return;
    const res = await fetch(`/api/central/assets?id=${encodeURIComponent(asset.id)}`, {
      method: 'DELETE',
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      notify(json.error || 'Cannot delete asset', 'err');
      return;
    }
    notify('Asset deleted');
    void loadAssets();
    void loadOverview();
  };

  // Unauthenticated centralized login screen
  if (!authenticated) {
    return (
      <main className="min-h-screen bg-[#050814] text-slate-100 flex items-center justify-center p-6">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl border border-slate-700/60 bg-[#0b1024]/95 p-7 space-y-5 shadow-2xl"
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-cyan-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Centralized Control Center</span>
            </div>
            <h1 className="text-xl font-semibold tracking-wide text-white">MR TECHNIQUES Admin</h1>
            <p className="text-xs text-slate-400">
              One login manages Home, Software, Media, and Common Data.
            </p>
          </div>

          {loginError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {loginError}
            </div>
          )}

          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Username</span>
              <input
                type="text"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-700 bg-[#070b1a] px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Password</span>
              <input
                type="password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-700 bg-[#070b1a] px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={loginBusy}
            className="w-full rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm py-2.5 transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loginBusy ? 'Signing in...' : 'Sign In'}
          </button>

          <p className="text-[10px] font-mono text-slate-500 text-center">
            Dev default: admin / mrtechniques2026 (override via .env.local)
          </p>
        </form>
      </main>
    );
  }

  const commonDoc = scopeData.common as unknown as CommonDataDocument | null;
  const swDoc = scopeData.software as Record<string, unknown> | null;
  const mediaDoc = scopeData.media as Record<string, unknown> | null;

  const updateCommon = (updater: (prev: CommonDataDocument) => CommonDataDocument) => {
    setScopeData((prev) => {
      const cur = prev.common as unknown as CommonDataDocument | null;
      if (!cur) return prev;
      const next = updater(cur);
      setRawJsonText((r) => ({ ...r, common: JSON.stringify(next, null, 2) }));
      return { ...prev, common: next as unknown as Record<string, unknown> };
    });
    setDirty(true);
  };

  const filteredAssets = assets.filter((a) => {
    const matchFolder = assetFilter === 'all' || a.folder === assetFilter;
    const matchQuery =
      !assetSearch.trim() ||
      a.originalName.toLowerCase().includes(assetSearch.toLowerCase()) ||
      a.tags.some((t) => t.toLowerCase().includes(assetSearch.toLowerCase()));
    return matchFolder && matchQuery;
  });

  return (
    <div className="min-h-screen bg-[#050814] text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800 bg-[#070b1a] flex flex-col">
        <div className="p-5 border-b border-slate-800/80">
          <div className="text-[10px] font-mono tracking-[0.22em] uppercase text-cyan-400">
            MR TECHNIQUES
          </div>
          <div className="text-base font-semibold text-white mt-0.5">Central Admin</div>
          <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="truncate">{username} ({role})</span>
          </div>
        </div>

        <nav aria-label="Central admin sections" className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            const hasPending =
              (item.id === 'home' || item.id === 'software' || item.id === 'media' || item.id === 'common') &&
              overview?.scopes[item.id]?.hasDraftChanges;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (dirty && !confirm('You have unsaved changes. Switch tab anyway?')) return;
                  setDirty(false);
                  setTab(item.id);
                }}
                className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/35'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {hasPending && <span className="w-2 h-2 rounded-full bg-amber-400" title="Unpublished draft changes" />}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800/80 space-y-1.5">
          <div className="grid grid-cols-3 gap-1 text-[10px] font-mono">
            <a href={MAIN_HOME_URL} target="_blank" rel="noreferrer" className="px-2 py-1.5 rounded bg-white/[0.04] hover:bg-white/[0.08] text-center text-slate-300">
              Home
            </a>
            <a href={SOFTWARE_PORTFOLIO_URL} target="_blank" rel="noreferrer" className="px-2 py-1.5 rounded bg-white/[0.04] hover:bg-white/[0.08] text-center text-cyan-300">
              SW
            </a>
            <a href={MEDIA_PORTFOLIO_URL} target="_blank" rel="noreferrer" className="px-2 py-1.5 rounded bg-white/[0.04] hover:bg-white/[0.08] text-center text-amber-300">
              Media
            </a>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-700/70 text-xs text-slate-300 hover:text-white hover:border-rose-400/50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 overflow-y-auto">
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 rounded-xl border px-4 py-2.5 text-xs shadow-2xl flex items-center gap-2 ${
              toast.kind === 'ok'
                ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-100'
                : 'bg-rose-950/95 border-rose-500/40 text-rose-100'
            }`}
          >
            {toast.kind === 'ok' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-rose-400" />}
            <span>{toast.text}</span>
          </div>
        )}

        {/* 1. DASHBOARD */}
        {tab === 'dashboard' && (
          <div className="max-w-6xl space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-400">
                  Unified Overview
                </div>
                <h1 className="text-2xl font-semibold text-white mt-1">Control Center Dashboard</h1>
              </div>
              {overview && (
                <div className="text-xs font-mono text-slate-400">
                  Pending publishes:{' '}
                  <span className={overview.counts.pendingPublishes > 0 ? 'text-amber-300 font-semibold' : 'text-emerald-300'}>
                    {overview.counts.pendingPublishes}
                  </span>
                </div>
              )}
            </div>

            {/* Website Status Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {(['home', 'software', 'media', 'common'] as CmsScope[]).map((sc) => {
                const meta = overview?.scopes[sc];
                const statLabel =
                  sc === 'home'
                    ? `${overview?.counts.homeNodes ?? 0} nodes · ${overview?.counts.homeEdges ?? 0} edges`
                    : sc === 'software'
                    ? `${overview?.counts.softwareProjects ?? 0} projects · ${overview?.counts.softwareSkills ?? 0} skills`
                    : sc === 'media'
                    ? `${overview?.counts.mediaPhotos ?? 0} photos · ${overview?.counts.mediaVideos ?? 0} videos · ${overview?.counts.mediaReels ?? 0} reels`
                    : `${overview?.counts.commonSocials ?? 0} shared socials`;
                return (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setTab(sc)}
                    className="text-left rounded-2xl border border-slate-800 bg-[#0b1024]/70 hover:border-cyan-500/45 p-5 space-y-3 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono uppercase tracking-wider text-cyan-300">{sc}</span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                          meta?.hasDraftChanges
                            ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                            : meta?.isPublished
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                            : 'bg-slate-700/40 border-slate-600 text-slate-300'
                        }`}
                      >
                        {meta?.hasDraftChanges ? 'Draft Pending' : meta?.isPublished ? 'Published' : 'Unpublished'}
                      </span>
                    </div>
                    <div className="text-sm text-white font-medium">{statLabel}</div>
                    <div className="text-[11px] text-slate-500">
                      {meta?.versionCount ?? 0} snapshots · Click to manage
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Recent Audit Logs & Assets */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">Recent Activity</h2>
                  <button type="button" onClick={() => setTab('logs')} className="text-[11px] font-mono text-cyan-300 hover:underline cursor-pointer">
                    View all
                  </button>
                </div>
                <div className="space-y-2 text-xs">
                  {(overview?.recentAudit || []).length === 0 ? (
                    <div className="text-slate-500 py-4">No activity recorded yet.</div>
                  ) : (
                    overview?.recentAudit.slice(0, 6).map((l) => (
                      <div key={l.id} className="flex items-start justify-between gap-3 py-1.5 border-b border-slate-800/70 last:border-0">
                        <div>
                          <span className="font-mono text-[10px] uppercase text-cyan-400 mr-2">[{l.scope}]</span>
                          <span className="text-slate-200">{l.summary}</span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 shrink-0">
                          {new Date(l.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">Asset Library ({overview?.counts.assetsTotal ?? 0})</h2>
                  <button type="button" onClick={() => setTab('assets')} className="text-[11px] font-mono text-cyan-300 hover:underline cursor-pointer">
                    Manage assets
                  </button>
                </div>
                <p className="text-xs text-slate-400">
                  Centralized uploads with reference tracking so files in use across Home, Software, Media, or Common Data cannot be accidentally deleted.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button type="button" onClick={() => setTab('common')} className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-xs cursor-pointer">
                    Edit Common Data
                  </button>
                  <button type="button" onClick={() => setTab('publishing')} className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/30 text-cyan-200 text-xs cursor-pointer">
                    Publishing Center
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. HOME MANAGEMENT (Full existing graph editor inside central shell) */}
        {tab === 'home' && (
          <div className="-m-5 sm:-m-8">
            <AdminDashboard
              initialAuthenticated={true}
              initialUsername={username}
              initialGraph={initialGraph}
            />
          </div>
        )}

        {/* 3. SOFTWARE PORTFOLIO MANAGEMENT */}
        {tab === 'software' && (
          <ScopeEditorFrame
            title="Software Portfolio Management"
            scope="software"
            meta={scopeMeta.software}
            dirty={dirty}
            rawMode={Boolean(rawJsonMode.software)}
            rawText={rawJsonText.software || ''}
            previewUrl={SOFTWARE_PORTFOLIO_URL}
            onToggleRaw={() => setRawJsonMode((p) => ({ ...p, software: !p.software }))}
            onRawChange={(v) => {
              setRawJsonText((p) => ({ ...p, software: v }));
              setDirty(true);
            }}
            onSave={() => void saveDraft('software')}
            onPublish={() => void handlePublish('software', 'publish')}
          >
            {swDoc && (
              <div className="space-y-6">
                {/* Site / Hero */}
                <section className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-white">Hero &amp; Display Settings</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <label className="space-y-1">
                      <span className="text-slate-400">Brand Name</span>
                      <input
                        className="w-full rounded-lg border border-slate-700 bg-[#070b1a] px-3 py-2 text-white"
                        value={String(((swDoc.site as Record<string, unknown>)?.brandName) || '')}
                        onChange={(e) => {
                          const site = { ...(swDoc.site as Record<string, unknown>), brandName: e.target.value };
                          setScopeData((p) => ({ ...p, software: { ...swDoc, site } }));
                          setRawJsonText((r) => ({ ...r, software: JSON.stringify({ ...swDoc, site }, null, 2) }));
                          setDirty(true);
                        }}
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-400">Initial Projects Shown (Show More holds the rest)</span>
                      <input
                        type="text"
                        className="w-full rounded-lg border border-slate-700 bg-[#070b1a] px-3 py-2 text-white"
                        value={String(((swDoc.site as Record<string, unknown>)?.projectDisplayLimit) ?? 4)}
                        onChange={(e) => {
                          const raw = e.target.value.trim();
                          const val = raw === 'all' ? 'all' : Math.max(1, Number(raw) || 4);
                          const site = { ...(swDoc.site as Record<string, unknown>), projectDisplayLimit: val };
                          setScopeData((p) => ({ ...p, software: { ...swDoc, site } }));
                          setRawJsonText((r) => ({ ...r, software: JSON.stringify({ ...swDoc, site }, null, 2) }));
                          setDirty(true);
                        }}
                      />
                    </label>
                  </div>
                </section>

                {/* Projects List */}
                <section className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">
                      Projects ({Array.isArray(swDoc.projects) ? swDoc.projects.length : 0})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        const list = Array.isArray(swDoc.projects) ? [...(swDoc.projects as Record<string, unknown>[])] : [];
                        list.push({
                          id: `proj-${Date.now()}`,
                          name: 'New Project',
                          tagline: '',
                          description: '',
                          category: 'Full-Stack',
                          status: 'In Progress',
                          featured: false,
                          published: false,
                          order: list.length + 1,
                          technologies: [],
                          githubUrl: '',
                          liveUrl: '',
                          coverImage: '',
                        });
                        const next = { ...swDoc, projects: list };
                        setScopeData((p) => ({ ...p, software: next }));
                        setRawJsonText((r) => ({ ...r, software: JSON.stringify(next, null, 2) }));
                        setDirty(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/35 text-cyan-200 text-xs cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Project
                    </button>
                  </div>
                  <div className="space-y-3">
                    {(Array.isArray(swDoc.projects) ? (swDoc.projects as Record<string, unknown>[]) : []).map((proj, idx) => (
                      <div key={String(proj.id || idx)} className="rounded-xl border border-slate-700/70 bg-[#070b1a] p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center text-xs">
                        <input
                          className="md:col-span-3 rounded border border-slate-700 bg-transparent px-2.5 py-1.5 text-white font-medium"
                          value={String(proj.name || '')}
                          placeholder="Project name"
                          onChange={(e) => {
                            const list = [...(swDoc.projects as Record<string, unknown>[])];
                            list[idx] = { ...proj, name: e.target.value };
                            const next = { ...swDoc, projects: list };
                            setScopeData((p) => ({ ...p, software: next }));
                            setRawJsonText((r) => ({ ...r, software: JSON.stringify(next, null, 2) }));
                            setDirty(true);
                          }}
                        />
                        <input
                          className="md:col-span-3 rounded border border-slate-700 bg-transparent px-2.5 py-1.5 text-slate-300"
                          value={String(proj.githubUrl || '')}
                          placeholder="GitHub URL"
                          onChange={(e) => {
                            const list = [...(swDoc.projects as Record<string, unknown>[])];
                            list[idx] = { ...proj, githubUrl: e.target.value };
                            const next = { ...swDoc, projects: list };
                            setScopeData((p) => ({ ...p, software: next }));
                            setRawJsonText((r) => ({ ...r, software: JSON.stringify(next, null, 2) }));
                            setDirty(true);
                          }}
                        />
                        <label className="md:col-span-2 inline-flex items-center gap-1.5 text-slate-300">
                          <input
                            type="checkbox"
                            checked={Boolean(proj.featured)}
                            onChange={(e) => {
                              const list = [...(swDoc.projects as Record<string, unknown>[])];
                              list[idx] = { ...proj, featured: e.target.checked };
                              const next = { ...swDoc, projects: list };
                              setScopeData((p) => ({ ...p, software: next }));
                              setRawJsonText((r) => ({ ...r, software: JSON.stringify(next, null, 2) }));
                              setDirty(true);
                            }}
                          />
                          Featured
                        </label>
                        <label className="md:col-span-2 inline-flex items-center gap-1.5 text-slate-300">
                          <input
                            type="checkbox"
                            checked={Boolean(proj.published)}
                            onChange={(e) => {
                              const list = [...(swDoc.projects as Record<string, unknown>[])];
                              list[idx] = { ...proj, published: e.target.checked };
                              const next = { ...swDoc, projects: list };
                              setScopeData((p) => ({ ...p, software: next }));
                              setRawJsonText((r) => ({ ...r, software: JSON.stringify(next, null, 2) }));
                              setDirty(true);
                            }}
                          />
                          Published
                        </label>
                        <div className="md:col-span-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              if (!confirm(`Delete project "${String(proj.name || '')}"?`)) return;
                              const list = (swDoc.projects as Record<string, unknown>[]).filter((_, i) => i !== idx);
                              const next = { ...swDoc, projects: list };
                              setScopeData((p) => ({ ...p, software: next }));
                              setRawJsonText((r) => ({ ...r, software: JSON.stringify(next, null, 2) }));
                              setDirty(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </ScopeEditorFrame>
        )}

        {/* 4. MEDIA PORTFOLIO MANAGEMENT */}
        {tab === 'media' && (
          <ScopeEditorFrame
            title="Media Portfolio Management"
            scope="media"
            meta={scopeMeta.media}
            dirty={dirty}
            rawMode={Boolean(rawJsonMode.media)}
            rawText={rawJsonText.media || ''}
            previewUrl={MEDIA_PORTFOLIO_URL}
            onToggleRaw={() => setRawJsonMode((p) => ({ ...p, media: !p.media }))}
            onRawChange={(v) => {
              setRawJsonText((p) => ({ ...p, media: v }));
              setDirty(true);
            }}
            onSave={() => void saveDraft('media')}
            onPublish={() => void handlePublish('media', 'publish')}
          >
            {mediaDoc && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5">
                  <div className="text-[10px] font-mono uppercase text-amber-300">Photography</div>
                  <div className="text-2xl font-semibold text-white mt-1">
                    {Array.isArray(mediaDoc.photos) ? mediaDoc.photos.length : 0}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {Array.isArray(mediaDoc.photoCategories) ? mediaDoc.photoCategories.length : 0} categories
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5">
                  <div className="text-[10px] font-mono uppercase text-amber-300">Videography</div>
                  <div className="text-2xl font-semibold text-white mt-1">
                    {Array.isArray(mediaDoc.videos) ? mediaDoc.videos.length : 0}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {Array.isArray(mediaDoc.videoCategories) ? mediaDoc.videoCategories.length : 0} collections
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5">
                  <div className="text-[10px] font-mono uppercase text-amber-300">Reels</div>
                  <div className="text-2xl font-semibold text-white mt-1">
                    {Array.isArray(mediaDoc.reels) ? mediaDoc.reels.length : 0}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">Use Raw JSON toggle to edit every field</div>
                </div>
              </div>
            )}
          </ScopeEditorFrame>
        )}

        {/* 5. COMMON DATA MANAGEMENT */}
        {tab === 'common' && commonDoc && (
          <ScopeEditorFrame
            title="Common Data Management"
            scope="common"
            meta={scopeMeta.common}
            dirty={dirty}
            rawMode={Boolean(rawJsonMode.common)}
            rawText={rawJsonText.common || ''}
            onToggleRaw={() => setRawJsonMode((p) => ({ ...p, common: !p.common }))}
            onRawChange={(v) => {
              setRawJsonText((p) => ({ ...p, common: v }));
              setDirty(true);
            }}
            onSave={() => void saveDraft('common')}
            onPublish={() => void handlePublish('common', 'publish')}
          >
            <div className="space-y-6">
              {/* Shared Identity */}
              <section className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">Shared Identity &amp; Branding</h3>
                  <ConsumerToggles
                    home={commonDoc.identity.useInHome}
                    software={commonDoc.identity.useInSoftware}
                    media={commonDoc.identity.useInMedia}
                    onChange={(k, v) =>
                      updateCommon((d) => ({ ...d, identity: { ...d.identity, [k]: v } }))
                    }
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <Field label="Brand Name" value={commonDoc.identity.brandName} onChange={(v) => updateCommon((d) => ({ ...d, identity: { ...d.identity, brandName: v } }))} />
                  <Field label="Tagline" value={commonDoc.identity.tagline} onChange={(v) => updateCommon((d) => ({ ...d, identity: { ...d.identity, tagline: v } }))} />
                  <Field label="Profile Photo URL" value={commonDoc.identity.profileImageUrl} onChange={(v) => updateCommon((d) => ({ ...d, identity: { ...d.identity, profileImageUrl: v } }))} />
                  <Field label="Logo URL (Transparent)" value={commonDoc.identity.logoUrl} onChange={(v) => updateCommon((d) => ({ ...d, identity: { ...d.identity, logoUrl: v } }))} />
                  <Field label="Resume / CV URL" value={commonDoc.identity.resumeUrl} onChange={(v) => updateCommon((d) => ({ ...d, identity: { ...d.identity, resumeUrl: v } }))} />
                  <Field label="Location" value={commonDoc.identity.location} onChange={(v) => updateCommon((d) => ({ ...d, identity: { ...d.identity, location: v } }))} />
                  <label className="md:col-span-2 space-y-1">
                    <span className="text-slate-400">Professional Biography</span>
                    <textarea
                      rows={3}
                      className="w-full rounded-lg border border-slate-700 bg-[#070b1a] px-3 py-2 text-white"
                      value={commonDoc.identity.bio}
                      onChange={(e) => updateCommon((d) => ({ ...d, identity: { ...d.identity, bio: e.target.value } }))}
                    />
                  </label>
                </div>
              </section>

              {/* Shared Contact */}
              <section className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">Shared Contact Details</h3>
                  <ConsumerToggles
                    home={commonDoc.contact.useInHome}
                    software={commonDoc.contact.useInSoftware}
                    media={commonDoc.contact.useInMedia}
                    onChange={(k, v) =>
                      updateCommon((d) => ({ ...d, contact: { ...d.contact, [k]: v } }))
                    }
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <Field label="Email" value={commonDoc.contact.email} onChange={(v) => updateCommon((d) => ({ ...d, contact: { ...d.contact, email: v } }))} />
                  <Field label="Phone" value={commonDoc.contact.phone} onChange={(v) => updateCommon((d) => ({ ...d, contact: { ...d.contact, phone: v } }))} />
                  <Field label="WhatsApp Number" value={commonDoc.contact.whatsappNumber} onChange={(v) => updateCommon((d) => ({ ...d, contact: { ...d.contact, whatsappNumber: v } }))} />
                </div>
              </section>

              {/* Per-Site Overrides */}
              <section className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5 space-y-4">
                <h3 className="text-sm font-semibold text-white">Website-Specific Overrides</h3>
                <p className="text-xs text-slate-400">
                  Leave blank to inherit the shared value above; set only where a specific website needs custom wording.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {(['home', 'software', 'media'] as const).map((site) => (
                    <div key={site} className="rounded-xl border border-slate-700/70 bg-[#070b1a] p-4 space-y-2.5">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">{site} override</div>
                      <Field
                        label="Tagline Override"
                        value={commonDoc.overrides[site]?.tagline || ''}
                        onChange={(v) =>
                          updateCommon((d) => ({
                            ...d,
                            overrides: { ...d.overrides, [site]: { ...d.overrides[site], tagline: v } },
                          }))
                        }
                      />
                      <Field
                        label="SEO Title Override"
                        value={commonDoc.overrides[site]?.seoTitle || ''}
                        onChange={(v) =>
                          updateCommon((d) => ({
                            ...d,
                            overrides: { ...d.overrides, [site]: { ...d.overrides[site], seoTitle: v } },
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </section>

              {/* Shared Destinations */}
              <section className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5 space-y-4">
                <h3 className="text-sm font-semibold text-white">Shared Portfolio Destination URLs</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <Field label="Main Home URL" value={commonDoc.destinations.homeUrl} onChange={(v) => updateCommon((d) => ({ ...d, destinations: { ...d.destinations, homeUrl: v } }))} />
                  <Field label="Software Portfolio URL" value={commonDoc.destinations.softwareUrl} onChange={(v) => updateCommon((d) => ({ ...d, destinations: { ...d.destinations, softwareUrl: v } }))} />
                  <Field label="Media Portfolio URL" value={commonDoc.destinations.mediaUrl} onChange={(v) => updateCommon((d) => ({ ...d, destinations: { ...d.destinations, mediaUrl: v } }))} />
                </div>
              </section>
            </div>
          </ScopeEditorFrame>
        )}

        {/* 6. ASSET LIBRARY */}
        {tab === 'assets' && (
          <div className="max-w-6xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold text-white">Central Asset Library</h1>
                <p className="text-xs text-slate-400 mt-1">
                  Assets currently referenced by any website cannot be accidentally deleted.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={uploadFolder}
                  onChange={(e) => setUploadFolder(e.target.value as typeof uploadFolder)}
                  className="rounded-lg border border-slate-700 bg-[#070b1a] px-3 py-2 text-xs text-white"
                >
                  <option value="general">general</option>
                  <option value="branding">branding</option>
                  <option value="home">home</option>
                  <option value="software">software</option>
                  <option value="media">media</option>
                </select>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Uploading...' : 'Upload File'}</span>
                  <input type="file" accept="image/*,video/mp4,video/webm" className="hidden" onChange={handleUploadAsset} disabled={uploading} />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                placeholder="Search assets or tags..."
                value={assetSearch}
                onChange={(e) => setAssetSearch(e.target.value)}
                className="rounded-lg border border-slate-700 bg-[#070b1a] px-3 py-1.5 text-xs text-white w-64"
              />
              {['all', 'general', 'branding', 'home', 'software', 'media'].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setAssetFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-mono uppercase cursor-pointer ${
                    assetFilter === f ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40' : 'border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {filteredAssets.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-700 p-12 text-center text-sm text-slate-500">
                No assets uploaded yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredAssets.map((a) => (
                  <div key={a.id} className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 overflow-hidden flex flex-col">
                    <div className="h-40 bg-[#050814] flex items-center justify-center overflow-hidden">
                      {a.mimeType.startsWith('image/') ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={a.url} alt={a.alt || a.originalName} className="w-full h-full object-cover" />
                      ) : (
                        <video src={a.url} className="w-full h-full object-cover" controls />
                      )}
                    </div>
                    <div className="p-4 space-y-2 text-xs flex-1">
                      <div className="font-medium text-white truncate" title={a.originalName}>{a.originalName}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {a.folder} · {Math.round(a.sizeBytes / 1024)} KB
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {a.references.length === 0 ? (
                          <span className="text-[10px] font-mono text-slate-500">Unused</span>
                        ) : (
                          a.references.map((r, i) => (
                            <span key={i} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-200 border border-amber-400/30">
                              {r.label}
                            </span>
                          ))
                        )}
                      </div>
                      <div className="pt-2 flex items-center justify-between border-t border-slate-800">
                        <code className="text-[10px] text-cyan-300 truncate max-w-[180px]">{a.url}</code>
                        <button
                          type="button"
                          onClick={() => void handleDeleteAsset(a)}
                          className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                          title="Delete asset"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 7. PUBLISHING & VERSION HISTORY */}
        {tab === 'publishing' && (
          <div className="max-w-5xl space-y-6">
            <div>
              <h1 className="text-2xl font-semibold text-white">Independent Publishing &amp; Versions</h1>
              <p className="text-xs text-slate-400 mt-1">
                Publishing one website never modifies the others. Previous versions are snapshotted automatically.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {(['home', 'software', 'media', 'common'] as CmsScope[]).map((sc) => {
                const meta = overview?.scopes[sc];
                const versions = versionsByScope[sc] || [];
                return (
                  <div key={sc} className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-semibold uppercase tracking-wide text-white">{sc}</h2>
                      <span
                        className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${
                          meta?.hasDraftChanges
                            ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                            : meta?.isPublished
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                            : 'bg-slate-700/50 border-slate-600 text-slate-300'
                        }`}
                      >
                        {meta?.hasDraftChanges ? 'Draft Pending' : meta?.isPublished ? 'Live' : 'Unpublished'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handlePublish(sc, 'publish')}
                        className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Rocket className="w-3.5 h-3.5" /> Publish Live
                      </button>
                      <button
                        type="button"
                        onClick={() => void handlePublish(sc, 'unpublish')}
                        className="px-3 py-2 rounded-lg border border-slate-700 hover:border-rose-400/50 text-xs text-slate-300 cursor-pointer"
                      >
                        Unpublish
                      </button>
                    </div>
                    <div className="space-y-1.5 pt-2 border-t border-slate-800">
                      <div className="text-[10px] font-mono uppercase text-slate-500 flex items-center gap-1.5">
                        <History className="w-3 h-3" /> Snapshots ({versions.length})
                      </div>
                      {versions.slice(0, 4).map((v) => (
                        <div key={v.id} className="flex items-center justify-between text-[11px] py-1">
                          <span className="font-mono text-slate-300 truncate max-w-[200px]">
                            {v.createdAt ? new Date(v.createdAt).toLocaleString() : v.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleRestoreVersion(sc, v.id)}
                            className="text-cyan-300 hover:underline font-mono text-[10px] cursor-pointer"
                          >
                            Restore
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 8. ACTIVITY LOGS */}
        {tab === 'logs' && (
          <div className="max-w-5xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-semibold text-white">Activity &amp; Audit Logs</h1>
              <select
                value={logScope}
                onChange={(e) => setLogScope(e.target.value)}
                className="rounded-lg border border-slate-700 bg-[#070b1a] px-3 py-1.5 text-xs text-white"
              >
                <option value="all">All scopes</option>
                <option value="auth">auth</option>
                <option value="home">home</option>
                <option value="software">software</option>
                <option value="media">media</option>
                <option value="common">common</option>
                <option value="assets">assets</option>
                <option value="publishing">publishing</option>
              </select>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 divide-y divide-slate-800/70">
              {logs.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">No audit entries for this filter.</div>
              ) : (
                logs.map((l) => (
                  <div key={l.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <div>
                        <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 mr-2">
                          {l.scope}
                        </span>
                        <span className="text-white font-medium">{l.summary}</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">
                        {l.actor} ({l.role}) · {l.action}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">
                      {new Date(l.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 9. SETTINGS */}
        {tab === 'settings' && (
          <div className="max-w-3xl space-y-5">
            <h1 className="text-2xl font-semibold text-white">Centralized Settings &amp; Security</h1>
            <div className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5 space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-800">
                <span className="text-slate-400">Storage Adapter</span>
                <code className="text-cyan-300">{overview?.storagePath || 'shared-cms'}</code>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800">
                <span className="text-slate-400">Public API Endpoints</span>
                <span className="font-mono text-slate-200">/api/public/&#123;home|software|media&#125;</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800">
                <span className="text-slate-400">Google OAuth Allow-List</span>
                <span className={overview?.googleOAuthConfigured ? 'text-emerald-300' : 'text-amber-300'}>
                  {overview?.googleOAuthConfigured ? 'Configured' : 'Set GOOGLE_CLIENT_ID & SECRET in .env.local'}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-400">Security Controls</span>
                <span className="text-emerald-300">HMAC Cookie · RBAC · CSRF Origin · Rate Limit · Audit Logs</span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function ScopeEditorFrame({
  title,
  scope,
  meta,
  dirty,
  rawMode,
  rawText,
  previewUrl,
  onToggleRaw,
  onRawChange,
  onSave,
  onPublish,
  children,
}: {
  title: string;
  scope: CmsScope;
  meta: ScopeMeta | null;
  dirty: boolean;
  rawMode: boolean;
  rawText: string;
  previewUrl?: string;
  onToggleRaw: () => void;
  onRawChange: (v: string) => void;
  onSave: () => void;
  onPublish: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-400">
            {scope} scope {dirty ? '· unsaved changes' : ''}
          </div>
          <h1 className="text-2xl font-semibold text-white mt-0.5">{title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleRaw}
            className="px-3 py-2 rounded-lg border border-slate-700 text-xs text-slate-300 hover:text-white cursor-pointer"
          >
            {rawMode ? 'Form View' : 'Raw JSON'}
          </button>
          {previewUrl && (
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 rounded-lg border border-slate-700 text-xs text-slate-300 hover:text-white inline-flex items-center gap-1.5"
            >
              Preview <ExternalLink className="w-3 h-3" />
            </a>
          )}
          <button
            type="button"
            onClick={onSave}
            className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Save Draft
          </button>
          <button
            type="button"
            onClick={onPublish}
            className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Rocket className="w-3.5 h-3.5" /> Publish
          </button>
        </div>
      </div>

      {meta?.hasDraftChanges && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
          Draft has unpublished changes. Public site remains unchanged until you click <strong>Publish</strong>.
        </div>
      )}

      {rawMode ? (
        <textarea
          rows={24}
          value={rawText}
          onChange={(e) => onRawChange(e.target.value)}
          className="w-full rounded-2xl border border-slate-700 bg-[#070b1a] p-4 font-mono text-xs text-cyan-100 outline-none focus:border-cyan-400"
        />
      ) : (
        children
      )}
    </div>
  );
}

function ConsumerToggles({
  home,
  software,
  media,
  onChange,
}: {
  home: boolean;
  software: boolean;
  media: boolean;
  onChange: (key: 'useInHome' | 'useInSoftware' | 'useInMedia', value: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3 text-[11px] font-mono text-slate-300">
      <span className="text-slate-500 uppercase text-[10px]">Used in:</span>
      <label className="inline-flex items-center gap-1 cursor-pointer">
        <input type="checkbox" checked={home} onChange={(e) => onChange('useInHome', e.target.checked)} /> Home
      </label>
      <label className="inline-flex items-center gap-1 cursor-pointer">
        <input type="checkbox" checked={software} onChange={(e) => onChange('useInSoftware', e.target.checked)} /> Software
      </label>
      <label className="inline-flex items-center gap-1 cursor-pointer">
        <input type="checkbox" checked={media} onChange={(e) => onChange('useInMedia', e.target.checked)} /> Media
      </label>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-slate-400">{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-700 bg-[#070b1a] px-3 py-2 text-white outline-none focus:border-cyan-400"
      />
    </label>
  );
}
