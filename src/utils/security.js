// Security, URL sanitization, rate-limiting, and admin session utilities

const AUTH_SESSION_KEY = 'adc_admin_session_v2';
const LOCKOUT_KEY = 'adc_admin_lockout_v2';

const DEFAULT_SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes inactivity timeout
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 5 * 60 * 1000; // 5 minutes lockout

/**
 * Sanitize media, stream, or external link URLs to block XSS payloads (javascript:, data:text/html, vbscript:)
 */
export function sanitizeMediaUrl(url, allowRelative = true) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  // Block dangerous protocols explicitly (even with whitespace/control chars)
  const cleanedForCheck = trimmed.replace(/[\u0000-\u001F\u007F\s]+/g, '').toLowerCase();
  if (
    cleanedForCheck.startsWith('javascript:') ||
    cleanedForCheck.startsWith('vbscript:') ||
    cleanedForCheck.startsWith('data:text/html') ||
    cleanedForCheck.startsWith('data:application/javascript') ||
    cleanedForCheck.startsWith('data:image/svg+xml')
  ) {
    return '';
  }

  if (allowRelative && (trimmed.startsWith('/') || trimmed.startsWith('./'))) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
    return '';
  } catch {
    return '';
  }
}

export function isValidUrlOrEmpty(url, allowRelative = true) {
  if (!url || !url.trim()) return true;
  return Boolean(sanitizeMediaUrl(url, allowRelative));
}

export function extractYouTubeId(input = '') {
  if (!input || typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  const match = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|live\/|shorts\/))([a-zA-Z0-9_-]{11})/i
  );
  return match ? match[1] : '';
}

/**
 * Brute-force rate limiting state
 */
export function getAuthLockoutState() {
  if (typeof window === 'undefined') return { isLocked: false, remainingSeconds: 0, attempts: 0 };
  try {
    const raw = localStorage.getItem(LOCKOUT_KEY);
    if (!raw) return { isLocked: false, remainingSeconds: 0, attempts: 0 };
    const data = JSON.parse(raw);
    const now = Date.now();
    if (data.lockUntil && data.lockUntil > now) {
      return {
        isLocked: true,
        remainingSeconds: Math.ceil((data.lockUntil - now) / 1000),
        attempts: data.attempts || MAX_FAILED_ATTEMPTS,
      };
    }
    return { isLocked: false, remainingSeconds: 0, attempts: data.attempts || 0 };
  } catch {
    return { isLocked: false, remainingSeconds: 0, attempts: 0 };
  }
}

export function recordFailedAuthAttempt() {
  if (typeof window === 'undefined') return { isLocked: false, remainingSeconds: 0, attempts: 1 };
  const current = getAuthLockoutState();
  const nextAttempts = current.attempts + 1;
  const shouldLock = nextAttempts >= MAX_FAILED_ATTEMPTS;
  const lockUntil = shouldLock ? Date.now() + LOCKOUT_DURATION_MS : 0;

  localStorage.setItem(
    LOCKOUT_KEY,
    JSON.stringify({
      attempts: shouldLock ? 0 : nextAttempts,
      lockUntil,
    })
  );

  return {
    isLocked: shouldLock,
    remainingSeconds: shouldLock ? Math.ceil(LOCKOUT_DURATION_MS / 1000) : 0,
    attempts: nextAttempts,
    attemptsRemaining: Math.max(0, MAX_FAILED_ATTEMPTS - nextAttempts),
  };
}

export function resetAuthAttempts() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(LOCKOUT_KEY);
}

/**
 * Admin session management with inactivity auto-lock
 */
export function setLocalAdminSession(remember = false, email = '') {
  if (typeof window === 'undefined' || !email) return;
  const payload = JSON.stringify({
    authenticated: true,
    email,
    lastActive: Date.now(),
    expiresAt: Date.now() + DEFAULT_SESSION_TIMEOUT_MS,
  });
  sessionStorage.setItem(AUTH_SESSION_KEY, payload);
  if (remember) {
    localStorage.setItem(AUTH_SESSION_KEY, payload);
  }
}

export function touchLocalAdminSession() {
  if (typeof window === 'undefined') return;
  const update = (storage) => {
    try {
      const raw = storage.getItem(AUTH_SESSION_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed?.authenticated) {
        parsed.lastActive = Date.now();
        parsed.expiresAt = Date.now() + DEFAULT_SESSION_TIMEOUT_MS;
        storage.setItem(AUTH_SESSION_KEY, JSON.stringify(parsed));
      }
    } catch {}
  };
  update(sessionStorage);
  update(localStorage);
}

export function isLocalAdminSessionValid() {
  if (typeof window === 'undefined') return false;
  const check = (storage) => {
    try {
      const raw = storage.getItem(AUTH_SESSION_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed?.authenticated) return false;
      if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
        storage.removeItem(AUTH_SESSION_KEY);
        return false;
      }
      return true;
    } catch {
      return false;
    }
  };
  return check(sessionStorage) || check(localStorage);
}

export function clearLocalAdminSession() {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(AUTH_SESSION_KEY);
  localStorage.removeItem(AUTH_SESSION_KEY);
}
