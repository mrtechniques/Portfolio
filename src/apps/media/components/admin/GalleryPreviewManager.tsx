'use client';

import React, { useState, useMemo } from 'react';
import {
  GripVertical,
  Save,
  RefreshCw,
  Monitor,
  Tablet,
  Smartphone,
  ExternalLink,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Star,
} from 'lucide-react';
import { AdminPhotoRecord } from '@media/types/admin';
import { PhotoCategoryConfig } from '@media/types/media';

interface GalleryPreviewManagerProps {
  photos: AdminPhotoRecord[];
  categories: PhotoCategoryConfig[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, isError?: boolean) => void;
}

export default function GalleryPreviewManager({
  photos,
  categories,
  onRefresh,
  onToast,
}: GalleryPreviewManagerProps) {
  const [localOrder, setLocalOrder] = useState<string[]>(() => photos.map((p) => p.id));
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [showDrafts, setShowDrafts] = useState(true);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewKey, setPreviewKey] = useState<number>(1);

  // Sync localOrder when photos length or membership changes cleanly
  const orderedPhotos = useMemo(() => {
    const byId = new Map(photos.map((p) => [p.id, p]));
    const list: AdminPhotoRecord[] = [];
    for (const id of localOrder) {
      const p = byId.get(id);
      if (p) {
        list.push(p);
        byId.delete(id);
      }
    }
    byId.forEach((p) => list.push(p));
    return list;
  }, [photos, localOrder]);

  const visiblePhotos = useMemo(() => {
    return orderedPhotos.filter((p) => {
      if (!showDrafts && p.status !== 'published') return false;
      if (filterCategory !== 'All' && p.category !== filterCategory) return false;
      return true;
    });
  }, [orderedPhotos, showDrafts, filterCategory]);

  // Arrowads-inspired 3-column balanced masonry distribution
  const masonryCols = useMemo(() => {
    const cols: { item: AdminPhotoRecord; orderNum: number }[][] = [[], [], []];
    visiblePhotos.forEach((item, idx) => {
      cols[idx % 3].push({ item, orderNum: idx + 1 });
    });
    return cols;
  }, [visiblePhotos]);

  const moveItem = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const ids = orderedPhotos.map((p) => p.id);
    const fromIdx = ids.indexOf(fromId);
    const toIdx = ids.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    setLocalOrder(ids);
    setIsDirty(true);
  };

  const stepItem = (id: string, delta: -1 | 1) => {
    const ids = orderedPhotos.map((p) => p.id);
    const idx = ids.indexOf(id);
    const nextIdx = idx + delta;
    if (idx === -1 || nextIdx < 0 || nextIdx >= ids.length) return;
    const [moved] = ids.splice(idx, 1);
    ids.splice(nextIdx, 0, moved);
    setLocalOrder(ids);
    setIsDirty(true);
  };

  const handleSaveOrder = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/media-admin/photos', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'reorder',
          orderedIds: orderedPhotos.map((p) => p.id),
        }),
      });
      if (!res.ok) {
        onToast('Failed to save gallery order.', true);
        return;
      }
      setIsDirty(false);
      await onRefresh();
      setPreviewKey((k) => k + 1);
      onToast('Masonry grid order saved & live preview refreshed.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggleStatus = async (photo: AdminPhotoRecord) => {
    const nextStatus = photo.status === 'published' ? 'draft' : 'published';
    const res = await fetch('/api/media-admin/photos', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'update',
        photo: { id: photo.id, status: nextStatus },
      }),
    });
    if (res.ok) {
      await onRefresh();
      setPreviewKey((k) => k + 1);
      onToast(`"${photo.title}" set to ${nextStatus}.`);
    }
  };

  const handleQuickToggleFeatured = async (photo: AdminPhotoRecord) => {
    const res = await fetch('/api/media-admin/photos', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'update',
        photo: { id: photo.id, isFeatured: !photo.isFeatured },
      }),
    });
    if (res.ok) {
      await onRefresh();
      setPreviewKey((k) => k + 1);
      onToast(`"${photo.title}" ${photo.isFeatured ? 'unfeatured' : 'featured'}.`);
    }
  };

  const previewWidthClass =
    previewDevice === 'mobile'
      ? 'w-[390px]'
      : previewDevice === 'tablet'
      ? 'w-[768px]'
      : 'w-full';

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-white">Gallery &amp; Live Preview</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Drag photographs to arrange the masonry sequence. Order badges (#1, #2, #3…) mirror the live site.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewKey((k) => k + 1)}
            className="px-3 py-2 rounded-lg border border-white/15 text-xs text-zinc-200 hover:bg-white/[0.06] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Preview
          </button>
          <button
            type="button"
            onClick={handleSaveOrder}
            disabled={!isDirty || saving}
            className="px-4 py-2 rounded-lg bg-[#f4f1ea] hover:bg-white disabled:opacity-45 text-[#08080b] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : isDirty ? 'Save Order' : 'Order Saved'}
          </button>
        </div>
      </div>

      {/* Split Layout: Arrowads-Style Masonry Arranger + Live Site Iframe */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Visual Masonry Arrangement Grid */}
        <div className="xl:col-span-5 rounded-xl border border-white/10 bg-zinc-950 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08] text-xs">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#0c0c10] border border-white/12 text-zinc-200"
            >
              <option value="All">All categories</option>
              {categories
                .filter((c) => c.slug !== 'All')
                .map((c) => (
                  <option key={c.id} value={c.slug}>{c.label}</option>
                ))}
            </select>

            <button
              type="button"
              onClick={() => setShowDrafts((p) => !p)}
              className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-white cursor-pointer"
            >
              {showDrafts ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{showDrafts ? 'Showing Drafts' : 'Published Only'}</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5 items-start max-h-[70vh] overflow-y-auto pr-1">
            {masonryCols.map((col, colIdx) => (
              <div key={colIdx} className="flex flex-col gap-2.5">
                {col.map(({ item, orderNum }) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() => setDraggedId(item.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedId) moveItem(draggedId, item.id);
                      setDraggedId(null);
                    }}
                    className={`group relative rounded-lg overflow-hidden border bg-black cursor-grab active:cursor-grabbing transition-all ${
                      draggedId === item.id
                        ? 'opacity-40 border-[#f4f1ea]'
                        : 'border-white/10 hover:border-white/40'
                    }`}
                  >
                    <div
                      className="relative w-full"
                      style={{
                        aspectRatio: `${item.width || 4} / ${item.height || 5}`,
                        maxHeight: '180px',
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.thumbnailUrl || item.url}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30" />

                      {/* Order Badge (Arrowads-style #1, #2, #3) */}
                      <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                        <span className="px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-bold text-amber-300 tabular-nums">
                          #{orderNum}
                        </span>
                        <span
                          className={`w-2 h-2 rounded-full ${
                            item.status === 'published' ? 'bg-emerald-400' : 'bg-amber-400'
                          }`}
                          title={item.status}
                        />
                      </div>

                      <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleQuickToggleFeatured(item);
                          }}
                          title="Toggle featured"
                          className="p-0.5 rounded bg-black/70 text-zinc-200 hover:text-amber-300 cursor-pointer"
                        >
                          <Star className={`w-3 h-3 ${item.isFeatured ? 'fill-amber-300 text-amber-300' : ''}`} />
                        </button>
                        <GripVertical className="w-3 h-3 text-white/70" />
                      </div>

                      <div className="absolute inset-x-1.5 bottom-1.5 space-y-1">
                        <p className="text-[10px] text-white font-medium truncate leading-tight">
                          {item.title}
                        </p>
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                stepItem(item.id, -1);
                              }}
                              aria-label="Move earlier"
                              className="p-0.5 rounded bg-black/75 text-white hover:bg-white hover:text-black cursor-pointer"
                            >
                              <ArrowLeft className="w-2.5 h-2.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                stepItem(item.id, 1);
                              }}
                              aria-label="Move later"
                              className="p-0.5 rounded bg-black/75 text-white hover:bg-white hover:text-black cursor-pointer"
                            >
                              <ArrowRight className="w-2.5 h-2.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleQuickToggleStatus(item);
                            }}
                            className="px-1.5 py-0.5 rounded bg-black/75 text-[9px] uppercase text-zinc-200 hover:text-white cursor-pointer"
                          >
                            {item.status === 'published' ? 'Live' : 'Draft'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Right: Live Site Preview Iframe */}
        <div className="xl:col-span-7 rounded-xl border border-white/10 bg-zinc-950 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-zinc-300 font-medium">Live Website Preview</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                aria-label="Desktop preview"
                className={`p-1.5 rounded-md cursor-pointer ${previewDevice === 'desktop' ? 'bg-[#f4f1ea] text-[#08080b]' : 'text-zinc-400 hover:text-white'}`}
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('tablet')}
                aria-label="Tablet preview"
                className={`p-1.5 rounded-md cursor-pointer ${previewDevice === 'tablet' ? 'bg-[#f4f1ea] text-[#08080b]' : 'text-zinc-400 hover:text-white'}`}
              >
                <Tablet className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                aria-label="Mobile preview"
                className={`p-1.5 rounded-md cursor-pointer ${previewDevice === 'mobile' ? 'bg-[#f4f1ea] text-[#08080b]' : 'text-zinc-400 hover:text-white'}`}
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
              <a
                href="/#photography"
                target="_blank"
                rel="noopener noreferrer"
                className="ml-2 p-1.5 rounded-md text-zinc-400 hover:text-white"
                title="Open live gallery in new tab"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="bg-[#050507] p-3 flex justify-center overflow-x-auto">
            <iframe
              key={previewKey}
              src={`/?preview=${previewKey}#photography`}
              title="Live Portfolio Preview"
              className={`${previewWidthClass} h-[640px] rounded-lg border border-white/10 bg-[#08080b] transition-all duration-300`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
