'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Lock, ArrowRight, AlertCircle } from 'lucide-react';

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  unauthorized_account:
    'This Google account is not on the authorized admin allow-list.',
  oauth_not_configured:
    'Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.',
  oauth_cancelled: 'Google sign-in was cancelled.',
  oauth_state_mismatch: 'Security verification failed. Please try signing in again.',
  oauth_token_failed: 'Could not complete Google token exchange. Check your OAuth redirect URI.',
  oauth_profile_failed: 'Unable to verify your Google account profile.',
  oauth_failed: 'Google sign-in encountered an unexpected error.',
};

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryError = searchParams.get('error');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(
    queryError ? OAUTH_ERROR_MESSAGES[queryError] || 'Sign-in failed.' : ''
  );
  const [loading, setLoading] = useState(false);
  const [oauthStatus, setOauthStatus] = useState<{ configured: boolean; hasAllowList: boolean } | null>(null);

  useEffect(() => {
    fetch('/api/admin/oauth/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setOauthStatus(data);
      })
      .catch(() => {});
  }, []);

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

        <div className="rounded-xl border border-white/10 bg-zinc-950/80 p-7 sm:p-8 space-y-5 shadow-2xl">
          <div className="flex items-center gap-2 text-xs text-zinc-400 pb-3 border-b border-white/[0.08]">
            <Lock className="w-3.5 h-3.5 text-zinc-300" />
            <span>Authorized accounts only</span>
          </div>

          {/* Google OAuth Consent Sign-In */}
          <div className="space-y-2">
            <a
              href="/api/admin/oauth/google"
              className="w-full rounded-lg border border-white/18 bg-white/[0.04] hover:bg-white/[0.1] text-white py-2.5 px-4 text-xs font-medium tracking-wider flex items-center justify-center gap-2.5 transition-colors"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"
                />
              </svg>
              <span>Continue with Google</span>
            </a>
            {oauthStatus && !oauthStatus.configured && (
              <p className="text-[11px] text-amber-300/80 text-center">
                Set <code className="text-amber-200">GOOGLE_CLIENT_ID</code>,{' '}
                <code className="text-amber-200">GOOGLE_CLIENT_SECRET</code>, and{' '}
                <code className="text-amber-200">ADMIN_ALLOWED_EMAILS</code> in <code>.env</code> to enable Google sign-in.
              </p>
            )}
            {oauthStatus?.configured && !oauthStatus.hasAllowList && (
              <p className="text-[11px] text-amber-300/80 text-center">
                Add <code className="text-amber-200">ADMIN_ALLOWED_EMAILS</code> in <code>.env</code> to restrict allowed Google accounts.
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 text-[10px] uppercase tracking-widest text-zinc-500">
            <span className="flex-1 h-px bg-white/[0.08]" />
            <span>or password</span>
            <span className="flex-1 h-px bg-white/[0.08]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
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
        </div>

        <div className="text-center text-[11px] text-zinc-500">
          <Link href="/" className="inline-block text-zinc-400 hover:text-white underline underline-offset-4">
            ← Return to public portfolio
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#08080b]" />}>
      <LoginContent />
    </Suspense>
  );
}
