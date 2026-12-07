import { createClient } from '@supabase/supabase-js';

const BLOCKED_HOSTS = new Set([
  'xyzcompany.supabase.co',
  'your-project.supabase.co',
  'your-project-ref.supabase.co',
  'example.supabase.co',
  'localhost',
]);

function normalizeAnonKey(rawKey = '') {
  return String(rawKey || '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();
}

export function normalizeSupabaseUrl(rawUrl = '') {
  let trimmed = String(rawUrl || '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim()
    .replace(/\/+$/, '');
  if (!trimmed) return '';
  trimmed = trimmed.replace(/\/(rest|auth|storage|realtime)\/v1$/i, '');
  if (trimmed.startsWith('http://') && trimmed.includes('.supabase.co')) {
    return trimmed.replace(/^http:\/\//i, 'https://');
  }
  return trimmed;
}

export function isValidSupabaseUrl(rawUrl = '') {
  const normalized = normalizeSupabaseUrl(rawUrl);
  if (!normalized) return false;
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (!host.includes('.')) return false;
    if (BLOCKED_HOSTS.has(host)) return false;
    return true;
  } catch {
    return false;
  }
}

export function isNetworkFetchError(err) {
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('load failed') ||
    msg.includes('fetch failed') ||
    msg.includes('err_name_not_resolved')
  );
}

export function hasEnvSupabaseConfig() {
  const url = normalizeSupabaseUrl((import.meta.env && import.meta.env.VITE_SUPABASE_URL) || '');
  const key = normalizeAnonKey((import.meta.env && import.meta.env.VITE_SUPABASE_ANON_KEY) || '');
  return Boolean(isValidSupabaseUrl(url) && key.length >= 20);
}

export function getStoredSupabaseConfig() {
  const envUrl = normalizeSupabaseUrl((import.meta.env && import.meta.env.VITE_SUPABASE_URL) || '');
  const envKey = normalizeAnonKey((import.meta.env && import.meta.env.VITE_SUPABASE_ANON_KEY) || '');

  if (isValidSupabaseUrl(envUrl) && envKey.length >= 20) {
    return { url: envUrl, anonKey: envKey };
  }

  return { url: '', anonKey: '' };
}

let cachedClient = null;
let cachedConfigKey = '';

export function getSupabaseClient() {
  const config = getStoredSupabaseConfig();
  if (!isValidSupabaseUrl(config.url) || !config.anonKey || config.anonKey.length < 20) {
    return null;
  }

  const nextKey = `${config.url}|${config.anonKey}`;
  if (!cachedClient || cachedConfigKey !== nextKey) {
    try {
      cachedClient = createClient(config.url, config.anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
      });
      cachedConfigKey = nextKey;
    } catch {
      return null;
    }
  }
  return cachedClient;
}

export function isSupabaseConfigured() {
  const config = getStoredSupabaseConfig();
  return Boolean(isValidSupabaseUrl(config.url) && config.anonKey && config.anonKey.length >= 20);
}

// Sign in to Supabase Auth and verify membership in public.adc_admins
export async function signInSupabaseAdmin(email, password) {
  const client = getSupabaseClient();
  if (!client) {
    return {
      success: false,
      skipLockout: true,
      message: 'Authentication service is not configured for this environment.',
    };
  }

  try {
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      if (isNetworkFetchError(error)) {
        return {
          success: false,
          skipLockout: true,
          message: 'Unable to reach authentication service. Please check your connection and try again.',
        };
      }
      const errMsg = String(error.message || '').toLowerCase();
      if (error.code === 'email_not_confirmed' || errMsg.includes('not confirmed')) {
        return {
          success: false,
          skipLockout: true,
          message: 'Email address is not confirmed. Please confirm this user in your Supabase Authentication Users list.',
        };
      }
      if (error.status === 429 || errMsg.includes('rate limit') || errMsg.includes('too many')) {
        return {
          success: false,
          skipLockout: true,
          message: 'Too many sign-in requests. Please wait a few minutes and try again.',
        };
      }
      return { success: false, message: 'Invalid email or password.' };
    }

    const user = data?.user;
    if (!user) {
      return { success: false, message: 'Authentication failed.' };
    }

    const { data: adminRow, error: adminErr } = await client
      .from('adc_admins')
      .select('user_id, email, role')
      .eq('user_id', user.id)
      .maybeSingle();

    if (adminErr) {
      await client.auth.signOut();
      return {
        success: false,
        skipLockout: true,
        message: 'Unable to verify administrator permissions. Ensure your authenticated admin access policy is active.',
      };
    }

    if (!adminRow) {
      await client.auth.signOut();
      return {
        success: false,
        message: 'Access denied. This account is not authorized for administration.',
      };
    }

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        role: adminRow.role || 'admin',
      },
    };
  } catch (err) {
    if (isNetworkFetchError(err)) {
      return {
        success: false,
        skipLockout: true,
        message: 'Unable to reach authentication service. Please try again shortly.',
      };
    }
    return { success: false, message: 'Sign-in failed.' };
  }
}

export async function signOutSupabaseAdmin() {
  const client = getSupabaseClient();
  if (!client) return;
  try {
    await client.auth.signOut();
  } catch {
    // Ignore sign-out cleanup warning
  }
}

export async function getSupabaseAdminSession() {
  const client = getSupabaseClient();
  if (!client) return { authenticated: false, user: null };

  try {
    const { data, error } = await client.auth.getSession();
    if (error || !data?.session?.user) {
      return { authenticated: false, user: null };
    }

    const user = data.session.user;
    const { data: adminRow, error: adminErr } = await client
      .from('adc_admins')
      .select('user_id, email, role')
      .eq('user_id', user.id)
      .maybeSingle();

    if (adminErr || !adminRow) {
      return { authenticated: false, user: null };
    }

    return {
      authenticated: true,
      user: {
        id: user.id,
        email: user.email,
        role: adminRow.role || 'admin',
      },
    };
  } catch {
    return { authenticated: false, user: null };
  }
}

export async function getSupabaseAccessToken() {
  const client = getSupabaseClient();
  if (!client) return '';
  try {
    const { data } = await client.auth.getSession();
    return data?.session?.access_token || '';
  } catch {
    return '';
  }
}
