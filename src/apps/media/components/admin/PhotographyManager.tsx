'use client';

import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  Search,
  Trash2,
  Edit3,
  Check,
  X,
  Star,
  GripVertical,
  CheckSquare,
  Square,
} from 'lucide-react';
import { AdminPhotoRecord, MediaEventRecord } from '@media/types/admin';
import { MediaPublishStatus, PhotoCategoryConfig } from '@media/types/media';

interface PhotographyManagerProps {
  photos: AdminPhotoRecord[];
  categories: PhotoCategoryConfig[];
  events: MediaEventRecord[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, isError?: boolean) => void;
}

export default function PhotographyManager({
  photos,
  categories,
  events,
  onRefresh,
  onToast,
}: PhotographyManagerProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [editing, setEditing] = useState<AdminPhotoRecord | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = photos.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        (p.caption || '').toLowerCase().includes(q) ||
        (p.eventName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    let successCount = 0;

    try {
      for (const file of Array.from(fileList)) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('folder', 'photos');

        const upRes = await fetch('/api/media-admin/upload', { method: 'POST', body: fd });
        const upData = await upRes.json();
        if (!upRes.ok) {
          onToast(upData.error || `Upload failed for ${file.name}`, true);
          continue;
        }

        // Read natural dimensions before saving Draft record
        const dims = await new Promise<{ w: number; h: number }>((resolve) => {
          const img = new window.Image();
          img.onload = () => resolve({ w: img.naturalWidth || 1400, h: img.naturalHeight || 1050 });
          img.onerror = () => resolve({ w: 1400, h: 1050 });
          img.src = upData.url;
        });

        const title = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim();
        const saveRes = await fetch('/api/media-admin/photos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title || 'Untitled Photograph',
            url: upData.url,
            thumbnailUrl: upData.url,
            width: dims.w,
            height: dims.h,
            category: categoryFilter !== 'All' ? categoryFilter : 'Editorial',
            originalFilename: upData.originalFilename,
            fileSizeBytes: upData.sizeBytes,
          }),
        });

        if (saveRes.ok) successCount++;
      }

      if (successCount > 0) {
        onToast(`Uploaded ${successCount} photo(s) as Draft.`);
        await onRefresh();
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkStatus = async (status: MediaPublishStatus) => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Set ${selectedIds.length} selected photograph(s) to ${status}?`)) return;

    const res = await fetch('/api/media-admin/photos', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'bulk-status', ids: selectedIds, status }),
    });
    if (res.ok) {
      onToast(`Updated ${selectedIds.length} photo(s) to ${status}.`);
      setSelectedIds([]);
      await onRefresh();
    } else {
      onToast('Failed to update selected photos.', true);
    }
  };

  const handleDelete = async (photo: AdminPhotoRecord) => {
    if (!window.confirm(`Delete "${photo.title}"? This removes it from the gallery.`)) return;
    const res = await fetch(`/api/media-admin/photos?id=${encodeURIComponent(photo.id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      onToast(`Deleted "${photo.title}".`);
      setSelectedIds((prev) => prev.filter((x) => x !== photo.id));
      await onRefresh();
    } else {
      onToast('Delete failed.', true);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await fetch('/api/media-admin/photos', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'update', photo: editing }),
    });
    if (res.ok) {
      onToast(`Saved "${editing.title}" (${editing.status}).`);
      setEditing(null);
      await onRefresh();
    } else {
      onToast('Failed to save changes.', true);
    }
  };

  const handleDropReorder = async (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const ordered = [...photos];
    const fromIdx = ordered.findIndex((p) => p.id === draggedId);
    const toIdx = ordered.findIndex((p) => p.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const [moved] = ordered.splice(fromIdx, 1);
    ordered.splice(toIdx, 0, moved);
    setDraggedId(null);

    const res = await fetch('/api/media-admin/photos', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'reorder', orderedIds: ordered.map((p) => p.id) }),
    });
    if (res.ok) {
      onToast('Photo order updated.');
      await onRefresh();
    }
  };

  const editableCategories = categories.filter((c) => c.slug !== 'All');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-white">Photography</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Uploads are saved as Drafts first. Review metadata, then publish when ready.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="px-4 py-2.5 rounded-lg bg-[#f4f1ea] hover:bg-white text-[#08080b] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          <UploadCloud className="w-4 h-4" />
          <span>{uploading ? 'Uploading...' : 'Upload Photos'}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-xl border border-dashed p-6 text-center transition-colors ${
          isDragOver
            ? 'border-[#f4f1ea] bg-white/[0.06]'
            : 'border-white/15 bg-zinc-950/60'
        }`}
      >
        <p className="text-xs text-zinc-300">
          {uploading
            ? 'Processing & saving uploads to Draft...'
            : 'Drag & drop one or multiple photographs here (JPEG, PNG, WebP, AVIF · max 25 MB each)'}
        </p>
      </div>

      {/* Search, Filters & Bulk Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles, captions..."
              className="pl-8 pr-3 py-2 rounded-lg bg-zinc-950 border border-white/10 text-xs text-white focus:outline-none focus:border-white/35"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-zinc-950 border border-white/10 text-xs text-zinc-200"
          >
            <option value="All">All categories</option>
            {editableCategories.map((c) => (
              <option key={c.id} value={c.slug}>{c.label}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-zinc-950 border border-white/10 text-xs text-zinc-200"
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-zinc-400">{selectedIds.length} selected</span>
            <button
              type="button"
              onClick={() => handleBulkStatus('published')}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-pointer"
            >
              Publish Selected
            </button>
            <button
              type="button"
              onClick={() => handleBulkStatus('draft')}
              className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 cursor-pointer"
            >
              Move to Draft
            </button>
          </div>
        )}
      </div>

      {/* Photo Grid (supports drag-and-drop reordering) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((photo) => {
          const isSelected = selectedIds.includes(photo.id);
          return (
            <div
              key={photo.id}
              draggable
              onDragStart={() => setDraggedId(photo.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropReorder(photo.id)}
              className={`rounded-xl overflow-hidden border bg-zinc-950/90 transition-colors ${
                isSelected ? 'border-[#f4f1ea]' : 'border-white/10 hover:border-white/25'
              }`}
            >
              <div className="relative aspect-[4/3] bg-black overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.thumbnailUrl || photo.url}
                  alt={photo.alt || photo.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleSelect(photo.id)}
                    aria-label={`Select ${photo.title}`}
                    className="p-1 rounded bg-black/70 text-white cursor-pointer"
                  >
                    {isSelected ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                  </button>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-medium ${
                      photo.status === 'published'
                        ? 'bg-emerald-500/85 text-black'
                        : photo.status === 'draft'
                        ? 'bg-amber-400/90 text-black'
                        : 'bg-zinc-700 text-zinc-100'
                    }`}
                  >
                    {photo.status}
                  </span>
                </div>
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                  {photo.isFeatured && (
                    <span className="p-1 rounded bg-black/70 text-amber-300">
                      <Star className="w-3.5 h-3.5 fill-amber-300" />
                    </span>
                  )}
                  <span className="p-1 rounded bg-black/70 text-zinc-300 cursor-grab" title="Drag to reorder">
                    <GripVertical className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>

              <div className="p-3.5 space-y-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-medium text-white truncate">{photo.title}</h3>
                  <p className="text-[11px] text-zinc-400 truncate">
                    {photo.category}{photo.eventName ? ` · ${photo.eventName}` : ''} · {photo.year || '—'}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-[11px]">
                  <button
                    type="button"
                    onClick={() => setEditing({ ...photo })}
                    className="inline-flex items-center gap-1 text-zinc-300 hover:text-white cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(photo)}
                    className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Metadata Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-[#0c0c10] border border-white/15 p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-display text-xl text-white">Edit Photograph</h2>
              <button type="button" onClick={() => setEditing(null)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="space-y-1 sm:col-span-2">
                <span className="text-zinc-400">Title</span>
                <input
                  required
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="text-zinc-400">Caption</span>
                <input
                  value={editing.caption || ''}
                  onChange={(e) => setEditing({ ...editing, caption: e.target.value })}
                  className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="text-zinc-400">Description</span>
                <textarea
                  rows={3}
                  value={editing.description || ''}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-zinc-400">Category</span>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white"
                >
                  {editableCategories.map((c) => (
                    <option key={c.id} value={c.slug}>{c.label}</option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-zinc-400">Event</span>
                <select
                  value={editing.eventId || ''}
                  onChange={(e) => setEditing({ ...editing, eventId: e.target.value })}
                  className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white"
                >
                  <option value="">None</option>
                  {events.map((evt) => (
                    <option key={evt.id} value={evt.id}>{evt.title}</option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-zinc-400">Year / Date</span>
                <input
                  value={editing.year || ''}
                  onChange={(e) => setEditing({ ...editing, year: e.target.value })}
                  className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-zinc-400">Location</span>
                <input
                  value={editing.location || ''}
                  onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                  className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="text-zinc-400">Alt Text (Accessibility)</span>
                <input
                  value={editing.alt || ''}
                  onChange={(e) => setEditing({ ...editing, alt: e.target.value })}
                  className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-zinc-400">Visibility Status</span>
                <select
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as MediaPublishStatus })
                  }
                  className="w-full rounded-lg bg-zinc-950 border border-white/12 px-3 py-2 text-white"
                >
                  <option value="draft">Draft (Hidden from public)</option>
                  <option value="published">Published (Live)</option>
                  <option value="archived">Archived</option>
                </select>
              </label>

              <label className="flex items-center gap-2 pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.isFeatured)}
                  onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
                />
                <span className="text-zinc-200">Featured Photograph</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-white/15 text-xs text-zinc-300 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#f4f1ea] text-[#08080b] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Check className="w-3.5 h-3.5" /> Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
