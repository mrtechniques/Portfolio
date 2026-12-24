'use client';

import React, { useState, useRef } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  UploadCloud,
  Check,
  X,
  HardDrive,
  Folder,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import {
  AdminVideoRecord,
  AdminReelRecord,
  MediaEventRecord,
  SiteContentRecord,
  DrivePublicSettings,
  AuditLogRecord,
  SafeAdminUser,
  DashboardSummary,
} from '@media/types/admin';
import { MediaPublishStatus, VideoArcSettings, VideoCategoryConfig } from '@media/types/media';
import { ArcGallery } from '@media/components/ui/arc-gallery';

/* =========================================================
   Videography Management
   ========================================================= */
export function VideographyManager({
  videos,
  categories,
  events,
  initialArcSettings,
  onRefresh,
  onToast,
}: {
  videos: AdminVideoRecord[];
  categories: VideoCategoryConfig[];
  events: MediaEventRecord[];
  initialArcSettings?: VideoArcSettings;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, isError?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<AdminVideoRecord> | null>(null);
  const [uploading, setUploading] = useState(false);
  const [arcCurve, setArcCurve] = useState(initialArcSettings?.curve ?? 1);
  const [arcSplit, setArcSplit] = useState(initialArcSettings?.split ?? 1);
  const [arcParallax, setArcParallax] = useState(initialArcSettings?.parallax ?? 1);
  const [savingArc, setSavingArc] = useState(false);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const thumbInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveArcSettings = async () => {
    setSavingArc(true);
    try {
      const res = await fetch('/api/media-admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteContent: {
            videoArcSettings: {
              curve: arcCurve,
              split: arcSplit,
              parallax: arcParallax,
            },
          },
        }),
      });
      if (res.ok) {
        onToast('Video Arc Gallery settings saved & published.');
        await onRefresh();
      } else {
        onToast('Failed to save Arc Gallery settings.', true);
      }
    } finally {
      setSavingArc(false);
    }
  };

  const previewArcItems = videos.map((v) => ({
    image: v.thumbnailUrl,
    title: v.title,
    caption: v.description || `${v.category} · ${v.aspectRatio}`,
  }));

  const editableCategories = categories.filter((c) => c.slug !== 'All');

  const uploadFile = async (file: File, folder: 'videos' | 'photos') => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      const res = await fetch('/api/media-admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || 'Upload failed', true);
        return null;
      }
      return data as { url: string; originalFilename: string; sizeBytes: number };
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title || !editing?.thumbnailUrl) {
      onToast('Title and thumbnail URL are required.', true);
      return;
    }
    const isNew = !editing.id;
    const res = await fetch('/api/media-admin/videos', {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(isNew ? editing : { mode: 'update', video: editing }),
    });
    if (res.ok) {
      onToast(isNew ? 'Video added as Draft.' : 'Video updated.');
      setEditing(null);
      await onRefresh();
    } else {
      onToast('Failed to save video.', true);
    }
  };

  const handleDelete = async (v: AdminVideoRecord) => {
    if (!window.confirm(`Delete video "${v.title}"?`)) return;
    const res = await fetch(`/api/media-admin/videos?id=${encodeURIComponent(v.id)}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Video deleted.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-white">Videography</h1>
          <p className="text-xs text-zinc-400 mt-1">Manage films, trailers, and tune the live WebGL Arc Gallery.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: '',
              category: 'Edits',
              description: '',
              thumbnailUrl: '',
              aspectRatio: '16:9',
              playbackType: 'native-video',
              status: 'draft',
            })
          }
          className="px-4 py-2.5 rounded-lg bg-[#f4f1ea] text-[#08080b] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Video
        </button>
      </div>

      {/* Live Arc Gallery Preview & Motion Controls */}
      <div className="rounded-2xl border border-white/10 bg-[#0a0a0e] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-white">Arc Gallery Live Preview</h2>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Adjust Curve, Split (chromatic shift), and Parallax — drag or scroll the preview below to feel the motion.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setArcCurve(1);
                setArcSplit(1);
                setArcParallax(1);
              }}
              className="px-3 py-1.5 rounded-lg border border-white/15 text-[11px] text-zinc-300 hover:text-white cursor-pointer"
            >
              Reset
            </button>
            <button
              type="button"
              disabled={savingArc}
              onClick={handleSaveArcSettings}
              className="px-3.5 py-1.5 rounded-lg bg-[#f4f1ea] text-[#08080b] text-[11px] font-semibold cursor-pointer disabled:opacity-60"
            >
              {savingArc ? 'Saving...' : 'Save Arc Settings'}
            </button>
          </div>
        </div>

        {/* Sliders */}
        <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-3 gap-5 border-b border-white/[0.08] bg-zinc-950/60 text-xs">
          <label className="space-y-1.5">
            <div className="flex justify-between">
              <span className="text-zinc-300 font-medium">Curve (Swell)</span>
              <span className="text-zinc-400 tabular-nums">{arcCurve.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={2.5}
              step={0.05}
              value={arcCurve}
              onChange={(e) => setArcCurve(Number(e.target.value))}
              className="w-full accent-[#f4f1ea]"
            />
          </label>

          <label className="space-y-1.5">
            <div className="flex justify-between">
              <span className="text-zinc-300 font-medium">Split (Color RGB)</span>
              <span className="text-zinc-400 tabular-nums">{arcSplit.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={2.5}
              step={0.05}
              value={arcSplit}
              onChange={(e) => setArcSplit(Number(e.target.value))}
              className="w-full accent-[#f4f1ea]"
            />
          </label>

          <label className="space-y-1.5">
            <div className="flex justify-between">
              <span className="text-zinc-300 font-medium">Parallax (Drift)</span>
              <span className="text-zinc-400 tabular-nums">{arcParallax.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={2.5}
              step={0.05}
              value={arcParallax}
              onChange={(e) => setArcParallax(Number(e.target.value))}
              className="w-full accent-[#f4f1ea]"
            />
          </label>
        </div>

        {/* Live WebGL2 Preview Canvas */}
        <div className="bg-[#08080b]">
          {previewArcItems.length > 0 ? (
            <ArcGallery
              items={previewArcItems}
              curve={arcCurve}
              split={arcSplit}
              parallax={arcParallax}
              ratio={1.48}
              accent="#f4f1ea"
              ink="rgba(244,241,234,0.62)"
              titleWeight={400}
              captionWeight={300}
              heightClassName="h-[380px] sm:h-[430px]"
              cursor={
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f4f1ea] text-[10px] font-semibold uppercase tracking-wider text-[#08080b] shadow-lg">
                  Play
                </span>
              }
            />
          ) : (
            <div className="h-[220px] flex items-center justify-center text-xs text-zinc-500">
              Add at least one video to preview the Arc Gallery.
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {videos.map((v) => (
          <div key={v.id} className="rounded-xl border border-white/10 bg-zinc-950/90 overflow-hidden">
            <div className="relative aspect-video bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={v.thumbnailUrl} alt={v.title} className="w-full h-full object-cover" />
              <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[10px] uppercase bg-black/75 text-white">
                {v.status} · {v.aspectRatio}
              </span>
            </div>
            <div className="p-4 space-y-2">
              <h3 className="text-sm font-medium text-white truncate">{v.title}</h3>
              <p className="text-xs text-zinc-400 line-clamp-2">{v.description}</p>
              <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-xs">
                <button type="button" onClick={() => setEditing({ ...v })} className="inline-flex items-center gap-1 text-zinc-300 hover:text-white cursor-pointer">
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <button type="button" onClick={() => handleDelete(v)} className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-[#0c0c10] border border-white/15 p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-display text-xl text-white">{editing.id ? 'Edit Video' : 'Add Video'}</h2>
              <button type="button" onClick={() => setEditing(null)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1 sm:col-span-2">
                <span className="text-zinc-400">Title</span>
                <input required value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white" />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="text-zinc-400">Description</span>
                <textarea rows={3} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white" />
              </label>

              <div className="space-y-1 sm:col-span-2">
                <span className="text-zinc-400 block">Thumbnail URL (or upload)</span>
                <div className="flex gap-2">
                  <input required value={editing.thumbnailUrl || ''} onChange={(e) => setEditing({ ...editing, thumbnailUrl: e.target.value })} className="flex-1 rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white" />
                  <button type="button" onClick={() => thumbInputRef.current?.click()} className="px-3 py-2 rounded-lg border border-white/15 text-zinc-200 cursor-pointer">
                    <UploadCloud className="w-4 h-4" />
                  </button>
                  <input ref={thumbInputRef} type="file" accept="image/*" className="hidden" onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const up = await uploadFile(f, 'photos');
                    if (up) setEditing((prev) => ({ ...prev, thumbnailUrl: up.url }));
                  }} />
                </div>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <span className="text-zinc-400 block">Video File / Playback URL</span>
                <div className="flex gap-2">
                  <input value={editing.playbackUrl || ''} onChange={(e) => setEditing({ ...editing, playbackUrl: e.target.value })} placeholder="/uploads/videos/... or embed URL" className="flex-1 rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white" />
                  <button type="button" disabled={uploading} onClick={() => videoInputRef.current?.click()} className="px-3 py-2 rounded-lg border border-white/15 text-zinc-200 cursor-pointer">
                    {uploading ? '...' : <UploadCloud className="w-4 h-4" />}
                  </button>
                  <input ref={videoInputRef} type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const up = await uploadFile(f, 'videos');
                    if (up) setEditing((prev) => ({ ...prev, playbackUrl: up.url, playbackType: 'native-video', originalFilename: up.originalFilename, fileSizeBytes: up.sizeBytes }));
                  }} />
                </div>
              </div>

              <label className="space-y-1">
                <span className="text-zinc-400">Category</span>
                <select value={editing.category || 'Edits'} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white">
                  {editableCategories.map((c) => <option key={c.id} value={c.slug}>{c.label}</option>)}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-zinc-400">Event</span>
                <select value={editing.eventId || ''} onChange={(e) => setEditing({ ...editing, eventId: e.target.value })} className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white">
                  <option value="">None</option>
                  {events.map((evt) => <option key={evt.id} value={evt.id}>{evt.title}</option>)}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-zinc-400">Aspect Ratio</span>
                <select value={editing.aspectRatio || '16:9'} onChange={(e) => setEditing({ ...editing, aspectRatio: e.target.value as AdminVideoRecord['aspectRatio'] })} className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white">
                  <option value="16:9">16:9</option>
                  <option value="9:16">9:16</option>
                  <option value="4:3">4:3</option>
                  <option value="21:9">21:9</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-zinc-400">Visibility</span>
                <select value={editing.status || 'draft'} onChange={(e) => setEditing({ ...editing, status: e.target.value as MediaPublishStatus })} className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white">
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-white/15 text-zinc-300 cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#f4f1ea] text-[#08080b] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Check className="w-3.5 h-3.5" /> Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   Reels Management (9:16 Vertical)
   ========================================================= */
export function ReelsManager({
  reels,
  onRefresh,
  onToast,
}: {
  reels: AdminReelRecord[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, isError?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<AdminReelRecord> | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title || !editing?.thumbnailUrl) {
      onToast('Title and thumbnail URL are required.', true);
      return;
    }
    const isNew = !editing.id;
    const res = await fetch('/api/media-admin/reels', {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(isNew ? editing : { reel: editing }),
    });
    if (res.ok) {
      onToast(isNew ? 'Reel created as Draft.' : 'Reel updated.');
      setEditing(null);
      await onRefresh();
    } else {
      onToast('Failed to save reel.', true);
    }
  };

  const handleDelete = async (r: AdminReelRecord) => {
    if (!window.confirm(`Delete reel "${r.title}"?`)) return;
    const res = await fetch(`/api/media-admin/reels?id=${encodeURIComponent(r.id)}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Reel deleted.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-white">Reels</h1>
          <p className="text-xs text-zinc-400 mt-1">Vertical 9:16 reels and curated Instagram items.</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ title: '', caption: '', thumbnailUrl: '', postUrl: '', status: 'draft', mediaType: 'reel' })}
          className="px-4 py-2.5 rounded-lg bg-[#f4f1ea] text-[#08080b] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Reel
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {reels.map((r) => (
          <div key={r.id} className="rounded-xl border border-white/10 bg-zinc-950 overflow-hidden">
            <div className="relative aspect-[9/16] bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.thumbnailUrl} alt={r.title} className="w-full h-full object-cover" />
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] uppercase bg-black/75 text-white">
                {r.status}
              </span>
            </div>
            <div className="p-3 space-y-2">
              <h3 className="text-xs font-medium text-white truncate">{r.title}</h3>
              <div className="flex justify-between text-[11px] pt-1.5 border-t border-white/[0.06]">
                <button type="button" onClick={() => setEditing({ ...r })} className="text-zinc-300 hover:text-white cursor-pointer">Edit</button>
                <button type="button" onClick={() => handleDelete(r)} className="text-rose-400 hover:text-rose-300 cursor-pointer">Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="w-full max-w-lg rounded-xl bg-[#0c0c10] border border-white/15 p-6 space-y-4 text-xs">
            <div className="flex justify-between pb-3 border-b border-white/10">
              <h2 className="font-display text-xl text-white">{editing.id ? 'Edit Reel' : 'Add Reel'}</h2>
              <button type="button" onClick={() => setEditing(null)} className="text-zinc-400 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <label className="block space-y-1">
              <span className="text-zinc-400">Title</span>
              <input required value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white" />
            </label>
            <label className="block space-y-1">
              <span className="text-zinc-400">Caption</span>
              <input value={editing.caption || ''} onChange={(e) => setEditing({ ...editing, caption: e.target.value })} className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white" />
            </label>
            <div className="space-y-1">
              <span className="text-zinc-400 block">Thumbnail URL</span>
              <div className="flex gap-2">
                <input required value={editing.thumbnailUrl || ''} onChange={(e) => setEditing({ ...editing, thumbnailUrl: e.target.value })} className="flex-1 rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white" />
                <button type="button" onClick={() => inputRef.current?.click()} className="px-3 py-2 rounded-lg border border-white/15 cursor-pointer"><UploadCloud className="w-4 h-4" /></button>
                <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const fd = new FormData();
                  fd.append('file', f);
                  fd.append('folder', 'reels');
                  const res = await fetch('/api/media-admin/upload', { method: 'POST', body: fd });
                  const data = await res.json();
                  if (res.ok) setEditing((prev) => ({ ...prev, thumbnailUrl: data.url }));
                }} />
              </div>
            </div>
            <label className="block space-y-1">
              <span className="text-zinc-400">Post / External URL</span>
              <input value={editing.postUrl || ''} onChange={(e) => setEditing({ ...editing, postUrl: e.target.value })} className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white" />
            </label>
            <label className="block space-y-1">
              <span className="text-zinc-400">Visibility</span>
              <select value={editing.status || 'draft'} onChange={(e) => setEditing({ ...editing, status: e.target.value as MediaPublishStatus })} className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white">
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </label>
            <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-white/15 cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#f4f1ea] text-[#08080b] font-semibold cursor-pointer">Save Reel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   Events & Collections Manager
   ========================================================= */
