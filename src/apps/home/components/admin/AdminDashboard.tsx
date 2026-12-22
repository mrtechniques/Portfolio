'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  Link2,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  EdgeStyle,
  GraphCategory,
  GraphDocument,
  GraphEdge,
  GraphNode,
  NodeShape,
  NodeType,
} from '@home/types/graph';

interface AdminDashboardProps {
  initialAuthenticated: boolean;
  initialUsername: string;
  initialGraph: GraphDocument | null;
}

type AdminTab = 'nodes' | 'categories' | 'edges' | 'visuals' | 'destinations';

const NODE_TYPES: NodeType[] = [
  'identity',
  'category',
  'subcategory',
  'info',
  'project',
  'image',
  'equipment',
  'achievement',
  'destination',
];

const NODE_SHAPES: NodeShape[] = ['circle', 'square', 'diamond', 'hexagon'];
const EDGE_STYLES: EdgeStyle[] = ['solid', 'dashed', 'dotted'];

export default function AdminDashboard({
  initialAuthenticated,
  initialUsername,
  initialGraph,
}: AdminDashboardProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [username, setUsername] = useState(initialUsername);
  const [graph, setGraph] = useState<GraphDocument | null>(initialGraph);

  const [loginUser, setLoginUser] = useState('admin');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('nodes');
  const [nodeSearch, setNodeSearch] = useState('');
  const [nodeCatFilter, setNodeCatFilter] = useState('ALL');
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [newEdgeSource, setNewEdgeSource] = useState('core-identity');
  const [newEdgeTarget, setNewEdgeTarget] = useState('');
  const [newEdgeStyle, setNewEdgeStyle] = useState<EdgeStyle>('solid');

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg((prev) => (prev === msg ? '' : prev)), 3500);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUser, password: loginPass }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setLoginError(err.error || 'Login failed');
        return;
      }
      const dataRes = await fetch('/api/admin/graph');
      if (dataRes.ok) {
        const doc = (await dataRes.json()) as GraphDocument;
        setGraph(doc);
      }
      setUsername(loginUser);
      setAuthenticated(true);
      setLoginPass('');
    } catch {
      setLoginError('Network error while signing in');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthenticated(false);
    setGraph(null);
  };

  const handleSave = async () => {
    if (!graph) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/graph', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(graph),
      });
      if (!res.ok) {
        notify('Save failed — check console or session');
        return;
      }
      const payload = (await res.json()) as { data: GraphDocument };
      setGraph(payload.data);
      notify('Saved to persistent store');
    } catch {
      notify('Save failed due to network error');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    window.open('/api/admin/export', '_blank');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as GraphDocument;
      const res = await fetch('/api/admin/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      if (!res.ok) {
        notify('Import rejected: invalid JSON schema');
        return;
      }
      const payload = (await res.json()) as { data: GraphDocument };
      setGraph(payload.data);
      notify('Imported & persisted successfully');
    } catch {
      notify('Failed to parse JSON file');
    } finally {
      e.target.value = '';
    }
  };

  const handleResetDefaults = async () => {
    if (!confirm('Reset network data back to default seed? A backup will be saved automatically.')) {
      return;
    }
    const res = await fetch('/api/admin/reset', { method: 'POST' });
    if (res.ok) {
      const payload = (await res.json()) as { data: GraphDocument };
      setGraph(payload.data);
      setEditingNodeId(null);
      notify('Reset to defaults (backup created)');
    }
  };

  const handleUploadThumbnail = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingNodeId || !graph) return;
    const form = new FormData();
    form.append('file', file);
    try {
      const res = await fetch('/api/admin/upload', { method: 'POST', body: form });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        notify(err.error || 'Upload failed');
        return;
      }
      const payload = (await res.json()) as { url: string };
      updateNode(editingNodeId, { thumbnailUrl: payload.url });
      notify('Uploaded image — click Save to persist');
    } catch {
      notify('Upload failed');
    } finally {
      e.target.value = '';
    }
  };

  const filteredNodes = useMemo(() => {
    if (!graph) return [];
    const q = nodeSearch.trim().toLowerCase();
    return graph.nodes.filter((n) => {
      if (nodeCatFilter !== 'ALL' && n.categoryId !== nodeCatFilter) return false;
      if (q && !n.label.toLowerCase().includes(q) && !n.type.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [graph, nodeSearch, nodeCatFilter]);

  const editingNode = useMemo(
    () => graph?.nodes.find((n) => n.id === editingNodeId) || null,
    [graph, editingNodeId]
  );

  const updateNode = (id: string, patch: Partial<GraphNode>) => {
    setGraph((prev) =>
      prev
        ? {
            ...prev,
            nodes: prev.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
          }
        : prev
    );
  };

  const updateNodeMeta = (id: string, patch: NonNullable<GraphNode['metadata']>) => {
    setGraph((prev) =>
      prev
        ? {
            ...prev,
            nodes: prev.nodes.map((n) =>
              n.id === id ? { ...n, metadata: { ...(n.metadata || {}), ...patch } } : n
            ),
          }
        : prev
    );
  };

  const handleAddNode = () => {
    if (!graph) return;
    const id = `node-${Date.now()}`;
    const newNode: GraphNode = {
      id,
      label: 'New Node',
      type: 'info',
      shape: 'circle',
      color: '#38bdf8',
      size: 6,
      x: Math.round((Math.random() - 0.5) * 320),
      y: Math.round((Math.random() - 0.5) * 240),
      published: true,
      order: graph.nodes.length + 1,
      description: 'Add details here.',
    };
    setGraph({ ...graph, nodes: [...graph.nodes, newNode] });
    setEditingNodeId(id);
  };

  const handleDeleteNode = (id: string) => {
    if (!graph || id === 'core-identity') return;
    if (!confirm('Delete this node and all connected edges?')) return;
    setGraph({
      ...graph,
      nodes: graph.nodes.filter((n) => n.id !== id),
      edges: graph.edges.filter((e) => e.source !== id && e.target !== id),
    });
    if (editingNodeId === id) setEditingNodeId(null);
  };

  const handleAddCategory = () => {
    if (!graph) return;
    const id = `cat-${Date.now()}`;
    const anchorId = `node-${id}`;
    const cat: GraphCategory = {
      id,
      name: 'New Category',
      shortLabel: 'NEW',
      color: '#60a5fa',
      description: 'Editable category description.',
      order: graph.categories.length + 1,
      visibleOnStart: true,
      anchorNodeId: anchorId,
    };
    const anchorNode: GraphNode = {
      id: anchorId,
      label: cat.shortLabel,
      type: 'category',
      shape: 'square',
      categoryId: id,
      parentId: 'core-identity',
      color: cat.color,
      size: 13,
      x: 240,
      y: 220,
      published: true,
      order: graph.nodes.length + 1,
      description: cat.description,
    };
    const edge: GraphEdge = {
      id: `e-${Date.now()}`,
      source: 'core-identity',
      target: anchorId,
      color: cat.color,
      style: 'solid',
    };
    setGraph({
      ...graph,
      categories: [...graph.categories, cat],
      nodes: [...graph.nodes, anchorNode],
      edges: [...graph.edges, edge],
    });
  };

  const handleAddEdge = () => {
    if (!graph || !newEdgeSource || !newEdgeTarget || newEdgeSource === newEdgeTarget) return;
    const exists = graph.edges.some(
      (e) =>
        (e.source === newEdgeSource && e.target === newEdgeTarget) ||
        (e.source === newEdgeTarget && e.target === newEdgeSource)
    );
    if (exists) {
      notify('Connection already exists');
      return;
    }
    const edge: GraphEdge = {
      id: `e-${Date.now()}`,
      source: newEdgeSource,
      target: newEdgeTarget,
      style: newEdgeStyle,
      color: '#38bdf8',
    };
    setGraph({ ...graph, edges: [...graph.edges, edge] });
    notify('Connection added — click Save to persist');
  };

  // ================= LOGIN VIEW =================
  if (!authenticated || !graph) {
    return (
      <div className="min-h-screen bg-[#050814] text-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-sm network-glass rounded-xl p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="space-y-1.5">
            <p className="font-mono-tech text-[10px] tracking-[0.24em] uppercase text-cyan-300">
              MR TECHNIQUES // CMS
            </p>
            <h1 className="font-display-sans text-2xl font-semibold text-white">
              Network Admin
            </h1>
            <p className="text-xs text-slate-400">
              Sign in to customize categories, nodes, connections, visuals, and destination links.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1">
              <label className="font-mono-tech text-[10px] uppercase tracking-wider text-slate-400">
                Username
              </label>
              <input
                type="text"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                required
                className="w-full rounded-md bg-slate-950/80 border border-slate-700/70 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="space-y-1">
              <label className="font-mono-tech text-[10px] uppercase tracking-wider text-slate-400">
                Password
              </label>
              <input
                type="password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                required
                className="w-full rounded-md bg-slate-950/80 border border-slate-700/70 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            {loginError && (
              <p className="text-xs text-rose-400 font-mono-tech">{loginError}</p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-md bg-cyan-400 hover:bg-cyan-300 text-[#050814] font-mono-tech text-xs font-semibold tracking-[0.16em] uppercase py-2.5 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loggingIn ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-mono-tech text-slate-400 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to network
          </Link>
        </div>
      </div>
    );
  }

  // ================= AUTHENTICATED CMS =================
  const publishedCount = graph.nodes.filter((n) => n.published).length;
  const draftCount = graph.nodes.length - publishedCount;

  return (
    <div className="min-h-screen bg-[#050814] text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#050814]/92 backdrop-blur-md px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-wider text-slate-400 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Network
          </Link>
          <span className="text-slate-700">/</span>
          <span className="font-display-sans font-semibold text-sm text-white">
            MR TECHNIQUES CMS
          </span>
          <span className="hidden md:inline font-mono-tech text-[10px] text-slate-500">
            {graph.nodes.length} nodes · {graph.edges.length} links · {publishedCount} published · {draftCount} drafts
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {statusMsg && (
            <span className="inline-flex items-center gap-1 font-mono-tech text-[10px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded">
              <Check className="w-3 h-3" />
              {statusMsg}
            </span>
          )}
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-700 bg-slate-900/70 hover:border-slate-500 text-[11px] font-mono-tech text-slate-300 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-700 bg-slate-900/70 hover:border-slate-500 text-[11px] font-mono-tech text-slate-300 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-700 bg-slate-900/70 hover:border-amber-400/50 text-[11px] font-mono-tech text-slate-300 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-cyan-400 hover:bg-cyan-300 text-[#050814] font-mono-tech text-[11px] font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            title={`Signed in as ${username}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-700 bg-slate-900/70 hover:border-rose-400/50 text-[11px] font-mono-tech text-slate-400 hover:text-rose-300 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Tabs */}
      <nav className="border-b border-slate-800/80 px-4 sm:px-6 flex items-center gap-1 overflow-x-auto">
        {(
          [
            ['nodes', `Nodes (${graph.nodes.length})`],
            ['categories', `Categories (${graph.categories.length})`],
            ['edges', `Connections (${graph.edges.length})`],
            ['visuals', 'Visuals & Intro'],
            ['destinations', 'Destinations'],
          ] as Array<[AdminTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`px-3.5 py-2.5 font-mono-tech text-[11px] tracking-wider uppercase border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === id
                ? 'border-cyan-400 text-cyan-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* Body */}
      <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
        {/* === NODES TAB === */}
        {activeTab === 'nodes' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={nodeSearch}
                    onChange={(e) => setNodeSearch(e.target.value)}
                    placeholder="Search nodes..."
                    className="w-full rounded-md bg-slate-950 border border-slate-800 pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddNode}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-cyan-400/15 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-400/25 text-xs font-mono-tech cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>

              <select
                value={nodeCatFilter}
                onChange={(e) => setNodeCatFilter(e.target.value)}
                className="w-full rounded-md bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
              >
                <option value="ALL">All categories</option>
                {graph.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <div className="rounded-lg border border-slate-800 bg-slate-950/60 max-h-[65vh] overflow-y-auto subtle-scroll divide-y divide-slate-800/70">
                {filteredNodes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setEditingNodeId(n.id)}
                    className={`w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                      editingNodeId === n.id
                        ? 'bg-cyan-400/12 text-white'
                        : 'hover:bg-slate-900/70 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 shrink-0"
                        style={{
                          backgroundColor: n.color,
                          borderRadius: n.shape === 'circle' ? '9999px' : '2px',
                        }}
                      />
                      <span className="text-xs font-medium truncate">{n.label}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-tech text-[9px] uppercase text-slate-500">
                        {n.type}
                      </span>
                      {!n.published && (
                        <span className="font-mono-tech text-[9px] px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300">
                          Draft
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              {!editingNode ? (
                <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-10 text-center text-sm text-slate-400">
                  Select a node on the left to edit its properties, coordinates, thumbnail, and metadata.
                </div>
              ) : (
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800">
                    <h2 className="font-display-sans text-lg font-semibold text-white">
                      Edit: {editingNode.label}
                    </h2>
                    {editingNode.id !== 'core-identity' && (
                      <button
                        type="button"
                        onClick={() => handleDeleteNode(editingNode.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs font-mono-tech cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-slate-400">Label</span>
                      <input
                        value={editingNode.label}
                        onChange={(e) => updateNode(editingNode.id, { label: e.target.value })}
                        className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-slate-400">Type</span>
                      <select
                        value={editingNode.type}
                        onChange={(e) => updateNode(editingNode.id, { type: e.target.value as NodeType })}
                        className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                      >
                        {NODE_TYPES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-slate-400">Shape</span>
                      <select
                        value={editingNode.shape}
                        onChange={(e) => updateNode(editingNode.id, { shape: e.target.value as NodeShape })}
                        className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                      >
                        {NODE_SHAPES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-slate-400">Color</span>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={editingNode.color}
                          onChange={(e) => updateNode(editingNode.id, { color: e.target.value })}
                          className="h-8 w-10 rounded bg-slate-900 border border-slate-700"
                        />
                        <input
                          value={editingNode.color}
                          onChange={(e) => updateNode(editingNode.id, { color: e.target.value })}
                          className="flex-1 rounded bg-slate-900 border border-slate-700 px-2 py-1 text-white font-mono-tech"
                        />
                      </div>
                    </label>
                    <label className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-slate-400">Size</span>
                      <input
                        type="number"
                        value={editingNode.size}
                        onChange={(e) => updateNode(editingNode.id, { size: Number(e.target.value) || 6 })}
                        className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-slate-400">Category</span>
                      <select
                        value={editingNode.categoryId || ''}
                        onChange={(e) =>
                          updateNode(editingNode.id, { categoryId: e.target.value || undefined })
                        }
                        className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                      >
                        <option value="">None</option>
                        {graph.categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-slate-400">Position X</span>
                      <input
                        type="number"
                        value={editingNode.x}
                        onChange={(e) => updateNode(editingNode.id, { x: Number(e.target.value) || 0 })}
                        className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-slate-400">Position Y</span>
                      <input
                        type="number"
                        value={editingNode.y}
                        onChange={(e) => updateNode(editingNode.id, { y: Number(e.target.value) || 0 })}
                        className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingNode.published}
                        onChange={(e) => updateNode(editingNode.id, { published: e.target.checked })}
                      />
                      <span>Published</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingNode.featured)}
                        onChange={(e) => updateNode(editingNode.id, { featured: e.target.checked })}
                      />
                      <span>Featured</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingNode.metadata?.isPlaceholder)}
                        onChange={(e) =>
                          updateNodeMeta(editingNode.id, { isPlaceholder: e.target.checked })
                        }
                      />
                      <span>Mark as Editable Placeholder</span>
                    </label>
                  </div>

                  <label className="block space-y-1 text-xs">
                    <span className="font-mono-tech text-[10px] uppercase text-slate-400">Description</span>
                    <textarea
                      rows={3}
                      value={editingNode.description || ''}
                      onChange={(e) => updateNode(editingNode.id, { description: e.target.value })}
                      className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-white"
                    />
                  </label>

                  {/* Thumbnail Upload */}
                  <div className="space-y-1 text-xs">
                    <span className="font-mono-tech text-[10px] uppercase text-slate-400">Thumbnail URL</span>
                    <div className="flex gap-2">
                      <input
                        value={editingNode.thumbnailUrl || ''}
                        onChange={(e) => updateNode(editingNode.id, { thumbnailUrl: e.target.value })}
                        placeholder="/uploads/... or https://..."
                        className="flex-1 rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                      />
                      <input
                        ref={uploadInputRef}
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={handleUploadThumbnail}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => uploadInputRef.current?.click()}
                        className="px-3 py-1.5 rounded border border-slate-700 bg-slate-900 hover:border-cyan-400 text-xs font-mono-tech cursor-pointer"
                      >
                        Upload
                      </button>
                    </div>
                  </div>

                  {/* Metadata fields */}
                  <div className="pt-3 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-slate-400">Subtitle</span>
                      <input
                        value={editingNode.metadata?.subtitle || ''}
                        onChange={(e) => updateNodeMeta(editingNode.id, { subtitle: e.target.value })}
                        className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-slate-400">Role / Status</span>
                      <input
                        value={editingNode.metadata?.status || editingNode.metadata?.role || ''}
                        onChange={(e) => updateNodeMeta(editingNode.id, { status: e.target.value })}
                        className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-slate-400">Proficiency (optional)</span>
                      <input
                        value={editingNode.metadata?.proficiency || ''}
                        onChange={(e) => updateNodeMeta(editingNode.id, { proficiency: e.target.value })}
                        className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-slate-400">Timeline / Dates</span>
                      <input
                        value={editingNode.metadata?.dateRange || ''}
                        onChange={(e) => updateNodeMeta(editingNode.id, { dateRange: e.target.value })}
                        className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-slate-400">GitHub URL</span>
                      <input
                        value={editingNode.metadata?.githubUrl || ''}
                        onChange={(e) => updateNodeMeta(editingNode.id, { githubUrl: e.target.value })}
                        className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-slate-400">Demo / External URL</span>
                      <input
                        value={editingNode.metadata?.demoUrl || ''}
                        onChange={(e) => updateNodeMeta(editingNode.id, { demoUrl: e.target.value })}
                        className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* === CATEGORIES TAB === */}
        {activeTab === 'categories' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={handleAddCategory}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-cyan-400/15 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-400/25 text-xs font-mono-tech cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Category
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {graph.categories.map((cat) => (
                <div
                  key={cat.id}
                  className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      value={cat.name}
                      onChange={(e) =>
                        setGraph({
                          ...graph,
                          categories: graph.categories.map((c) =>
                            c.id === cat.id ? { ...c, name: e.target.value } : c
                          ),
                        })
                      }
                      className="flex-1 rounded bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-white font-semibold"
                    />
                    <input
                      type="color"
                      value={cat.color}
                      onChange={(e) =>
                        setGraph({
                          ...graph,
                          categories: graph.categories.map((c) =>
                            c.id === cat.id ? { ...c, color: e.target.value } : c
                          ),
                        })
                      }
                      className="h-8 w-10 rounded bg-slate-900 border border-slate-700"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={cat.description}
                    onChange={(e) =>
                      setGraph({
                        ...graph,
                        categories: graph.categories.map((c) =>
                          c.id === cat.id ? { ...c, description: e.target.value } : c
                        ),
                      })
                    }
                    className="w-full rounded bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-slate-300"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* === EDGES TAB === */}
        {activeTab === 'edges' && (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 flex flex-wrap items-end gap-3 text-xs">
              <label className="space-y-1 flex-1 min-w-[180px]">
                <span className="font-mono-tech text-[10px] uppercase text-slate-400">Source Node</span>
                <select
                  value={newEdgeSource}
                  onChange={(e) => setNewEdgeSource(e.target.value)}
                  className="w-full rounded bg-slate-900 border border-slate-700 px-2.5 py-2 text-white"
                >
                  {graph.nodes.map((n) => (
                    <option key={n.id} value={n.id}>{n.label}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 flex-1 min-w-[180px]">
                <span className="font-mono-tech text-[10px] uppercase text-slate-400">Target Node</span>
                <select
                  value={newEdgeTarget}
                  onChange={(e) => setNewEdgeTarget(e.target.value)}
                  className="w-full rounded bg-slate-900 border border-slate-700 px-2.5 py-2 text-white"
                >
                  <option value="">Choose target...</option>
                  {graph.nodes.map((n) => (
                    <option key={n.id} value={n.id}>{n.label}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-mono-tech text-[10px] uppercase text-slate-400">Style</span>
                <select
                  value={newEdgeStyle}
                  onChange={(e) => setNewEdgeStyle(e.target.value as EdgeStyle)}
                  className="rounded bg-slate-900 border border-slate-700 px-2.5 py-2 text-white"
                >
                  {EDGE_STYLES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={handleAddEdge}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-cyan-400/15 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-400/25 font-mono-tech cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                Connect
              </button>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/60 max-h-[60vh] overflow-y-auto subtle-scroll divide-y divide-slate-800/70">
              {graph.edges.map((edge) => {
                const sLabel = graph.nodes.find((n) => n.id === edge.source)?.label || edge.source;
                const tLabel = graph.nodes.find((n) => n.id === edge.target)?.label || edge.target;
                return (
                  <div
                    key={edge.id}
                    className="px-4 py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="font-mono-tech text-slate-300 truncate">
                      {sLabel} <span className="text-slate-600">↔</span> {tLabel}
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono-tech text-[10px] uppercase text-slate-500">
                        {edge.style || 'solid'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setGraph({
                            ...graph,
                            edges: graph.edges.filter((e) => e.id !== edge.id),
                          })
                        }
                        className="text-slate-500 hover:text-rose-400 cursor-pointer"
                        aria-label="Remove connection"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* === VISUALS & INTRO TAB === */}
        {activeTab === 'visuals' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <section className="rounded-lg border border-slate-800 bg-slate-950/60 p-5 space-y-3">
              <h2 className="font-display-sans text-base font-semibold text-white">
                Identity & Intro
              </h2>
              <label className="block space-y-1">
                <span className="font-mono-tech text-[10px] uppercase text-slate-400">Brand Name</span>
                <input
                  value={graph.intro.brandName}
                  onChange={(e) =>
                    setGraph({ ...graph, intro: { ...graph.intro, brandName: e.target.value } })
                  }
                  className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono-tech text-[10px] uppercase text-slate-400">Tagline</span>
                <input
                  value={graph.intro.tagline}
                  onChange={(e) =>
                    setGraph({ ...graph, intro: { ...graph.intro, tagline: e.target.value } })
                  }
                  className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono-tech text-[10px] uppercase text-slate-400">
                  Intro Duration (ms): {graph.intro.durationMs}
                </span>
                <input
                  type="range"
                  min={1800}
                  max={8000}
                  step={200}
                  value={graph.intro.durationMs}
                  onChange={(e) =>
                    setGraph({
                      ...graph,
                      intro: { ...graph.intro, durationMs: Number(e.target.value) },
                    })
                  }
                  className="w-full"
                />
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={graph.intro.rememberSession}
                  onChange={(e) =>
                    setGraph({
                      ...graph,
                      intro: { ...graph.intro, rememberSession: e.target.checked },
                    })
                  }
                />
                <span>Remember intro completion for current session</span>
              </label>
            </section>

            <section className="rounded-lg border border-slate-800 bg-slate-950/60 p-5 space-y-3">
              <h2 className="font-display-sans text-base font-semibold text-white">
                Network Visuals
              </h2>
              <label className="block space-y-1">
                <span className="font-mono-tech text-[10px] uppercase text-slate-400">
                  Particle Density: {graph.visuals.particleDensity}
                </span>
                <input
                  type="range"
                  min={0}
                  max={140}
                  value={graph.visuals.particleDensity}
                  onChange={(e) =>
                    setGraph({
                      ...graph,
                      visuals: { ...graph.visuals, particleDensity: Number(e.target.value) },
                    })
                  }
                  className="w-full"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono-tech text-[10px] uppercase text-slate-400">
                  Animation Speed: {graph.visuals.animationSpeed}x
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={2.4}
                  step={0.1}
                  value={graph.visuals.animationSpeed}
                  onChange={(e) =>
                    setGraph({
                      ...graph,
                      visuals: { ...graph.visuals, animationSpeed: Number(e.target.value) },
                    })
                  }
                  className="w-full"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono-tech text-[10px] uppercase text-slate-400">
                  Glow Intensity: {graph.visuals.glowIntensity}
                </span>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={graph.visuals.glowIntensity}
                  onChange={(e) =>
                    setGraph({
                      ...graph,
                      visuals: { ...graph.visuals, glowIntensity: Number(e.target.value) },
                    })
                  }
                  className="w-full"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono-tech text-[10px] uppercase text-slate-400">Label Density</span>
                <select
                  value={graph.visuals.showLabelsMode}
                  onChange={(e) =>
                    setGraph({
                      ...graph,
                      visuals: {
                        ...graph.visuals,
                        showLabelsMode: e.target.value as 'smart' | 'all' | 'minimal',
                      },
                    })
                  }
                  className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                >
                  <option value="smart">Smart (Progressive on Zoom)</option>
                  <option value="all">Show All Labels</option>
                  <option value="minimal">Minimal (Hover & Focus)</option>
                </select>
              </label>
            </section>
          </div>
        )}

        {/* === DESTINATIONS TAB === */}
        {activeTab === 'destinations' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            {graph.destinations.map((dest) => (
              <div
                key={dest.id}
                className="rounded-lg border border-slate-800 bg-slate-950/60 p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-display-sans text-lg font-semibold"
                    style={{ color: dest.accentColor }}
                  >
                    {dest.label}
                  </span>
                  <a
                    href={dest.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono-tech text-[10px] text-slate-400 hover:text-white"
                  >
                    Test Link
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <label className="block space-y-1">
                  <span className="font-mono-tech text-[10px] uppercase text-slate-400">
                    Destination URL
                  </span>
                  <input
                    value={dest.url}
                    onChange={(e) =>
                      setGraph({
                        ...graph,
                        destinations: graph.destinations.map((d) =>
                          d.id === dest.id ? { ...d, url: e.target.value } : d
                        ),
                      })
                    }
                    className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white font-mono-tech"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono-tech text-[10px] uppercase text-slate-400">Subtitle</span>
                  <input
                    value={dest.subtitle}
                    onChange={(e) =>
                      setGraph({
                        ...graph,
                        destinations: graph.destinations.map((d) =>
                          d.id === dest.id ? { ...d, subtitle: e.target.value } : d
                        ),
                      })
                    }
                    className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono-tech text-[10px] uppercase text-slate-400">Description</span>
                  <textarea
                    rows={2}
                    value={dest.description}
                    onChange={(e) =>
                      setGraph({
                        ...graph,
                        destinations: graph.destinations.map((d) =>
                          d.id === dest.id ? { ...d, description: e.target.value } : d
                        ),
                      })
                    }
                    className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-slate-300"
                  />
                </label>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
