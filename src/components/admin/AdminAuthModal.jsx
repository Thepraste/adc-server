import React, { useState, useEffect } from 'react';
import {
  Lock,
  ShieldCheck,
  Key,
  Eye,
  EyeOff,
  ArrowRight,
  Mail,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import {
  getAuthLockoutState,
  recordFailedAuthAttempt,
  resetAuthAttempts,
  setLocalAdminSession,
  isLocalAdminSessionValid,
  clearLocalAdminSession,
} from '../../utils/security';
import {
  isSupabaseConfigured,
  signInSupabaseAdmin,
  signOutSupabaseAdmin,
  getSupabaseAdminSession,
} from '../../services/supabaseClient';

export function isUserAdminAuthenticated() {
  if (typeof window === 'undefined') return false;
  return isLocalAdminSessionValid() && isSupabaseConfigured();
}

export async function verifyActiveAdminSession() {
  if (!isSupabaseConfigured()) {
    return { authenticated: false, user: null };
  }
  return getSupabaseAdminSession();
}

export async function clearAdminAuthentication() {
  clearLocalAdminSession();
  await signOutSupabaseAdmin();
}

export function AdminAuthModal({ onAuthenticated, onCancel }) {
  const supabaseActive = isSupabaseConfigured();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lockout, setLockout] = useState(getAuthLockoutState);

  useEffect(() => {
    if (!lockout.isLocked) return;
    const timer = setInterval(() => {
      setLockout(getAuthLockoutState());
    }, 1000);
    return () => clearInterval(timer);
  }, [lockout.isLocked]);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const lockState = getAuthLockoutState();
    if (lockState.isLocked) {
      setLockout(lockState);
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Enter both your email and password.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const res = await signInSupabaseAdmin(trimmedEmail, password);
      if (res.success) {
        resetAuthAttempts();
        setLocalAdminSession(rememberMe, res.user.email);
        onAuthenticated(res.user);
      } else {
        if (!res.skipLockout) {
          const nextLock = recordFailedAuthAttempt();
          setLockout(nextLock);
        }
        setError(res.message);
      }
    } catch {
      setError('Authentication request failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-4 overflow-y-auto">
      <div className="w-full max-w-md bg-[#0F141C] border border-white/10 rounded-2xl shadow-2xl p-6 sm:p-8 text-white relative my-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 mb-3">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">ADC Control Room</h2>
          <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
            Sign in with your administrator credentials to manage broadcasts and schedules.
          </p>
        </div>

        {!supabaseActive && (
          <div className="mb-5 p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
            Authentication service is currently unavailable for this environment. Please contact your system administrator.
          </div>
        )}

        {lockout.isLocked && (
          <div className="mb-4 p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">Temporarily Locked</div>
              <div className="text-rose-300/80 mt-0.5 tabular-nums">
                Too many failed attempts. Try again in {Math.floor(lockout.remainingSeconds / 60)}m{' '}
                {lockout.remainingSeconds % 60}s.
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Administrator Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-500">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                required
                autoComplete="email"
                disabled={lockout.isLocked || !supabaseActive}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="admin@africandiasporachannels.com"
                autoFocus
                className="w-full pl-10 pr-4 py-3 bg-neutral-900/80 border border-white/10 rounded-xl text-white placeholder-neutral-500 text-sm focus:outline-none focus:border-amber-500 transition-all disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-500">
                <Key className="w-4 h-4" />
              </div>
              <input
                type={showSecret ? 'text' : 'password'}
                required
                autoComplete="current-password"
                disabled={lockout.isLocked || !supabaseActive}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter password"
                className="w-full pl-10 pr-12 py-3 bg-neutral-900/80 border border-white/10 rounded-xl text-white placeholder-neutral-500 text-sm focus:outline-none focus:border-amber-500 transition-all disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowSecret(!showSecret)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-neutral-500 hover:text-white transition-colors"
                aria-label={showSecret ? 'Hide password' : 'Show password'}
              >
                {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/30 text-xs text-rose-300 leading-relaxed">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-neutral-400 pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-white/20 bg-neutral-900 text-amber-500 focus:ring-amber-500 focus:ring-offset-0"
              />
              <span>Keep session active (30m idle lock)</span>
            </label>
          </div>

          <div className="pt-2 flex gap-3">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 py-3 px-4 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white rounded-xl text-sm font-medium transition-colors border border-white/10"
              >
                Exit to Website
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting || lockout.isLocked || !supabaseActive}
              className="flex-1 py-3 px-4 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-neutral-950 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>

        <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-center gap-2 text-xs text-neutral-500">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Protected by Row-Level Security</span>
        </div>
      </div>
    </div>
  );
}