export function EventsManager({
  events,
  onRefresh,
  onToast,
}: {
  events: (MediaEventRecord & { photoCount?: number; videoCount?: number })[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, isError?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<MediaEventRecord> | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title) return;
    const isNew = !editing.id;
    const res = await fetch('/api/media-admin/events', {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(isNew ? editing : { event: editing }),
    });
    if (res.ok) {
      onToast(isNew ? 'Event created.' : 'Event updated.');
      setEditing(null);
      await onRefresh();
    }
  };

  const handleDelete = async (evt: MediaEventRecord) => {
    if (!window.confirm(`Delete event "${evt.title}"? Attached media will remain in the library.`)) return;
    const res = await fetch(`/api/media-admin/events?id=${encodeURIComponent(evt.id)}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Event deleted.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-white">Events &amp; Collections</h1>
          <p className="text-xs text-zinc-400 mt-1">Group photographs and videos into publishable collections.</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ title: '', description: '', date: String(new Date().getFullYear()), status: 'draft', collections: [] })}
          className="px-4 py-2.5 rounded-lg bg-[#f4f1ea] text-[#08080b] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Create Event
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {events.map((evt) => (
          <div key={evt.id} className="rounded-xl border border-white/10 bg-zinc-950 p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-medium text-white">{evt.title}</h3>
                <p className="text-[11px] text-zinc-500">{evt.date}{evt.location ? ` · ${evt.location}` : ''}</p>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] uppercase ${evt.status === 'published' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                {evt.status}
              </span>
            </div>
            <p className="text-xs text-zinc-400 line-clamp-2">{evt.description}</p>
            <div className="text-[11px] text-zinc-500">
              {evt.photoCount ?? 0} photos · {evt.videoCount ?? 0} videos
            </div>
            <div className="flex justify-between pt-2 border-t border-white/[0.06] text-xs">
              <button type="button" onClick={() => setEditing({ ...evt })} className="text-zinc-300 hover:text-white cursor-pointer">Edit</button>
              <button type="button" onClick={() => handleDelete(evt)} className="text-rose-400 hover:text-rose-300 cursor-pointer">Delete</button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="w-full max-w-lg rounded-xl bg-[#0c0c10] border border-white/15 p-6 space-y-4 text-xs">
            <div className="flex justify-between pb-3 border-b border-white/10">
              <h2 className="font-display text-xl text-white">{editing.id ? 'Edit Event' : 'Create Event'}</h2>
              <button type="button" onClick={() => setEditing(null)} className="text-zinc-400 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <label className="block space-y-1">
              <span className="text-zinc-400">Title</span>
              <input required value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white" />
            </label>
            <label className="block space-y-1">
              <span className="text-zinc-400">Description</span>
              <textarea rows={3} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-zinc-400">Date / Year</span>
                <input value={editing.date || ''} onChange={(e) => setEditing({ ...editing, date: e.target.value })} className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white" />
              </label>
              <label className="block space-y-1">
                <span className="text-zinc-400">Status</span>
                <select value={editing.status || 'draft'} onChange={(e) => setEditing({ ...editing, status: e.target.value as MediaPublishStatus })} className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white">
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </label>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-white/15 cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#f4f1ea] text-[#08080b] font-semibold cursor-pointer">Save Event</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   Homepage & Content Manager
   ========================================================= */
export function ContentManager({
  content,
  onRefresh,
  onToast,
}: {
  content: SiteContentRecord;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, isError?: boolean) => void;
}) {
  const [form, setForm] = useState<SiteContentRecord>(content);
  const [saving, setSaving] = useState(false);
  const heroBgInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const handleAssetUpload = async (file: File, field: 'heroBgUrl' | 'logoUrl') => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', 'photos');
    const res = await fetch('/api/media-admin/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) {
      onToast(data.error || 'Upload failed.', true);
      return;
    }
    setForm((prev) => ({ ...prev, [field]: data.url }));
    onToast('Uploaded — click Save Content to publish live.');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/media-admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteContent: form }),
      });
      if (res.ok) {
        onToast('Website content saved & published live.');
        await onRefresh();
      } else {
        onToast('Failed to save content.', true);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl text-xs">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-white">Homepage &amp; Content</h1>
          <p className="text-xs text-zinc-400 mt-1">Updates appear immediately on the public site without modifying ScrollIntro.</p>
        </div>
        <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-lg bg-[#f4f1ea] text-[#08080b] font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-60">
          {saving ? 'Saving...' : 'Save Content'}
        </button>
      </div>

      <div className="rounded-xl border border-white/10 bg-zinc-950 p-6 space-y-4">
        <h2 className="text-sm font-medium text-white">Hero Identity, Background &amp; Logo</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="text-zinc-400">Hero Title</span>
            <input value={form.heroTitle} onChange={(e) => setForm({ ...form, heroTitle: e.target.value })} className="w-full rounded-lg bg-[#0c0c10] border border-white/12 px-3 py-2 text-white" />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Tagline / Quote</span>
            <input value={form.about.quote} onChange={(e) => setForm({ ...form, about: { ...form.about, quote: e.target.value } })} className="w-full rounded-lg bg-[#0c0c10] border border-white/12 px-3 py-2 text-white" />
          </label>

          <div className="space-y-1.5">
            <span className="text-zinc-400 block">Hero Background Image (URL or Drive / Upload)</span>
            <div className="flex gap-2">
              <input
                value={form.heroBgUrl || ''}
                onChange={(e) => setForm({ ...form, heroBgUrl: e.target.value })}
                placeholder="/brand/hero-bg.jpg or Google Drive URL"
                className="flex-1 rounded-lg bg-[#0c0c10] border border-white/12 px-3 py-2 text-white"
              />
              <button
                type="button"
                onClick={() => heroBgInputRef.current?.click()}
                className="px-3 py-2 rounded-lg border border-white/15 text-zinc-200 cursor-pointer"
                title="Upload hero background"
              >
                <UploadCloud className="w-4 h-4" />
              </button>
              <input
                ref={heroBgInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleAssetUpload(f, 'heroBgUrl');
                }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-zinc-400 block">Site Logo (Transparent PNG)</span>
            <div className="flex gap-2">
              <input
                value={form.logoUrl || ''}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                placeholder="/brand/logo.png"
                className="flex-1 rounded-lg bg-[#0c0c10] border border-white/12 px-3 py-2 text-white"
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="px-3 py-2 rounded-lg border border-white/15 text-zinc-200 cursor-pointer"
                title="Upload logo"
              >
                <UploadCloud className="w-4 h-4" />
              </button>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/webp,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleAssetUpload(f, 'logoUrl');
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-zinc-950 p-6 space-y-4">
        <h2 className="text-sm font-medium text-white">About Section</h2>
        <label className="block space-y-1">
          <span className="text-zinc-400">Personal Introduction</span>
          <textarea rows={3} value={form.about.personalIntro} onChange={(e) => setForm({ ...form, about: { ...form.about, personalIntro: e.target.value } })} className="w-full rounded-lg bg-[#0c0c10] border border-white/12 px-3 py-2 text-white" />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1">
            <span className="text-zinc-400">Photography Experience</span>
            <textarea rows={3} value={form.about.photographyExperience} onChange={(e) => setForm({ ...form, about: { ...form.about, photographyExperience: e.target.value } })} className="w-full rounded-lg bg-[#0c0c10] border border-white/12 px-3 py-2 text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-zinc-400">Videography Experience</span>
            <textarea rows={3} value={form.about.videographyExperience} onChange={(e) => setForm({ ...form, about: { ...form.about, videographyExperience: e.target.value } })} className="w-full rounded-lg bg-[#0c0c10] border border-white/12 px-3 py-2 text-white" />
          </label>
        </div>
      </div>

      {/* Gear Dossier / Production Kit (Show/Hide + Full Editor) */}
      <div className="rounded-xl border border-white/10 bg-zinc-950 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-white/[0.08]">
          <div>
            <h2 className="text-sm font-medium text-white">Equipment &amp; Approach — Production Kit</h2>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Customize gear categories/items or hide this entire section from the public website.
            </p>
          </div>

          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.about.showEquipment !== false}
              onChange={(e) =>
                setForm({
                  ...form,
                  about: { ...form.about, showEquipment: e.target.checked },
                })
              }
              className="w-4 h-4 accent-[#f4f1ea]"
            />
            <span className="text-xs text-zinc-200">
              {form.about.showEquipment !== false ? 'Visible on site' : 'Hidden from site'}
            </span>
          </label>
        </div>

        <div className="space-y-4">
          {form.about.equipmentGroups.map((group, gIdx) => (
            <div key={group.id} className="rounded-lg border border-white/[0.08] bg-[#0c0c10] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  value={group.category}
                  onChange={(e) => {
                    const next = [...form.about.equipmentGroups];
                    next[gIdx] = { ...group, category: e.target.value };
                    setForm({ ...form, about: { ...form.about, equipmentGroups: next } });
                  }}
                  placeholder="Category name"
                  className="flex-1 min-w-[180px] rounded-md bg-zinc-950 border border-white/12 px-3 py-1.5 text-white font-medium"
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = form.about.equipmentGroups.filter((_, i) => i !== gIdx);
                    setForm({ ...form, about: { ...form.about, equipmentGroups: next } });
                  }}
                  className="text-rose-400 hover:text-rose-300 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove Group
                </button>
              </div>

              <input
                value={group.description}
                onChange={(e) => {
                  const next = [...form.about.equipmentGroups];
                  next[gIdx] = { ...group, description: e.target.value };
                  setForm({ ...form, about: { ...form.about, equipmentGroups: next } });
                }}
                placeholder="Short category description"
                className="w-full rounded-md bg-zinc-950 border border-white/10 px-3 py-1.5 text-zinc-300"
              />

              <div className="space-y-2">
                {group.items.map((item, iIdx) => (
                  <div key={iIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      value={item.name}
                      onChange={(e) => {
                        const nextGroups = [...form.about.equipmentGroups];
                        const nextItems = [...group.items];
                        nextItems[iIdx] = { ...item, name: e.target.value };
                        nextGroups[gIdx] = { ...group, items: nextItems };
                        setForm({ ...form, about: { ...form.about, equipmentGroups: nextGroups } });
                      }}
                      placeholder="Gear name"
                      className="sm:col-span-4 rounded-md bg-zinc-950 border border-white/10 px-2.5 py-1.5 text-white"
                    />
                    <input
                      value={item.details}
                      onChange={(e) => {
                        const nextGroups = [...form.about.equipmentGroups];
                        const nextItems = [...group.items];
                        nextItems[iIdx] = { ...item, details: e.target.value };
                        nextGroups[gIdx] = { ...group, items: nextItems };
                        setForm({ ...form, about: { ...form.about, equipmentGroups: nextGroups } });
                      }}
                      placeholder="Details / specs"
                      className="sm:col-span-5 rounded-md bg-zinc-950 border border-white/10 px-2.5 py-1.5 text-zinc-300"
                    />
                    <input
                      value={item.badge}
                      onChange={(e) => {
                        const nextGroups = [...form.about.equipmentGroups];
                        const nextItems = [...group.items];
                        nextItems[iIdx] = { ...item, badge: e.target.value };
                        nextGroups[gIdx] = { ...group, items: nextItems };
                        setForm({ ...form, about: { ...form.about, equipmentGroups: nextGroups } });
                      }}
                      placeholder="Badge"
                      className="sm:col-span-2 rounded-md bg-zinc-950 border border-white/10 px-2.5 py-1.5 text-zinc-300"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nextGroups = [...form.about.equipmentGroups];
                        const nextItems = group.items.filter((_, idx) => idx !== iIdx);
                        nextGroups[gIdx] = { ...group, items: nextItems };
                        setForm({ ...form, about: { ...form.about, equipmentGroups: nextGroups } });
                      }}
                      aria-label="Remove gear item"
                      className="sm:col-span-1 text-rose-400 hover:text-rose-300 flex justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    const nextGroups = [...form.about.equipmentGroups];
                    const nextItems = [
                      ...group.items,
                      { name: '', details: '', badge: 'Gear' },
                    ];
                    nextGroups[gIdx] = { ...group, items: nextItems };
                    setForm({ ...form, about: { ...form.about, equipmentGroups: nextGroups } });
                  }}
                  className="text-[11px] text-zinc-400 hover:text-white inline-flex items-center gap-1 pt-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Gear Item
                </button>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() => {
              const nextGroups = [
                ...form.about.equipmentGroups,
                {
                  id: `eq-${Date.now()}`,
                  category: 'New Category',
                  description: '',
                  items: [{ name: '', details: '', badge: 'Kit' }],
                },
              ];
              setForm({ ...form, about: { ...form.about, equipmentGroups: nextGroups } });
            }}
            className="px-3.5 py-2 rounded-lg border border-white/15 text-zinc-200 hover:bg-white/[0.05] text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Equipment Category
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-zinc-950 p-6 space-y-4">
        <h2 className="text-sm font-medium text-white">Contact &amp; Social</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="text-zinc-400">WhatsApp Number (with country code)</span>
            <input
              value={form.contact.whatsappNumber || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  contact: { ...form.contact, whatsappNumber: e.target.value },
                })
              }
              placeholder="919567272816"
              className="w-full rounded-lg bg-[#0c0c10] border border-white/12 px-3 py-2 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Email</span>
            <input
              value={form.contact.email}
              onChange={(e) =>
                setForm({
                  ...form,
                  contact: { ...form.contact, email: e.target.value },
                })
              }
              className="w-full rounded-lg bg-[#0c0c10] border border-white/12 px-3 py-2 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Instagram Handle</span>
            <input value={form.contact.instagramHandle} onChange={(e) => setForm({ ...form, contact: { ...form.contact, instagramHandle: e.target.value } })} className="w-full rounded-lg bg-[#0c0c10] border border-white/12 px-3 py-2 text-white" />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Location</span>
            <input value={form.contact.locationLabel} onChange={(e) => setForm({ ...form, contact: { ...form.contact, locationLabel: e.target.value } })} className="w-full rounded-lg bg-[#0c0c10] border border-white/12 px-3 py-2 text-white" />
          </label>
        </div>
      </div>
    </form>
  );
}

/* =========================================================
   Google Drive Integration Panel
   ========================================================= */
interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  thumbnailLink?: string;
}

export function DriveManager({
  status,
  onRefresh,
  onToast,
}: {
  status: DrivePublicSettings | null;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, isError?: boolean) => void;
}) {
  const extendedStatus = status as (DrivePublicSettings & {
    needsReconnect?: boolean;
    rootConfigured?: boolean;
    rootFolderId?: string | null;
    reason?: string | null;
  }) | null;

  const [files, setFiles] = useState<DriveFile[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [rootId, setRootId] = useState<string | null>(extendedStatus?.rootFolderId || null);
  const [breadcrumbs, setBreadcrumbs] = useState<Array<{ id: string; name: string }>>([]);

  const currentFolderId = breadcrumbs.length > 0 ? breadcrumbs[breadcrumbs.length - 1].id : rootId || '';

  const formatBytes = (raw?: string) => {
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return '—';
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleConnect = async () => {
    const res = await fetch('/api/media-admin/drive/auth');
    const data = await res.json();
    if (!res.ok) {
      onToast(data.error || 'OAuth not configured.', true);
      return;
    }
    window.location.href = data.url;
  };

  const handleBrowse = async (folderId?: string, folderName?: string, resetCrumb = false) => {
    setLoading(true);
    try {
      const qs = folderId ? `?folderId=${encodeURIComponent(folderId)}` : '';
      const res = await fetch(`/api/media-admin/drive/files${qs}`);
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || 'Unable to list Drive files.', true);
        if (data.needsReconnect) await onRefresh();
        return;
      }
      setFiles(data.files || []);
      setSelected([]);
      const resolvedRoot = data.rootFolderId || rootId;
      setRootId(resolvedRoot);
      const resolvedFolder = data.folderId || resolvedRoot;
      if (resetCrumb || breadcrumbs.length === 0) {
        setBreadcrumbs([{ id: resolvedFolder, name: 'Portfolio Root' }]);
      } else if (folderId && folderName) {
        setBreadcrumbs((prev) => {
          const idx = prev.findIndex((c) => c.id === folderId);
          return idx >= 0 ? prev.slice(0, idx + 1) : [...prev, { id: folderId, name: folderName }];
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateFolder = async () => {
    const name = window.prompt('New folder name:');
    if (!name || !name.trim()) return;
    const res = await fetch('/api/media-admin/drive/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'mkdir', parentId: currentFolderId || undefined, name: name.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      onToast(data.error || 'Failed to create folder.', true);
      return;
    }
    onToast(`Created folder "${name.trim()}".`);
    await handleBrowse(currentFolderId || undefined);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (currentFolderId) fd.append('folderId', currentFolderId);
      const res = await fetch('/api/media-admin/drive/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || 'Upload failed.', true);
        return;
      }
      onToast(`Uploaded "${file.name}" to Google Drive.`);
      await handleBrowse(currentFolderId || undefined);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleRename = async (f: DriveFile) => {
    const name = window.prompt('Rename item:', f.name);
    if (!name || !name.trim() || name.trim() === f.name) return;
    const res = await fetch('/api/media-admin/drive/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'rename', fileId: f.id, name: name.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      onToast(data.error || 'Rename failed.', true);
      return;
    }
    onToast(`Renamed to "${name.trim()}".`);
    await handleBrowse(currentFolderId || undefined);
  };

  const handleMove = async (f: DriveFile) => {
    const targetFolderId = window.prompt('Enter destination folder ID (must be inside Portfolio Root):', currentFolderId);
    if (!targetFolderId || !targetFolderId.trim()) return;
    const res = await fetch('/api/media-admin/drive/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'move', fileId: f.id, targetFolderId: targetFolderId.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      onToast(data.error || 'Move failed.', true);
      return;
    }
    onToast(`Moved "${f.name}".`);
    await handleBrowse(currentFolderId || undefined);
  };

  const handleDelete = async (f: DriveFile) => {
    if (!window.confirm(`Move "${f.name}" to Google Drive Trash?`)) return;
    const res = await fetch(`/api/media-admin/drive/files?fileId=${encodeURIComponent(f.id)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) {
      onToast(data.error || 'Delete failed.', true);
      return;
    }
    onToast(`Moved "${f.name}" to Trash.`);
    await handleBrowse(currentFolderId || undefined);
  };

  const handleImport = async () => {
    const toImport = files.filter((f) => selected.includes(f.id) && f.mimeType !== 'application/vnd.google-apps.folder');
    if (toImport.length === 0) return;
    const res = await fetch('/api/media-admin/drive/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ files: toImport }),
    });
    const data = await res.json();
    if (res.ok) {
      onToast(`Imported ${data.imported} as Draft (${data.skippedDuplicates} duplicates skipped).`);
      setSelected([]);
      await onRefresh();
    } else {
      onToast(data.error || 'Import failed.', true);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Disconnect Google Drive? Stored encrypted server-side tokens will be cleared.')) return;
    await fetch('/api/media-admin/drive/disconnect', { method: 'POST' });
    setFiles([]);
    setBreadcrumbs([]);
    onToast('Google Drive disconnected.');
    await onRefresh();
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl text-white">Google Drive</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Persistent OAuth connection encrypted at rest (AES-256-GCM). Access is restricted server-side to{' '}
          <code className="text-zinc-300">GOOGLE_DRIVE_ROOT_FOLDER_ID</code> and its subfolders.
        </p>
      </div>

      <div className="rounded-xl border border-white/10 bg-zinc-950 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <HardDrive className={`w-5 h-5 ${status?.connected ? 'text-emerald-400' : extendedStatus?.needsReconnect ? 'text-amber-400' : 'text-zinc-400'}`} />
            <div>
              <div className="text-sm font-medium text-white">
                {status?.connected
                  ? `Connected${status.connectedEmail ? ` (${status.connectedEmail})` : ''}`
                  : extendedStatus?.needsReconnect
                  ? 'Reconnect Required (Token Expired or Revoked)'
                  : 'Not Connected'}
              </div>
              <div className="text-[11px] text-zinc-500">
                {status?.configured
                  ? extendedStatus?.rootConfigured === false
                    ? 'Missing GOOGLE_DRIVE_ROOT_FOLDER_ID in .env.local'
                    : 'OAuth credentials ready · auto-refresh enabled'
                  : 'Missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET in .env.local'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {status?.connected ? (
              <>
                <button
                  type="button"
                  onClick={() => void handleBrowse(undefined, 'Portfolio Root', true)}
                  className="px-3.5 py-2 rounded-lg bg-[#f4f1ea] text-[#08080b] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Browse Portfolio Folder
                </button>
                <button
                  type="button"
                  onClick={handleConnect}
                  className="px-3.5 py-2 rounded-lg border border-white/15 text-zinc-200 hover:text-white text-xs cursor-pointer"
                >
                  Reconnect
                </button>
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="px-3.5 py-2 rounded-lg border border-rose-500/30 text-rose-300 text-xs cursor-pointer"
                >
                  Disconnect
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleConnect}
                className="px-4 py-2 rounded-lg bg-[#f4f1ea] text-[#08080b] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {extendedStatus?.needsReconnect ? 'Reconnect Google Drive' : 'Connect Google Drive'}
              </button>
            )}
          </div>
        </div>

        {!status?.configured && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200 space-y-1">
            <p className="font-medium">Server setup required for persistent Drive OAuth:</p>
            <p className="text-amber-200/80">
              Add <code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code>, and{' '}
              <code>GOOGLE_DRIVE_ROOT_FOLDER_ID</code> in <code>.env.local</code>. Redirect URI:{' '}
              <code>/api/media-admin/drive/callback</code>.
            </p>
          </div>
        )}
      </div>

      {breadcrumbs.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-zinc-950 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={crumb.id}>
                  {idx > 0 && <span className="text-zinc-600">/</span>}
                  <button
                    type="button"
                    onClick={() => void handleBrowse(crumb.id, crumb.name)}
                    className={`cursor-pointer ${
                      idx === breadcrumbs.length - 1 ? 'text-white font-medium' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {crumb.name}
                  </button>
                </React.Fragment>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCreateFolder}
                className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-zinc-200 hover:text-white cursor-pointer"
              >
                + New Folder
              </button>
              <label className="px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/35 text-xs text-cyan-200 cursor-pointer">
                {uploading ? 'Uploading...' : 'Upload File'}
                <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} />
              </label>
              <button
                type="button"
                onClick={handleImport}
                disabled={selected.length === 0}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 text-black text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                Import ({selected.length})
              </button>
            </div>
          </div>

          <div className="text-[11px] text-zinc-500">
            {loading ? 'Loading...' : `${files.length} items in this folder`}
          </div>

          {files.length === 0 && !loading ? (
            <div className="text-xs text-zinc-500 py-6 text-center">Folder is empty.</div>
          ) : (
            <div className="divide-y divide-white/[0.06] text-xs">
              {files.map((f) => {
                const isFolder = f.mimeType === 'application/vnd.google-apps.folder';
                return (
                  <div key={f.id} className="flex flex-wrap items-center justify-between py-2.5 gap-3">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {!isFolder ? (
                        <input
                          type="checkbox"
                          checked={selected.includes(f.id)}
                          onChange={() =>
                            setSelected((p) => (p.includes(f.id) ? p.filter((x) => x !== f.id) : [...p, f.id]))
                          }
                        />
                      ) : (
                        <Folder className="w-4 h-4 text-amber-400 shrink-0" />
                      )}
                      {f.thumbnailLink && !isFolder && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={f.thumbnailLink}
                          alt={f.name}
                          className="w-8 h-8 rounded object-cover border border-white/10 shrink-0"
                        />
                      )}
                      <span className="truncate text-zinc-200">{f.name}</span>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] shrink-0">
                      <span className="text-zinc-500 hidden sm:inline">
                        {isFolder ? 'folder' : `${f.mimeType.split('/')[0]} · ${formatBytes(f.size)}`}
                      </span>
                      {isFolder ? (
                        <button
                          type="button"
                          onClick={() => void handleBrowse(f.id, f.name)}
                          className="text-cyan-300 hover:text-white cursor-pointer"
                        >
                          Open →
                        </button>
                      ) : (
                        <a
                          href={`/api/media-admin/drive/download?fileId=${encodeURIComponent(f.id)}`}
                          className="text-zinc-300 hover:text-white"
                        >
                          Download
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleRename(f)}
                        className="text-zinc-400 hover:text-white cursor-pointer"
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleMove(f)}
                        className="text-zinc-400 hover:text-white cursor-pointer"
                      >
                        Move
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(f)}
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   Storage, Activity Logs & Settings
   ========================================================= */
export function StorageView({ summary }: { summary: DashboardSummary | null }) {
  const bytes = summary?.totals.storageBytes || 0;
  const mb = (bytes / (1024 * 1024)).toFixed(2);
  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="font-display text-3xl text-white">Storage &amp; Processing</h1>
      <div className="rounded-xl border border-white/10 bg-zinc-950 p-6 space-y-4 text-sm">
        <div className="flex justify-between">
          <span className="text-zinc-400">Tracked Local Uploads</span>
          <span className="text-white font-medium">{mb} MB</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">Photographs</span>
          <span className="text-white">{summary?.totals.photos ?? 0}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">Videos</span>
          <span className="text-white">{summary?.totals.videos ?? 0}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">Reels</span>
          <span className="text-white">{summary?.totals.reels ?? 0}</span>
        </div>
        <p className="text-xs text-zinc-500 pt-3 border-t border-white/[0.06]">
          Uploaded originals are stored safely under <code>public/uploads/</code>. Next.js Image Optimization automatically serves WebP/AVIF responsive sizes for public views.
        </p>
      </div>
    </div>
  );
}

export function ActivityLogsView({ logs }: { logs: AuditLogRecord[] }) {
  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="font-display text-3xl text-white">Activity Logs</h1>
      <div className="rounded-xl border border-white/10 bg-zinc-950 divide-y divide-white/[0.06]">
        {logs.map((log) => (
          <div key={log.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="space-y-0.5">
              <div className="text-zinc-200">{log.summary}</div>
              <div className="text-[11px] text-zinc-500">{log.actorEmail} · {log.action}</div>
            </div>
            <span className="text-[11px] text-zinc-500 shrink-0 tabular-nums">
              {new Date(log.createdAt).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SettingsView({
  user,
  usingDefaultCredentials,
  onLogout,
}: {
  user: SafeAdminUser;
  usingDefaultCredentials: boolean;
  onLogout: () => Promise<void>;
}) {
  return (
    <div className="space-y-6 max-w-3xl text-xs">
      <h1 className="font-display text-3xl text-white">Settings</h1>
      <div className="rounded-xl border border-white/10 bg-zinc-950 p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm text-white">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Administrator Session</span>
        </div>
        <div className="space-y-1 text-zinc-400">
          <div>Email: <span className="text-white">{user.email}</span></div>
          <div>Role: <span className="text-white uppercase">{user.role}</span></div>
        </div>
        {usingDefaultCredentials && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Using local default admin credentials. Set <code>ADMIN_EMAIL</code>, <code>ADMIN_PASSWORD</code>, and <code>ADMIN_SESSION_SECRET</code> in <code>.env.local</code> before production deployment.
            </span>
          </div>
        )}
        <button type="button" onClick={onLogout} className="px-4 py-2 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/10 cursor-pointer">
          Sign Out
        </button>
      </div>
    </div>
  );
}
