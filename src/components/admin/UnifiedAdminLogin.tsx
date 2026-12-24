'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';

const OAUTH_ERRORS: Record<string, string> = {
  oauth_not_configured:
    'Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and ADMIN_ALLOWED_EMAILS to .env.local.',
  oauth_cancelled: 'Google Sign-In was cancelled.',
  oauth_state_mismatch: 'Security check failed (state mismatch). Please try again.',
  oauth_token_failed: 'Failed to exchange Google OAuth token. Verify your Client Secret & Redirect URI.',
  oauth_profile_failed: 'Could not read your Google profile.',
  unauthorized_account: 'This Google account is not in ADMIN_ALLOWED_EMAILS.',
  oauth_failed: 'Google Sign-In failed unexpectedly.',
};

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.25 0-6.01-2.19-6.99-5.14H1.01v3.14C3.05 21.21 7.24 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.01 14.03a7.17 7.17 0 0 1 0-4.06V6.83H1.01a12.01 12.01 0 0 0 0 10.34l4-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.83c1.8 0 3.41.62 4.68 1.84l3.5-3.5C18.08 1.19 15.3 0 12 0 7.24 0 3.05 2.79 1.01 6.83l4 3.14c.98-2.95 3.74-5.14 6.99-5.14z"
      />
    </svg>
  );
}

export default function UnifiedAdminLogin() {
  const router = useRouter();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [oauthStatus, setOauthStatus] = useState<{ configured: boolean; hasAllowList: boolean } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errKey = params.get('error');
    const deniedEmail = params.get('email');
    if (errKey === 'unauthorized_account') {
      setError(
        deniedEmail
          ? `Access denied: "${deniedEmail}" is not authorized to access MR TECHNIQUES Admin. Please sign in with an approved Google account.`
          : 'Access denied: this Google account is not authorized to access MR TECHNIQUES Admin. Please sign in with an approved account.'
      );
    } else if (errKey && OAUTH_ERRORS[errKey]) {
      setError(OAUTH_ERRORS[errKey]);
    }
    fetch('/api/admin/oauth/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { configured: boolean; hasAllowList: boolean } | null) => {
        if (d) setOauthStatus(d);
      })
      .catch(() => {});
  }, []);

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
      <div className="w-full max-w-sm rounded-2xl border border-slate-700/60 bg-[#0b1024]/95 p-7 space-y-5 shadow-2xl">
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
          <div
            role="alert"
            className="rounded-lg border border-rose-500/60 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-100 leading-relaxed"
          >
            {error}
          </div>
        )}

        {/* Primary: Sign in with Google */}
        <a
          href="/api/admin/oauth/google"
          className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg bg-white hover:bg-slate-100 text-slate-900 font-semibold text-sm py-2.5 px-4 transition-colors shadow-sm"
        >
          <GoogleIcon />
          <span>Sign in with Google</span>
        </a>

        {oauthStatus && !oauthStatus.configured && (
          <p className="text-[10px] font-mono text-amber-300/90 text-center leading-relaxed -mt-2">
            Add Google OAuth keys to <code>.env.local</code> to activate Google Sign-In.
          </p>
        )}

        <div className="relative flex items-center gap-3">
          <span className="h-px flex-1 bg-slate-800" />
          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">or</span>
          <span className="h-px flex-1 bg-slate-800" />
        </div>

        {/* Fallback: Username & Password */}
        <form onSubmit={handleSubmit} className="space-y-3">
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

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm py-2.5 transition-colors disabled:opacity-60 cursor-pointer"
          >
            {busy ? 'Signing in...' : 'Sign In with Password'}
          </button>
        </form>

        <p className="text-[10px] font-mono text-slate-500 text-center">
          Dev default: admin / mrtechniques2026 (override via .env.local)
        </p>
      </div>
    </main>
  );
}
