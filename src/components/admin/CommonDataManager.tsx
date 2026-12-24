'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Layers, Rocket, Save, Plus, Trash2 } from 'lucide-react';
import { CommonDataDocument, ScopeMeta, SharedSocialLink } from '@home/types/centralCms';

export default function CommonDataManager() {
  const [doc, setDoc] = useState<CommonDataDocument | null>(null);
  const [meta, setMeta] = useState<ScopeMeta | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const notify = useCallback((text: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ text, kind });
    setTimeout(() => setToast((cur) => (cur?.text === text ? null : cur)), 3200);
  }, []);

  const load = useCallback(async () => {
    const res = await fetch('/api/central/scope/common', { cache: 'no-store' });
    if (!res.ok) return;
    const json = (await res.json()) as { draft: CommonDataDocument; meta: ScopeMeta };
    setDoc(json.draft);
    setMeta(json.meta);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  const update = (updater: (prev: CommonDataDocument) => CommonDataDocument) => {
    setDoc((prev) => (prev ? updater(prev) : prev));
    setDirty(true);
  };

  const handleSave = async () => {
    if (!doc) return;
    setBusy(true);
    try {
      const res = await fetch('/api/central/scope/common', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: doc }),
      });
      const json = (await res.json()) as { data?: CommonDataDocument; meta?: ScopeMeta; error?: string };
      if (!res.ok) {
        notify(json.error || 'Failed to save draft', 'err');
        return;
      }
      if (json.data) setDoc(json.data);
      if (json.meta) setMeta(json.meta);
      setDirty(false);
      notify('Common Data draft saved');
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async () => {
    setBusy(true);
    try {
      if (dirty && doc) {
        await handleSave();
      }
      const res = await fetch('/api/central/publish/common', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'publish' }),
      });
      const json = (await res.json()) as { meta?: ScopeMeta; error?: string };
      if (!res.ok) {
        notify(json.error || 'Publish failed', 'err');
        return;
      }
      if (json.meta) setMeta(json.meta);
      notify('Common Data published to all configured websites!');
    } finally {
      setBusy(false);
    }
  };

  if (!doc) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-[#050814] text-slate-400 flex items-center justify-center font-mono text-xs">
        Loading Common Data...
      </div>
    );
  }

  return (
    <main className="min-h-[calc(100vh-3.5rem)] bg-[#050814] text-slate-100 p-5 sm:p-8">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-xl border px-4 py-2.5 text-xs shadow-2xl flex items-center gap-2 ${
            toast.kind === 'ok'
              ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-100'
              : 'bg-rose-950/95 border-rose-500/40 text-rose-100'
          }`}
        >
          {toast.kind === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-violet-300">
              <Layers className="w-3.5 h-3.5" />
              <span>Shared Records {dirty ? '· unsaved changes' : ''}</span>
            </div>
            <h1 className="text-2xl font-semibold text-white mt-1">Common Data Management</h1>
            <p className="text-xs text-slate-400 mt-1">
              Store shared identity, branding, contact, socials, resume, and SEO once — with per-site toggles and overrides.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 hover:bg-white/15 px-3.5 py-2 text-xs font-medium text-white cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" /> Save Draft
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handlePublish()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-500 hover:bg-violet-400 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <Rocket className="w-3.5 h-3.5" /> Publish
            </button>
          </div>
        </div>

        {meta?.hasDraftChanges && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
            Unpublished draft changes. Click <strong>Publish</strong> to push updates to configured websites.
          </div>
        )}

        {/* Shared Identity */}
        <section className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-white">Professional Identity &amp; Branding</h2>
            <ConsumerFlags
              home={doc.identity.useInHome}
              software={doc.identity.useInSoftware}
              media={doc.identity.useInMedia}
              onChange={(k, v) => update((d) => ({ ...d, identity: { ...d.identity, [k]: v } }))}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <InputField label="Brand Name" value={doc.identity.brandName} onChange={(v) => update((d) => ({ ...d, identity: { ...d.identity, brandName: v } }))} />
            <InputField label="Full Name" value={doc.identity.fullName} onChange={(v) => update((d) => ({ ...d, identity: { ...d.identity, fullName: v } }))} />
            <InputField label="Tagline" value={doc.identity.tagline} onChange={(v) => update((d) => ({ ...d, identity: { ...d.identity, tagline: v } }))} />
            <InputField label="Location" value={doc.identity.location} onChange={(v) => update((d) => ({ ...d, identity: { ...d.identity, location: v } }))} />
            <InputField label="Profile Photo URL" value={doc.identity.profileImageUrl} onChange={(v) => update((d) => ({ ...d, identity: { ...d.identity, profileImageUrl: v } }))} />
            <InputField label="Logo URL (Transparent)" value={doc.identity.logoUrl} onChange={(v) => update((d) => ({ ...d, identity: { ...d.identity, logoUrl: v } }))} />
            <InputField label="Resume / CV URL" value={doc.identity.resumeUrl} onChange={(v) => update((d) => ({ ...d, identity: { ...d.identity, resumeUrl: v } }))} />
            <label className="md:col-span-2 block space-y-1">
              <span className="text-slate-400">Shared Biography</span>
              <textarea
                rows={3}
                value={doc.identity.bio}
                onChange={(e) => update((d) => ({ ...d, identity: { ...d.identity, bio: e.target.value } }))}
                className="w-full rounded-lg border border-slate-700 bg-[#070b1a] px-3 py-2 text-white outline-none focus:border-violet-400"
              />
            </label>
          </div>
        </section>

        {/* Contact */}
        <section className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-white">Contact Details</h2>
            <ConsumerFlags
              home={doc.contact.useInHome}
              software={doc.contact.useInSoftware}
              media={doc.contact.useInMedia}
              onChange={(k, v) => update((d) => ({ ...d, contact: { ...d.contact, [k]: v } }))}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <InputField label="Email" value={doc.contact.email} onChange={(v) => update((d) => ({ ...d, contact: { ...d.contact, email: v } }))} />
            <InputField label="Phone" value={doc.contact.phone} onChange={(v) => update((d) => ({ ...d, contact: { ...d.contact, phone: v } }))} />
            <InputField label="WhatsApp Number" value={doc.contact.whatsappNumber} onChange={(v) => update((d) => ({ ...d, contact: { ...d.contact, whatsappNumber: v } }))} />
          </div>
        </section>

        {/* Social Links */}
        <section className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Social Profiles (GitHub, Instagram, LinkedIn, etc.)</h2>
            <button
              type="button"
              onClick={() => {
                const nextItem: SharedSocialLink = {
                  id: `soc-${Date.now()}`,
                  platform: 'website',
                  label: 'New Link',
                  url: '',
                  enabled: true,
                  useInHome: true,
                  useInSoftware: true,
                  useInMedia: true,
                };
                update((d) => ({ ...d, socials: [...d.socials, nextItem] }));
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-violet-500/20 border border-violet-400/35 px-2.5 py-1.5 text-xs text-violet-200 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Social
            </button>
          </div>
          <div className="space-y-3">
            {doc.socials.map((soc, idx) => (
              <div key={soc.id} className="rounded-xl border border-slate-700/70 bg-[#070b1a] p-3.5 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center text-xs">
                <input
                  value={soc.label}
                  onChange={(e) =>
                    update((d) => ({
                      ...d,
                      socials: d.socials.map((s, i) => (i === idx ? { ...s, label: e.target.value } : s)),
                    }))
                  }
                  placeholder="Label"
                  className="md:col-span-2 rounded border border-slate-700 bg-transparent px-2.5 py-1.5 text-white"
                />
                <input
                  value={soc.url}
                  onChange={(e) =>
                    update((d) => ({
                      ...d,
                      socials: d.socials.map((s, i) => (i === idx ? { ...s, url: e.target.value } : s)),
                    }))
                  }
                  placeholder="https://..."
                  className="md:col-span-5 rounded border border-slate-700 bg-transparent px-2.5 py-1.5 text-slate-300"
                />
                <div className="md:col-span-4 flex flex-wrap gap-2 text-[10px] font-mono text-slate-300">
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input type="checkbox" checked={soc.useInHome} onChange={(e) => update((d) => ({ ...d, socials: d.socials.map((s, i) => (i === idx ? { ...s, useInHome: e.target.checked } : s)) }))} />
                    Home
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input type="checkbox" checked={soc.useInSoftware} onChange={(e) => update((d) => ({ ...d, socials: d.socials.map((s, i) => (i === idx ? { ...s, useInSoftware: e.target.checked } : s)) }))} />
                    SW
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input type="checkbox" checked={soc.useInMedia} onChange={(e) => update((d) => ({ ...d, socials: d.socials.map((s, i) => (i === idx ? { ...s, useInMedia: e.target.checked } : s)) }))} />
                    Media
                  </label>
                </div>
                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => update((d) => ({ ...d, socials: d.socials.filter((_, i) => i !== idx) }))}
                    className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Shared SEO + Destinations */}
        <section className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-white">Shared SEO &amp; Navigation Destinations</h2>
            <ConsumerFlags
              home={doc.seo.useInHome}
              software={doc.seo.useInSoftware}
              media={doc.seo.useInMedia}
              onChange={(k, v) => update((d) => ({ ...d, seo: { ...d.seo, [k]: v } }))}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <InputField label="Default SEO Title" value={doc.seo.defaultTitle} onChange={(v) => update((d) => ({ ...d, seo: { ...d.seo, defaultTitle: v } }))} />
            <InputField label="OG Image URL" value={doc.seo.ogImageUrl} onChange={(v) => update((d) => ({ ...d, seo: { ...d.seo, ogImageUrl: v } }))} />
            <label className="md:col-span-2 block space-y-1">
              <span className="text-slate-400">Default SEO Description</span>
              <textarea
                rows={2}
                value={doc.seo.defaultDescription}
                onChange={(e) => update((d) => ({ ...d, seo: { ...d.seo, defaultDescription: e.target.value } }))}
                className="w-full rounded-lg border border-slate-700 bg-[#070b1a] px-3 py-2 text-white outline-none focus:border-violet-400"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-2 border-t border-slate-800">
            <InputField label="Home URL" value={doc.destinations.homeUrl} onChange={(v) => update((d) => ({ ...d, destinations: { ...d.destinations, homeUrl: v } }))} />
            <InputField label="Software URL" value={doc.destinations.softwareUrl} onChange={(v) => update((d) => ({ ...d, destinations: { ...d.destinations, softwareUrl: v } }))} />
            <InputField label="Media URL" value={doc.destinations.mediaUrl} onChange={(v) => update((d) => ({ ...d, destinations: { ...d.destinations, mediaUrl: v } }))} />
          </div>
        </section>

        {/* Per-site overrides */}
        <section className="rounded-2xl border border-slate-800 bg-[#0b1024]/70 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-white">Website-Specific Overrides</h2>
          <p className="text-xs text-slate-400">Leave blank to inherit shared defaults above.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {(['home', 'software', 'media'] as const).map((site) => (
              <div key={site} className="rounded-xl border border-slate-700/70 bg-[#070b1a] p-4 space-y-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-violet-300">{site} override</div>
                <InputField
                  label="Tagline Override"
                  value={doc.overrides[site]?.tagline || ''}
                  onChange={(v) =>
                    update((d) => ({
                      ...d,
                      overrides: { ...d.overrides, [site]: { ...d.overrides[site], tagline: v } },
                    }))
                  }
                />
                <InputField
                  label="SEO Title Override"
                  value={doc.overrides[site]?.seoTitle || ''}
                  onChange={(v) =>
                    update((d) => ({
                      ...d,
                      overrides: { ...d.overrides, [site]: { ...d.overrides[site], seoTitle: v } },
                    }))
                  }
                />
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

function ConsumerFlags({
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

function InputField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-slate-400">{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-700 bg-[#070b1a] px-3 py-2 text-white outline-none focus:border-violet-400"
      />
    </label>
  );
}
