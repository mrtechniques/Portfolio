'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Award,
  Briefcase,
  Check,
  Code2,
  Cpu,
  Download,
  ExternalLink,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Mail,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  Trash2,
  Trophy,
  Upload,
  User,
} from 'lucide-react';
import {
  CmsAchievement,
  CmsCertification,
  CmsEducation,
  CmsExperience,
  CmsProject,
  CmsSkill,
  ManagedProjectStatus,
  SoftwareCmsDocument,
} from '@software/types/cms';

type Tab =
  | 'overview'
  | 'projects'
  | 'skills'
  | 'about'
  | 'experience'
  | 'education'
  | 'certifications'
  | 'achievements'
  | 'contact'
  | 'settings';

const PROJECT_STATUSES: ManagedProjectStatus[] = [
  'Completed',
  'In Progress',
  'Concept',
  'Archived',
];

const NAV: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'projects', label: 'Projects', icon: Code2 },
  { id: 'skills', label: 'Skills & Arsenal', icon: Cpu },
  { id: 'about', label: 'About Me', icon: User },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'certifications', label: 'Certifications', icon: Award },
  { id: 'achievements', label: 'Achievements', icon: Trophy },
  { id: 'contact', label: 'Contact & Social', icon: Mail },
  { id: 'settings', label: 'Site Settings', icon: Settings },
];

function swapOrder<T extends { order: number }>(list: T[], idx: number, dir: -1 | 1): T[] {
  const nextIdx = idx + dir;
  if (nextIdx < 0 || nextIdx >= list.length) return list;
  const copy = [...list];
  const temp = copy[idx];
  copy[idx] = copy[nextIdx];
  copy[nextIdx] = temp;
  return copy.map((item, i) => ({ ...item, order: i + 1 }));
}

