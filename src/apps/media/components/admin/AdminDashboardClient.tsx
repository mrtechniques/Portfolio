'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  Camera,
  LayoutGrid,
  Film,
  Clapperboard,
  FolderKanban,
  FileText,
  HardDrive,
  Database,
  Activity,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import {
  AdminSectionTab,
  SafeAdminUser,
  DashboardSummary,
  AdminPhotoRecord,
  AdminVideoRecord,
  AdminReelRecord,
  MediaEventRecord,
  SiteContentRecord,
  DrivePublicSettings,
  AuditLogRecord,
} from '@media/types/admin';
import { PhotoCategoryConfig, VideoCategoryConfig } from '@media/types/media';
import PhotographyManager from './PhotographyManager';
import GalleryPreviewManager from './GalleryPreviewManager';
import {
  VideographyManager,
  ReelsManager,
  EventsManager,
  ContentManager,
  DriveManager,
  StorageView,
  ActivityLogsView,
  SettingsView,
} from './MediaModules';

interface AdminDashboardClientProps {
  user: SafeAdminUser;
  usingDefaultCredentials: boolean;
}

const NAV_ITEMS: { id: AdminSectionTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'photography', label: 'Photography', icon: Camera },
  { id: 'gallery-preview', label: 'Gallery & Preview', icon: LayoutGrid },
  { id: 'videography', label: 'Videography', icon: Film },
  { id: 'reels', label: 'Reels', icon: Clapperboard },
  { id: 'events', label: 'Events & Collections', icon: FolderKanban },
  { id: 'content', label: 'Homepage & Content', icon: FileText },
  { id: 'drive', label: 'Google Drive', icon: HardDrive },
  { id: 'storage', label: 'Storage & Processing', icon: Database },
  { id: 'logs', label: 'Activity Logs', icon: Activity },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function AdminDashboardClient({
  user,
  usingDefaultCredentials,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminSectionTab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [photos, setPhotos] = useState<AdminPhotoRecord[]>([]);
  const [photoCategories, setPhotoCategories] = useState<PhotoCategoryConfig[]>([]);
  const [videos, setVideos] = useState<AdminVideoRecord[]>([]);
  const [videoCategories, setVideoCategories] = useState<VideoCategoryConfig[]>([]);
  const [reels, setReels] = useState<AdminReelRecord[]>([]);
  const [events, setEvents] = useState<(MediaEventRecord & { photoCount?: number; videoCount?: number })[]>([]);
  const [siteContent, setSiteContent] = useState<SiteContentRecord | null>(null);
  const [driveStatus, setDriveStatus] = useState<DrivePublicSettings | null>(null);
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);

  const showToast = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const refreshAll = useCallback(async () => {
    const [dRes, pRes, vRes, rRes, eRes, cRes, drvRes, lRes] = await Promise.all([
      fetch('/api/media-admin/dashboard'),
      fetch('/api/media-admin/photos'),
      fetch('/api/media-admin/videos'),
      fetch('/api/media-admin/reels'),
      fetch('/api/media-admin/events'),
      fetch('/api/media-admin/content'),
      fetch('/api/media-admin/drive/status'),
      fetch('/api/media-admin/logs'),
    ]);

    if (dRes.status === 401) {
      router.replace('/admin/login');
      return;
    }

    if (dRes.ok) setSummary(await dRes.json());
    if (pRes.ok) {
      const pd = await pRes.json();
      setPhotos(pd.photos || []);
      setPhotoCategories(pd.categories || []);
    }
    if (vRes.ok) {
      const vd = await vRes.json();
      setVideos(vd.videos || []);
      setVideoCategories(vd.categories || []);
    }
    if (rRes.ok) setReels((await rRes.json()).reels || []);
    if (eRes.ok) setEvents((await eRes.json()).events || []);
    if (cRes.ok) setSiteContent((await cRes.json()).siteContent || null);
    if (drvRes.ok) setDriveStatus(await drvRes.json());
    if (lRes.ok) setLogs((await lRes.json()).logs || []);
  }, [router]);

  useEffect(() => {
    queueMicrotask(() => {
      void refreshAll();
    });
  }, [refreshAll]);

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.replace('/admin/login');
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#08080b] text-[#f4f1ea] flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-white/[0.08] bg-[#0a0a0e] shrink-0 transition-all duration-200 ${
          sidebarOpen ? 'w-64' : 'w-16'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.08]">
          {sidebarOpen && (
            <span className="font-display text-sm tracking-[0.18em] uppercase text-white truncate">
              MR TECHNIQUES
            </span>
          )}
          <button
            type="button"
            onClick={() => setSidebarOpen((p) => !p)}
            aria-label="Toggle sidebar"
            className="p-1.5 rounded-md text-zinc-400 hover:text-white cursor-pointer"
          >
            {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              title={label}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs transition-colors cursor-pointer ${
                activeTab === id
                  ? 'bg-[#f4f1ea] text-[#08080b] font-semibold'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {sidebarOpen && <span className="truncate">{label}</span>}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-white/[0.08] space-y-1">
          <Link
            href="/"
            target="_blank"
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-zinc-400 hover:text-white hover:bg-white/[0.05]"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            {sidebarOpen && <span>View Live Site</span>}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {sidebarOpen && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile Bar */}
        <header className="lg:hidden h-14 px-4 border-b border-white/[0.08] bg-[#0a0a0e] flex items-center justify-between">
          <span className="font-display text-sm tracking-[0.16em] uppercase text-white">MR TECHNIQUES</span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((p) => !p)}
            className="p-2 text-zinc-300"
            aria-label="Toggle admin menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#0c0c10] border-b border-white/10 p-3 grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setMobileMenuOpen(false);
                }}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs ${
                  activeTab === id ? 'bg-[#f4f1ea] text-[#08080b] font-semibold' : 'text-zinc-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>
        )}

        <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-7xl w-full mx-auto overflow-x-hidden">
          {usingDefaultCredentials && activeTab === 'dashboard' && (
            <div className="mb-6 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              Local default admin credentials active. Set <code>ADMIN_EMAIL</code>, <code>ADMIN_PASSWORD</code>, and <code>ADMIN_SESSION_SECRET</code> in <code>.env.local</code> for production.
            </div>
          )}

          {activeTab === 'dashboard' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-display text-3xl text-white">Dashboard</h1>
                <p className="text-xs text-zinc-400 mt-1">Signed in as {user.email}</p>
              </div>

              {/* Clean Metrics Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Photographs', value: summary?.totals.photos ?? 0 },
                  { label: 'Videos', value: summary?.totals.videos ?? 0 },
                  { label: 'Reels', value: summary?.totals.reels ?? 0 },
                  { label: 'Events', value: summary?.totals.events ?? 0 },
                  { label: 'Published', value: summary?.totals.published ?? 0 },
                  { label: 'Drafts', value: summary?.totals.drafts ?? 0 },
                  { label: 'Archived', value: summary?.totals.archived ?? 0 },
                  { label: 'Storage', value: `${((summary?.totals.storageBytes ?? 0) / 1024 / 1024).toFixed(1)} MB` },
                ].map((m) => (
                  <div key={m.label} className="rounded-xl border border-white/10 bg-zinc-950 p-4 space-y-1">
                    <div className="text-[11px] uppercase tracking-wider text-zinc-500">{m.label}</div>
                    <div className="font-display text-2xl text-white tabular-nums">{m.value}</div>
                  </div>
                ))}
              </div>

              {/* Quick Actions */}
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => setActiveTab('photography')} className="px-4 py-2 rounded-lg bg-[#f4f1ea] text-[#08080b] text-xs font-semibold cursor-pointer">Upload Photos</button>
                <button type="button" onClick={() => setActiveTab('videography')} className="px-4 py-2 rounded-lg border border-white/15 text-white text-xs cursor-pointer">Upload Videos</button>
                <button type="button" onClick={() => setActiveTab('reels')} className="px-4 py-2 rounded-lg border border-white/15 text-white text-xs cursor-pointer">Upload Reels</button>
                <button type="button" onClick={() => setActiveTab('events')} className="px-4 py-2 rounded-lg border border-white/15 text-white text-xs cursor-pointer">Create Event</button>
                <button type="button" onClick={() => setActiveTab('drive')} className="px-4 py-2 rounded-lg border border-white/15 text-white text-xs cursor-pointer">Google Drive</button>
              </div>

              {/* Recent Uploads & Logs */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl border border-white/10 bg-zinc-950 p-5 space-y-3">
                  <h2 className="text-sm font-medium text-white">Recent Media</h2>
                  <div className="divide-y divide-white/[0.06]">
                    {(summary?.recentUploads || []).map((item) => (
                      <div key={item.id} className="py-2.5 flex items-center gap-3 text-xs">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={item.thumbnailUrl} alt={item.title} className="w-10 h-10 rounded object-cover bg-black shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="text-zinc-200 truncate">{item.title}</div>
                          <div className="text-[11px] text-zinc-500 capitalize">{item.type}</div>
                        </div>
                        <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-white/[0.06] text-zinc-300">{item.status}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-zinc-950 p-5 space-y-3">
                  <h2 className="text-sm font-medium text-white">Recent Activity</h2>
                  <div className="divide-y divide-white/[0.06] text-xs">
                    {(summary?.recentLogs || []).slice(0, 6).map((log) => (
                      <div key={log.id} className="py-2.5 space-y-0.5">
                        <div className="text-zinc-200">{log.summary}</div>
                        <div className="text-[11px] text-zinc-500">{new Date(log.createdAt).toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'photography' && (
            <PhotographyManager
              photos={photos}
              categories={photoCategories}
              events={events}
              onRefresh={refreshAll}
              onToast={showToast}
            />
          )}

          {activeTab === 'gallery-preview' && (
            <GalleryPreviewManager
              photos={photos}
              categories={photoCategories}
              onRefresh={refreshAll}
              onToast={showToast}
            />
          )}

          {activeTab === 'videography' && (
            <VideographyManager
              videos={videos}
              categories={videoCategories}
              events={events}
              initialArcSettings={siteContent?.videoArcSettings}
              onRefresh={refreshAll}
              onToast={showToast}
            />
          )}

          {activeTab === 'reels' && (
            <ReelsManager reels={reels} onRefresh={refreshAll} onToast={showToast} />
          )}

          {activeTab === 'events' && (
            <EventsManager events={events} onRefresh={refreshAll} onToast={showToast} />
          )}

          {activeTab === 'content' && siteContent && (
            <ContentManager content={siteContent} onRefresh={refreshAll} onToast={showToast} />
          )}

          {activeTab === 'drive' && (
            <DriveManager status={driveStatus} onRefresh={refreshAll} onToast={showToast} />
          )}

          {activeTab === 'storage' && <StorageView summary={summary} />}
          {activeTab === 'logs' && <ActivityLogsView logs={logs} />}
          {activeTab === 'settings' && (
            <SettingsView
              user={user}
              usingDefaultCredentials={usingDefaultCredentials}
              onLogout={handleLogout}
            />
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg border text-xs shadow-2xl ${
            toast.isError
              ? 'bg-rose-950 border-rose-500/40 text-rose-200'
              : 'bg-zinc-900 border-white/20 text-white'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
