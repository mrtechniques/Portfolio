'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';

export default function UnifiedAdminLogin() {
  const router = useRouter();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(json.error || 'Invalid credentials');
        return;
      }
      router.refresh();
    } catch {
      setError('Network error while signing in');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#050814] text-slate-100 flex items-center justify-center p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-slate-700/60 bg-[#0b1024]/95 p-7 space-y-5 shadow-2xl"
      >
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-cyan-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Centralized Control Center</span>
          </div>
          <h1 className="text-xl font-semibold tracking-wide text-white">MR TECHNIQUES Admin</h1>
          <p className="text-xs text-slate-400">
            One login manages Media, Software, Home, and Common Data.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Username
            </span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
              className="w-full rounded-lg border border-slate-700 bg-[#070b1a] px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Password
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full rounded-lg border border-slate-700 bg-[#070b1a] px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm py-2.5 transition-colors disabled:opacity-60 cursor-pointer"
        >
          {busy ? 'Signing in...' : 'Sign In'}
        </button>

        <p className="text-[10px] font-mono text-slate-500 text-center">
          Dev default: admin / mrtechniques2026 (override via .env.local)
        </p>
      </form>
    </main>
  );
}