export default function SoftwareAdminDashboard({
  initialAuthenticated,
  initialUsername,
  initialCms,
}: {
  initialAuthenticated: boolean;
  initialUsername: string;
  initialCms: SoftwareCmsDocument | null;
}) {
  const [auth, setAuth] = useState(initialAuthenticated);
  const [username, setUsername] = useState(initialUsername);
  const [cms, setCms] = useState<SoftwareCmsDocument | null>(initialCms);
  const [dirty, setDirty] = useState(false);

  const [loginUser, setLoginUser] = useState('admin');
  const [loginPass, setLoginPass] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [busy, setBusy] = useState(false);

  const [tab, setTab] = useState<Tab>('overview');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);
  const uploadRef = useRef<HTMLInputElement | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? '' : p)), 3200);
  };

  const patchCms = (updater: (prev: SoftwareCmsDocument) => SoftwareCmsDocument) => {
    setCms((prev) => (prev ? updater(prev) : prev));
    setDirty(true);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr('');
    setBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUser, password: loginPass }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setLoginErr(err.error || 'Invalid credentials');
        return;
      }
      const dataRes = await fetch('/api/software-admin/cms');
      if (dataRes.ok) setCms(await dataRes.json());
      setUsername(loginUser);
      setAuth(true);
      setDirty(false);
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    if (dirty && !confirm('You have unsaved changes. Sign out anyway?')) return;
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuth(false);
    setCms(null);
    setDirty(false);
  };

  const handleSave = async () => {
    if (!cms) return;
    setBusy(true);
    try {
      const res = await fetch('/api/software-admin/cms', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cms),
      });
      if (!res.ok) {
        notify('Save failed.');
        return;
      }
      const payload = (await res.json()) as { data: SoftwareCmsDocument };
      setCms(payload.data);
      setDirty(false);
      notify('Saved & published!');
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as SoftwareCmsDocument;
      const res = await fetch('/api/software-admin/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      if (res.ok) {
        const payload = (await res.json()) as { data: SoftwareCmsDocument };
        setCms(payload.data);
        setDirty(false);
        notify('Imported JSON backup.');
      } else {
        notify('Invalid JSON schema.');
      }
    } catch {
      notify('Failed to parse JSON file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleReset = async () => {
    if (!confirm('Reset all CMS data to defaults? A backup is saved automatically.')) return;
    const res = await fetch('/api/software-admin/reset', { method: 'POST' });
    if (res.ok) {
      const payload = (await res.json()) as { data: SoftwareCmsDocument };
      setCms(payload.data);
      setDirty(false);
      setEditingProjectId(null);
      notify('Reset to defaults.');
    }
  };

  const handleUploadProjectCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProjectId) return;
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/software-admin/upload', { method: 'POST', body: fd });
    if (res.ok) {
      const payload = (await res.json()) as { url: string };
      patchCms((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === editingProjectId ? { ...p, coverImage: payload.url } : p
        ),
      }));
      notify('Image uploaded — click Save.');
    } else {
      notify('Upload failed.');
    }
    e.target.value = '';
  };

  const filteredProjects = useMemo(() => {
    if (!cms) return [];
    const q = search.trim().toLowerCase();
    return [...cms.projects]
      .sort((a, b) => a.order - b.order)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
  }, [cms, search]);

  const editingProject = useMemo(
    () => cms?.projects.find((p) => p.id === editingProjectId) || null,
    [cms, editingProjectId]
  );

  // ================= LOGIN =================
  if (!auth || !cms) {
    return (
      <div className="min-h-screen bg-[#08080b] text-white flex items-center justify-center p-6 font-mono">
        <div className="w-full max-w-sm rounded-2xl border border-cyan-500/30 bg-[#0b101b] p-7 space-y-6 shadow-2xl">
          <div className="space-y-1">
            <div className="text-[10px] tracking-[0.22em] text-cyan-400 uppercase">
              MR TECHNIQUES // SOFTWARE CMS
            </div>
            <h1 className="font-display text-2xl font-semibold text-white">Admin Sign In</h1>
          </div>

          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <label className="block space-y-1">
              <span className="text-zinc-400 uppercase text-[10px]">Username</span>
              <input
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                required
                className="w-full rounded-lg bg-zinc-950 border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-zinc-400 uppercase text-[10px]">Password</span>
              <input
                type="password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                required
                className="w-full rounded-lg bg-zinc-950 border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
              />
            </label>
            {loginErr && <p className="text-rose-400">{loginErr}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold uppercase tracking-wider py-2.5 cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-cyan-300">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Portfolio
          </Link>
        </div>
      </div>
    );
  }

  // ================= DASHBOARD =================
  return (
    <div className="min-h-screen bg-[#08080b] text-zinc-100 flex">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 border-r border-white/[0.08] bg-[#0a0d14] hidden md:flex flex-col">
        <div className="h-16 px-4 border-b border-white/[0.08] flex flex-col justify-center">
          <span className="font-display font-semibold text-sm text-white tracking-wider">
            MR TECHNIQUES
          </span>
          <span className="font-mono text-[9px] text-cyan-400 tracking-widest">SOFTWARE CMS</span>
        </div>

        <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                tab === id
                  ? 'bg-cyan-500 text-black font-bold'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-white/[0.08] space-y-1 font-mono text-xs">
          <Link
            href="/"
            target="_blank"
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-zinc-400 hover:text-cyan-300 hover:bg-white/[0.05]"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Live Site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out ({username})
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Action Bar */}
        <header className="sticky top-0 z-20 border-b border-white/[0.08] bg-[#08080b]/92 backdrop-blur-md px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <select
              value={tab}
              onChange={(e) => setTab(e.target.value as Tab)}
              className="md:hidden rounded bg-zinc-900 border border-white/15 px-2.5 py-1.5 text-xs font-mono text-white"
            >
              {NAV.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
            <span className="font-display text-lg font-semibold text-white hidden sm:inline capitalize">
              {tab}
            </span>
            {dirty && (
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300">
                Unsaved changes
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            {toast && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
                <Check className="w-3 h-3" />
                {toast}
              </span>
            )}
            <input ref={importRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-white/15 text-zinc-300 hover:text-white cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> Import
            </button>
            <button
              type="button"
              onClick={() => window.open('/api/software-admin/export', '_blank')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-white/15 text-zinc-300 hover:text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-white/15 text-zinc-300 hover:border-amber-400/60 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-bold uppercase cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {busy ? 'Saving...' : 'Save & Publish'}
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-7 max-w-6xl w-full mx-auto space-y-6">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Projects', value: cms.projects.length, sub: `${cms.projects.filter((p) => p.published).length} published` },
                  { label: 'Skills', value: cms.skills.length, sub: `${cms.skillCategories.length} categories` },
                  { label: 'Experience', value: cms.experience.length, sub: 'Roles & orgs' },
                  { label: 'Display Limit', value: cms.site.projectDisplayLimit === 'all' ? 'All' : cms.site.projectDisplayLimit, sub: `More button: ${cms.site.moreProjectsMode}` },
                ].map((m) => (
                  <div key={m.label} className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4 space-y-1">
                    <div className="text-[10px] font-mono uppercase text-zinc-500">{m.label}</div>
                    <div className="font-display text-3xl text-white">{m.value}</div>
                    <div className="text-[11px] font-mono text-cyan-400/80">{m.sub}</div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2.5 font-mono text-xs">
                <button type="button" onClick={() => setTab('projects')} className="px-4 py-2 rounded-lg bg-cyan-500 text-black font-bold cursor-pointer">Manage Projects</button>
                <button type="button" onClick={() => setTab('skills')} className="px-4 py-2 rounded-lg border border-white/15 text-zinc-200 cursor-pointer">Manage Skills</button>
                <button type="button" onClick={() => setTab('experience')} className="px-4 py-2 rounded-lg border border-white/15 text-zinc-200 cursor-pointer">Manage Experience</button>
                <button type="button" onClick={() => setTab('settings')} className="px-4 py-2 rounded-lg border border-white/15 text-zinc-200 cursor-pointer">Site Settings</button>
              </div>
            </div>
          )}

          {/* PROJECTS (with Main Projects Display Limit!) */}
          {tab === 'projects' && (
            <div className="space-y-6">
              {/* Configurable Main Projects Display Limit */}
              <div className="rounded-2xl border border-cyan-500/30 bg-[#0b101b] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <label className="space-y-1">
                  <span className="font-mono text-[10px] uppercase text-cyan-300">
                    Main Projects Display Limit
                  </span>
                  <select
                    value={String(cms.site.projectDisplayLimit)}
                    onChange={(e) =>
                      patchCms((prev) => ({
                        ...prev,
                        site: {
                          ...prev.site,
                          projectDisplayLimit:
                            e.target.value === 'all' ? 'all' : Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full rounded bg-zinc-950 border border-white/15 px-3 py-2 text-white"
                  >
                    {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                      <option key={n} value={n}>
                        Show first {n}
                      </option>
                    ))}
                    <option value="all">Show All</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-mono text-[10px] uppercase text-zinc-400">
                    More Projects Button Label
                  </span>
                  <input
                    value={cms.site.moreProjectsLabel}
                    onChange={(e) =>
                      patchCms((prev) => ({
                        ...prev,
                        site: { ...prev.site, moreProjectsLabel: e.target.value },
                      }))
                    }
                    className="w-full rounded bg-zinc-950 border border-white/15 px-3 py-2 text-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-mono text-[10px] uppercase text-zinc-400">
                    More Projects Behaviour
                  </span>
                  <select
                    value={cms.site.moreProjectsMode}
                    onChange={(e) =>
                      patchCms((prev) => ({
                        ...prev,
                        site: {
                          ...prev.site,
                          moreProjectsMode: e.target.value as 'inline' | 'page',
                        },
                      }))
                    }
                    className="w-full rounded bg-zinc-950 border border-white/15 px-3 py-2 text-white"
                  >
                    <option value="inline">Expand Inline</option>
                    <option value="page">Open /projects Page</option>
                  </select>
                </label>

                <label className="flex items-center gap-2 pt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cms.site.prioritizeFeaturedProjects}
                    onChange={(e) =>
                      patchCms((prev) => ({
                        ...prev,
                        site: { ...prev.site, prioritizeFeaturedProjects: e.target.checked },
                      }))
                    }
                  />
                  <span>Prioritize Featured</span>
                </label>
              </div>

              {/* Expo Mode Exhibition Settings */}
              <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-5 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base text-white">Expo Mode Exhibition</h3>
                    <p className="text-[11px] text-zinc-400">
                      Configure the full-screen editorial project exhibition and navigation.
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cms.site.expoMode?.enabled ?? true}
                        onChange={(e) =>
                          patchCms((prev) => ({
                            ...prev,
                            site: {
                              ...prev.site,
                              expoMode: {
                                enabled: e.target.checked,
                                eyebrow: prev.site.expoMode?.eyebrow || 'MR TECHNIQUES // PROJECT EXHIBITION',
                                title: prev.site.expoMode?.title || 'Engineering Edition',
                                subtitle: prev.site.expoMode?.subtitle || '',
                                expoButtonLabel: prev.site.expoMode?.expoButtonLabel || 'Expo Mode',
                                showMoreLabel: prev.site.expoMode?.showMoreLabel || 'Show More',
                                showNavigation: prev.site.expoMode?.showNavigation ?? true,
                                closingHeading: prev.site.expoMode?.closingHeading || 'End of Exhibition',
                                closingText: prev.site.expoMode?.closingText || '',
                                comeBackLabel: prev.site.expoMode?.comeBackLabel || 'Come Back',
                              },
                            },
                          }))
                        }
                      />
                      <span>Enable Expo Mode</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cms.site.expoMode?.showNavigation ?? true}
                        onChange={(e) =>
                          patchCms((prev) => ({
                            ...prev,
                            site: {
                              ...prev.site,
                              expoMode: {
                                ...(prev.site.expoMode || {
                                  enabled: true,
                                  eyebrow: 'MR TECHNIQUES // PROJECT EXHIBITION',
                                  title: 'Engineering Edition',
                                  subtitle: '',
                                  expoButtonLabel: 'Expo Mode',
                                  showMoreLabel: 'Show More',
                                  closingHeading: 'End of Exhibition',
                                  closingText: '',
                                  comeBackLabel: 'Come Back',
                                }),
                                showNavigation: e.target.checked,
                              },
                            },
                          }))
                        }
                      />
                      <span>Show Chapter Rail</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label className="space-y-1">
                    <span className="font-mono text-[10px] uppercase text-zinc-400">Exhibition Title</span>
                    <input
                      value={cms.site.expoMode?.title || 'Engineering Edition'}
                      onChange={(e) =>
                        patchCms((prev) => ({
                          ...prev,
                          site: {
                            ...prev.site,
                            expoMode: {
                              ...(prev.site.expoMode || {
                                enabled: true,
                                eyebrow: 'MR TECHNIQUES // PROJECT EXHIBITION',
                                subtitle: '',
                                expoButtonLabel: 'Expo Mode',
                                showMoreLabel: 'Show More',
                                showNavigation: true,
                                closingHeading: 'End of Exhibition',
                                closingText: '',
                                comeBackLabel: 'Come Back',
                              }),
                              title: e.target.value,
                            },
                          },
                        }))
                      }
                      className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-mono text-[10px] uppercase text-zinc-400">Expo Button Label</span>
                    <input
                      value={cms.site.expoMode?.expoButtonLabel || 'Expo Mode'}
                      onChange={(e) =>
                        patchCms((prev) => ({
                          ...prev,
                          site: {
                            ...prev.site,
                            expoMode: {
                              ...(prev.site.expoMode || {
                                enabled: true,
                                eyebrow: 'MR TECHNIQUES // PROJECT EXHIBITION',
                                title: 'Engineering Edition',
                                subtitle: '',
                                showMoreLabel: 'Show More',
                                showNavigation: true,
                                closingHeading: 'End of Exhibition',
                                closingText: '',
                                comeBackLabel: 'Come Back',
                              }),
                              expoButtonLabel: e.target.value,
                            },
                          },
                        }))
                      }
                      className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-mono text-[10px] uppercase text-zinc-400">Closing Heading</span>
                    <input
                      value={cms.site.expoMode?.closingHeading || 'End of Exhibition'}
                      onChange={(e) =>
                        patchCms((prev) => ({
                          ...prev,
                          site: {
                            ...prev.site,
                            expoMode: {
                              ...(prev.site.expoMode || {
                                enabled: true,
                                eyebrow: 'MR TECHNIQUES // PROJECT EXHIBITION',
                                title: 'Engineering Edition',
                                subtitle: '',
                                expoButtonLabel: 'Expo Mode',
                                showMoreLabel: 'Show More',
                                showNavigation: true,
                                closingText: '',
                                comeBackLabel: 'Come Back',
                              }),
                              closingHeading: e.target.value,
                            },
                          },
                        }))
                      }
                      className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-mono text-[10px] uppercase text-zinc-400">Come Back Label</span>
                    <input
                      value={cms.site.expoMode?.comeBackLabel || 'Come Back'}
                      onChange={(e) =>
                        patchCms((prev) => ({
                          ...prev,
                          site: {
                            ...prev.site,
                            expoMode: {
                              ...(prev.site.expoMode || {
                                enabled: true,
                                eyebrow: 'MR TECHNIQUES // PROJECT EXHIBITION',
                                title: 'Engineering Edition',
                                subtitle: '',
                                expoButtonLabel: 'Expo Mode',
                                showMoreLabel: 'Show More',
                                showNavigation: true,
                                closingHeading: 'End of Exhibition',
                                closingText: '',
                              }),
                              comeBackLabel: e.target.value,
                            },
                          },
                        }))
                      }
                      className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* List */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search projects..."
                        className="w-full rounded-lg bg-zinc-950 border border-white/15 pl-8 pr-3 py-2 text-xs text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const id = `proj-${Date.now()}`;
                        const next: CmsProject = {
                          id,
                          slug: id,
                          name: 'New Project',
                          tagline: 'Short summary',
                          description: '',
                          category: cms.site.projectCategories[0] || 'Full Stack Web',
                          tags: [],
                          coverImage: '',
                          status: 'In Progress',
                          featured: false,
                          published: false,
                          order: cms.projects.length + 1,
                        };
                        patchCms((prev) => ({ ...prev, projects: [...prev.projects, next] }));
                        setEditingProjectId(id);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-cyan-500 text-black text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-zinc-950/60 divide-y divide-white/[0.06]">
                    {filteredProjects.map((p, idx) => (
                      <div
                        key={p.id}
                        className={`p-3 flex items-center justify-between gap-2 ${
                          editingProjectId === p.id ? 'bg-cyan-500/12' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setEditingProjectId(p.id)}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="text-xs font-medium text-white truncate">{p.name}</div>
                          <div className="font-mono text-[10px] text-zinc-500">
                            {p.category} · {p.published ? 'Published' : 'Draft'}
                            {p.featured ? ' · ★ Featured' : ''}
                          </div>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              patchCms((prev) => ({
                                ...prev,
                                projects: swapOrder(
                                  [...prev.projects].sort((a, b) => a.order - b.order),
                                  idx,
                                  -1
                                ),
                              }))
                            }
                            className="p-1 text-zinc-500 hover:text-white cursor-pointer"
                            aria-label="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              patchCms((prev) => ({
                                ...prev,
                                projects: swapOrder(
                                  [...prev.projects].sort((a, b) => a.order - b.order),
                                  idx,
                                  1
                                ),
                              }))
                            }
                            className="p-1 text-zinc-500 hover:text-white cursor-pointer"
                            aria-label="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Editor */}
                <div className="lg:col-span-7">
                  {!editingProject ? (
                    <div className="rounded-xl border border-dashed border-white/15 p-10 text-center text-xs text-zinc-500">
                      Select a project to edit, reorder, upload cover image, or toggle draft/published.
                    </div>
                  ) : (
                    <div className="rounded-xl border border-white/10 bg-zinc-950/70 p-5 space-y-4 text-xs">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3">
                        <h3 className="font-display text-lg text-white">{editingProject.name}</h3>
                        <button
                          type="button"
                          onClick={() => {
                            if (!confirm(`Delete "${editingProject.name}"?`)) return;
                            patchCms((prev) => ({
                              ...prev,
                              projects: prev.projects.filter((p) => p.id !== editingProject.id),
                            }));
                            setEditingProjectId(null);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-rose-500/40 text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="space-y-1 sm:col-span-2">
                          <span className="font-mono text-[10px] text-zinc-400 uppercase">Name</span>
                          <input
                            value={editingProject.name}
                            onChange={(e) =>
                              patchCms((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === editingProject.id ? { ...p, name: e.target.value } : p
                                ),
                              }))
                            }
                            className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="space-y-1 sm:col-span-2">
                          <span className="font-mono text-[10px] text-zinc-400 uppercase">Tagline</span>
                          <input
                            value={editingProject.tagline}
                            onChange={(e) =>
                              patchCms((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === editingProject.id ? { ...p, tagline: e.target.value } : p
                                ),
                              }))
                            }
                            className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-mono text-[10px] text-zinc-400 uppercase">Category</span>
                          <input
                            value={editingProject.category}
                            onChange={(e) =>
                              patchCms((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === editingProject.id ? { ...p, category: e.target.value } : p
                                ),
                              }))
                            }
                            className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-mono text-[10px] text-zinc-400 uppercase">Status</span>
                          <select
                            value={editingProject.status}
                            onChange={(e) =>
                              patchCms((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === editingProject.id
                                    ? { ...p, status: e.target.value as ManagedProjectStatus }
                                    : p
                                ),
                              }))
                            }
                            className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                          >
                            {PROJECT_STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </label>
                        <label className="space-y-1 sm:col-span-2">
                          <span className="font-mono text-[10px] text-zinc-400 uppercase">Cover Image</span>
                          <div className="flex gap-2">
                            <input
                              value={editingProject.coverImage}
                              onChange={(e) =>
                                patchCms((prev) => ({
                                  ...prev,
                                  projects: prev.projects.map((p) =>
                                    p.id === editingProject.id ? { ...p, coverImage: e.target.value } : p
                                  ),
                                }))
                              }
                              className="flex-1 rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                            />
                            <input ref={uploadRef} type="file" accept="image/*" onChange={handleUploadProjectCover} className="hidden" />
                            <button type="button" onClick={() => uploadRef.current?.click()} className="px-3 py-1.5 rounded border border-white/15 text-zinc-200 cursor-pointer">
                              Upload
                            </button>
                          </div>
                        </label>
                        <label className="space-y-1 sm:col-span-2">
                          <span className="font-mono text-[10px] text-zinc-400 uppercase">Tags (comma separated)</span>
                          <input
                            value={editingProject.tags.join(', ')}
                            onChange={(e) =>
                              patchCms((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === editingProject.id
                                    ? { ...p, tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) }
                                    : p
                                ),
                              }))
                            }
                            className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-mono text-[10px] text-zinc-400 uppercase">GitHub URL</span>
                          <input
                            value={editingProject.githubUrl || ''}
                            onChange={(e) =>
                              patchCms((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === editingProject.id ? { ...p, githubUrl: e.target.value } : p
                                ),
                              }))
                            }
                            className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-mono text-[10px] text-zinc-400 uppercase">Live Demo URL</span>
                          <input
                            value={editingProject.liveUrl || ''}
                            onChange={(e) =>
                              patchCms((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === editingProject.id ? { ...p, liveUrl: e.target.value } : p
                                ),
                              }))
                            }
                            className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                          />
                        </label>
                      </div>

                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] text-zinc-400 uppercase">Description</span>
                        <textarea
                          rows={3}
                          value={editingProject.description}
                          onChange={(e) =>
                            patchCms((prev) => ({
                              ...prev,
                              projects: prev.projects.map((p) =>
                                p.id === editingProject.id ? { ...p, description: e.target.value } : p
                              ),
                            }))
                          }
                          className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-2 text-white"
                        />
                      </label>

                      <div className="flex flex-wrap gap-5">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingProject.published}
                            onChange={(e) =>
                              patchCms((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === editingProject.id ? { ...p, published: e.target.checked } : p
                                ),
                              }))
                            }
                          />
                          <span>Published</span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingProject.featured}
                            onChange={(e) =>
                              patchCms((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === editingProject.id ? { ...p, featured: e.target.checked } : p
                                ),
                              }))
                            }
                          />
                          <span>Featured</span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingProject.includeInExpo !== false}
                            onChange={(e) =>
                              patchCms((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === editingProject.id
                                    ? { ...p, includeInExpo: e.target.checked }
                                    : p
                                ),
                              }))
                            }
                          />
                          <span>Include in Expo Mode</span>
                        </label>
                      </div>

                      <div className="pt-3 border-t border-white/10 space-y-3">
                        <div className="font-mono text-[10px] uppercase text-cyan-300">
                          Expo Mode Story Fields (Optional)
                        </div>
                        <label className="block space-y-1">
                          <span className="font-mono text-[10px] text-zinc-400 uppercase">Problem Statement</span>
                          <textarea
                            rows={2}
                            value={editingProject.problemStatement || ''}
                            onChange={(e) =>
                              patchCms((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === editingProject.id
                                    ? { ...p, problemStatement: e.target.value }
                                    : p
                                ),
                              }))
                            }
                            className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="font-mono text-[10px] text-zinc-400 uppercase">Architecture &amp; System Design</span>
                          <textarea
                            rows={2}
                            value={editingProject.architecture || ''}
                            onChange={(e) =>
                              patchCms((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === editingProject.id
                                    ? { ...p, architecture: e.target.value }
                                    : p
                                ),
                              }))
                            }
                            className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="font-mono text-[10px] text-zinc-400 uppercase">Role</span>
                          <input
                            value={editingProject.role || ''}
                            onChange={(e) =>
                              patchCms((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === editingProject.id ? { ...p, role: e.target.value } : p
                                ),
                              }))
                            }
                            className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SKILLS & ARSENAL */}
          {tab === 'skills' && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  const s: CmsSkill = {
                    id: `skill-${Date.now()}`,
                    name: 'New Skill',
                    category: cms.skillCategories[0] || 'Languages',
                    icon: 'code',
                    level: 80,
                    radarKey: cms.radarAxes[0]?.key || 'frontend',
                    experience: 'Applied',
                    tags: [],
                    published: true,
                    order: cms.skills.length + 1,
                  };
                  patchCms((prev) => ({ ...prev, skills: [...prev.skills, s] }));
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 text-black text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Skill
              </button>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {cms.skills.map((skill) => (
                  <div key={skill.id} className="rounded-xl border border-white/10 bg-zinc-950/70 p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <input
                        value={skill.name}
                        onChange={(e) =>
                          patchCms((prev) => ({
                            ...prev,
                            skills: prev.skills.map((s) =>
                              s.id === skill.id ? { ...s, name: e.target.value } : s
                            ),
                          }))
                        }
                        className="flex-1 rounded bg-zinc-900 border border-white/15 px-2.5 py-1.5 text-white font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          patchCms((prev) => ({
                            ...prev,
                            skills: prev.skills.filter((s) => s.id !== skill.id),
                          }))
                        }
                        className="text-rose-400 cursor-pointer"
                        aria-label="Delete skill"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={skill.category}
                        onChange={(e) =>
                          patchCms((prev) => ({
                            ...prev,
                            skills: prev.skills.map((s) =>
                              s.id === skill.id ? { ...s, category: e.target.value } : s
                            ),
                          }))
                        }
                        className="rounded bg-zinc-900 border border-white/15 px-2 py-1.5 text-white"
                      >
                        {cms.skillCategories.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={skill.level}
                        onChange={(e) =>
                          patchCms((prev) => ({
                            ...prev,
                            skills: prev.skills.map((s) =>
                              s.id === skill.id ? { ...s, level: Number(e.target.value) } : s
                            ),
                          }))
                        }
                        className="rounded bg-zinc-900 border border-white/15 px-2 py-1.5 text-white"
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={skill.published}
                        onChange={(e) =>
                          patchCms((prev) => ({
                            ...prev,
                            skills: prev.skills.map((s) =>
                              s.id === skill.id ? { ...s, published: e.target.checked } : s
                            ),
                          }))
                        }
                      />
                      <span>Published</span>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ABOUT */}
          {tab === 'about' && (
            <div className="rounded-xl border border-white/10 bg-zinc-950/70 p-5 space-y-4 text-xs">
              <label className="block space-y-1">
                <span className="font-mono text-[10px] text-zinc-400 uppercase">Heading</span>
                <input
                  value={cms.about.heading}
                  onChange={(e) =>
                    patchCms((prev) => ({ ...prev, about: { ...prev.about, heading: e.target.value } }))
                  }
                  className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-2 text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] text-zinc-400 uppercase">Intro</span>
                <textarea
                  rows={3}
                  value={cms.about.intro}
                  onChange={(e) =>
                    patchCms((prev) => ({ ...prev, about: { ...prev.about, intro: e.target.value } }))
                  }
                  className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-2 text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] text-zinc-400 uppercase">Biography</span>
                <textarea
                  rows={4}
                  value={cms.about.bio}
                  onChange={(e) =>
                    patchCms((prev) => ({ ...prev, about: { ...prev.about, bio: e.target.value } }))
                  }
                  className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-2 text-white"
                />
              </label>
            </div>
          )}

          {/* EXPERIENCE */}
          {tab === 'experience' && (
            <div className="space-y-4 text-xs">
              <button
                type="button"
                onClick={() => {
                  const e: CmsExperience = {
                    id: `exp-${Date.now()}`,
                    organization: 'Organization',
                    role: 'Role',
                    published: true,
                    order: cms.experience.length + 1,
                  };
                  patchCms((prev) => ({ ...prev, experience: [...prev.experience, e] }));
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 text-black font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Experience
              </button>
              {cms.experience.map((exp) => (
                <div key={exp.id} className="rounded-xl border border-white/10 bg-zinc-950/70 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={exp.organization}
                    onChange={(e) =>
                      patchCms((prev) => ({
                        ...prev,
                        experience: prev.experience.map((x) =>
                          x.id === exp.id ? { ...x, organization: e.target.value } : x
                        ),
                      }))
                    }
                    className="rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                    placeholder="Organization"
                  />
                  <input
                    value={exp.role}
                    onChange={(e) =>
                      patchCms((prev) => ({
                        ...prev,
                        experience: prev.experience.map((x) =>
                          x.id === exp.id ? { ...x, role: e.target.value } : x
                        ),
                      }))
                    }
                    className="rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                    placeholder="Role"
                  />
                  <div className="sm:col-span-2 flex justify-between items-center">
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={exp.published}
                        onChange={(e) =>
                          patchCms((prev) => ({
                            ...prev,
                            experience: prev.experience.map((x) =>
                              x.id === exp.id ? { ...x, published: e.target.checked } : x
                            ),
                          }))
                        }
                      />
                      <span>Published</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        patchCms((prev) => ({
                          ...prev,
                          experience: prev.experience.filter((x) => x.id !== exp.id),
                        }))
                      }
                      className="text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* EDUCATION */}
          {tab === 'education' && (
            <div className="space-y-4 text-xs">
              <button
                type="button"
                onClick={() => {
                  const edu: CmsEducation = {
                    id: `edu-${Date.now()}`,
                    degree: 'Degree / Program',
                    institution: 'Institution',
                    published: true,
                    order: cms.education.length + 1,
                  };
                  patchCms((prev) => ({ ...prev, education: [...prev.education, edu] }));
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 text-black font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Education
              </button>
              {cms.education.map((edu) => (
                <div key={edu.id} className="rounded-xl border border-white/10 bg-zinc-950/70 p-4 space-y-2.5">
                  <input
                    value={edu.degree}
                    onChange={(e) =>
                      patchCms((prev) => ({
                        ...prev,
                        education: prev.education.map((x) =>
                          x.id === edu.id ? { ...x, degree: e.target.value } : x
                        ),
                      }))
                    }
                    className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      value={edu.institution}
                      onChange={(e) =>
                        patchCms((prev) => ({
                          ...prev,
                          education: prev.education.map((x) =>
                            x.id === edu.id ? { ...x, institution: e.target.value } : x
                          ),
                        }))
                      }
                      className="rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                      placeholder="Institution"
                    />
                    <input
                      value={edu.dates || ''}
                      onChange={(e) =>
                        patchCms((prev) => ({
                          ...prev,
                          education: prev.education.map((x) =>
                            x.id === edu.id ? { ...x, dates: e.target.value } : x
                          ),
                        }))
                      }
                      className="rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                      placeholder="Dates"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* CERTIFICATIONS */}
          {tab === 'certifications' && (
            <div className="space-y-4 text-xs">
              <button
                type="button"
                onClick={() => {
                  const cert: CmsCertification = {
                    id: `cert-${Date.now()}`,
                    title: 'Certification Title',
                    issuer: 'Issuing Organization',
                    published: true,
                    order: cms.certifications.length + 1,
                  };
                  patchCms((prev) => ({ ...prev, certifications: [...prev.certifications, cert] }));
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 text-black font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Certification
              </button>
              {cms.certifications.map((cert) => (
                <div key={cert.id} className="rounded-xl border border-white/10 bg-zinc-950/70 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={cert.title}
                    onChange={(e) =>
                      patchCms((prev) => ({
                        ...prev,
                        certifications: prev.certifications.map((c) =>
                          c.id === cert.id ? { ...c, title: e.target.value } : c
                        ),
                      }))
                    }
                    className="rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                  />
                  <input
                    value={cert.issuer}
                    onChange={(e) =>
                      patchCms((prev) => ({
                        ...prev,
                        certifications: prev.certifications.map((c) =>
                          c.id === cert.id ? { ...c, issuer: e.target.value } : c
                        ),
                      }))
                    }
                    className="rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                  />
                  <input
                    value={cert.credentialUrl || ''}
                    onChange={(e) =>
                      patchCms((prev) => ({
                        ...prev,
                        certifications: prev.certifications.map((c) =>
                          c.id === cert.id ? { ...c, credentialUrl: e.target.value } : c
                        ),
                      }))
                    }
                    placeholder="Credential URL (optional)"
                    className="sm:col-span-2 rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                  />
                </div>
              ))}
            </div>
          )}

          {/* ACHIEVEMENTS */}
          {tab === 'achievements' && (
            <div className="space-y-4 text-xs">
              <button
                type="button"
                onClick={() => {
                  const ach: CmsAchievement = {
                    id: `ach-${Date.now()}`,
                    title: 'Achievement Title',
                    published: true,
                    order: cms.achievements.length + 1,
                  };
                  patchCms((prev) => ({ ...prev, achievements: [...prev.achievements, ach] }));
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 text-black font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Achievement
              </button>
              {cms.achievements.map((ach) => (
                <div key={ach.id} className="rounded-xl border border-white/10 bg-zinc-950/70 p-4 space-y-2">
                  <input
                    value={ach.title}
                    onChange={(e) =>
                      patchCms((prev) => ({
                        ...prev,
                        achievements: prev.achievements.map((a) =>
                          a.id === ach.id ? { ...a, title: e.target.value } : a
                        ),
                      }))
                    }
                    className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-1.5 text-white"
                  />
                </div>
              ))}
            </div>
          )}

          {/* CONTACT */}
          {tab === 'contact' && (
            <div className="rounded-xl border border-white/10 bg-zinc-950/70 p-5 space-y-4 text-xs">
              <label className="block space-y-1">
                <span className="font-mono text-[10px] text-zinc-400 uppercase">Email</span>
                <input
                  value={cms.contact.email}
                  onChange={(e) =>
                    patchCms((prev) => ({ ...prev, contact: { ...prev.contact, email: e.target.value } }))
                  }
                  className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-2 text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] text-zinc-400 uppercase">Contact Heading</span>
                <input
                  value={cms.contact.heading}
                  onChange={(e) =>
                    patchCms((prev) => ({ ...prev, contact: { ...prev.contact, heading: e.target.value } }))
                  }
                  className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-2 text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] text-zinc-400 uppercase">Description</span>
                <textarea
                  rows={2}
                  value={cms.contact.description}
                  onChange={(e) =>
                    patchCms((prev) => ({ ...prev, contact: { ...prev.contact, description: e.target.value } }))
                  }
                  className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-2 text-white"
                />
              </label>
            </div>
          )}

          {/* SITE SETTINGS */}
          {tab === 'settings' && (
            <div className="rounded-xl border border-white/10 bg-zinc-950/70 p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-mono text-[10px] text-zinc-400 uppercase">Brand Name</span>
                  <input
                    value={cms.site.brandName}
                    onChange={(e) =>
                      patchCms((prev) => ({ ...prev, site: { ...prev.site, brandName: e.target.value } }))
                    }
                    className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-mono text-[10px] text-zinc-400 uppercase">Brand Subtitle</span>
                  <input
                    value={cms.site.brandSubtitle}
                    onChange={(e) =>
                      patchCms((prev) => ({ ...prev, site: { ...prev.site, brandSubtitle: e.target.value } }))
                    }
                    className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-mono text-[10px] text-zinc-400 uppercase">Hero Badge</span>
                  <input
                    value={cms.site.heroBadge}
                    onChange={(e) =>
                      patchCms((prev) => ({ ...prev, site: { ...prev.site, heroBadge: e.target.value } }))
                    }
                    className="w-full rounded bg-zinc-900 border border-white/15 px-3 py-2 text-white"
                  />
                </label>
              </div>

              <div className="pt-3 border-t border-white/10 space-y-2">
                <div className="font-mono text-[10px] uppercase text-cyan-300">
                  Section Visibility
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {cms.site.sections.map((sec) => (
                    <label key={sec.id} className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sec.enabled}
                        onChange={(e) =>
                          patchCms((prev) => ({
                            ...prev,
                            site: {
                              ...prev.site,
                              sections: prev.site.sections.map((s) =>
                                s.id === sec.id ? { ...s, enabled: e.target.checked } : s
                              ),
                            },
                          }))
                        }
                      />
                      <span>{sec.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
