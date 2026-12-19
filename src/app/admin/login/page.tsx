'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock, ArrowRight, AlertCircle } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Sign-in failed.');
        setLoading(false);
        return;
      }
      router.replace('/admin');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#08080b] text-[#f4f1ea] flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <div className="font-display text-3xl tracking-[0.18em] uppercase">
            MR TECHNIQUES
          </div>
          <p className="text-xs tracking-[0.22em] uppercase text-zinc-400">
            Media Portfolio Administration
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-white/10 bg-zinc-950/80 p-7 sm:p-8 space-y-5 shadow-2xl"
        >
          <div className="flex items-center gap-2 text-xs text-zinc-400 pb-3 border-b border-white/[0.08]">
            <Lock className="w-3.5 h-3.5 text-zinc-300" />
            <span>Protected administrator session</span>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-email" className="block text-[11px] uppercase tracking-wider text-zinc-400">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@mrtechniques.local"
              className="w-full rounded-lg bg-[#0d0d11] border border-white/12 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-white/40"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-password" className="block text-[11px] uppercase tracking-wider text-zinc-400">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full rounded-lg bg-[#0d0d11] border border-white/12 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-white/40"
            />
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#f4f1ea] hover:bg-white disabled:opacity-60 text-[#08080b] py-2.5 text-xs font-semibold uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="text-center space-y-2 text-[11px] text-zinc-500">
          <p>
            Configure <code className="text-zinc-300">ADMIN_EMAIL</code>,{' '}
            <code className="text-zinc-300">ADMIN_PASSWORD</code>, and{' '}
            <code className="text-zinc-300">ADMIN_SESSION_SECRET</code> in <code className="text-zinc-300">.env.local</code> for production.
          </p>
          <Link href="/" className="inline-block text-zinc-400 hover:text-white underline underline-offset-4">
            ← Return to public portfolio
          </Link>
        </div>
      </div>
    </main>
  );
}
