import { createClient } from '@supabase/supabase-js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_ROLES = new Set(['admin', 'super_admin']);

function cleanEnvValue(val = '') {
  return String(val || '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();
}

function normalizeUrl(raw = '') {
  return cleanEnvValue(raw)
    .replace(/\/+$/, '')
    .replace(/\/(rest|auth|storage|realtime)\/v1$/i, '');
}

function getServerSupabaseConfig() {
  const url = normalizeUrl(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '');
  const anonKey = cleanEnvValue(process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '');
  const serviceKey = cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY || '');
  return { url, anonKey, serviceKey };
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return Promise.resolve(JSON.parse(req.body));
    } catch {
      return Promise.reject(new Error('Invalid JSON payload'));
    }
  }
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 64 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function getQueryParam(req, name) {
  if (req.query && req.query[name] !== undefined) {
    return String(req.query[name]);
  }
  try {
    const parsed = new URL(req.url || '/', 'http://localhost');
    return parsed.searchParams.get(name) || '';
  } catch {
    return '';
  }
}

async function authenticateCaller(req, config) {
  const authHeader = String(req.headers?.authorization || '');
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const accessToken = match ? match[1].trim() : '';

  if (!accessToken) {
    return { errorStatus: 401, errorPayload: { ok: false, message: 'Authentication required.' } };
  }

  if (!config.url || !config.anonKey) {
    return {
      errorStatus: 503,
      errorPayload: { ok: false, message: 'Supabase project configuration is incomplete on server.' },
    };
  }

  // Verify JWT token cryptographically via Supabase Auth before checking admin privileges
  const verificationKey = config.serviceKey || config.anonKey;
  const authClient = createClient(config.url, verificationKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userErr } = await authClient.auth.getUser(accessToken);
  if (userErr || !userData?.user) {
    return { errorStatus: 401, errorPayload: { ok: false, message: 'Invalid or expired session.' } };
  }

  const callerUser = userData.user;

  if (!config.serviceKey) {
    return {
      errorStatus: 503,
      errorPayload: {
        ok: false,
        needsServiceKey: true,
        message:
          'Server admin management key (SUPABASE_SERVICE_ROLE_KEY) is not configured in environment variables yet.',
      },
    };
  }

  const serviceClient = createClient(config.url, config.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: callerAdmin, error: adminErr } = await serviceClient
    .from('adc_admins')
    .select('*')
    .eq('user_id', callerUser.id)
    .maybeSingle();

  if (adminErr || !callerAdmin) {
    return {
      errorStatus: 403,
      errorPayload: { ok: false, message: 'Administrator privileges required.' },
    };
  }

  return { callerUser, callerAdmin, serviceClient };
}

export async function handleAdminUsersRequest(req, res) {
  const method = String(req.method || 'GET').toUpperCase();
  if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(method)) {
    return sendJson(res, 405, { ok: false, message: 'Method not allowed.' });
  }

  const config = getServerSupabaseConfig();
  const auth = await authenticateCaller(req, config);
  if (auth.errorStatus) {
    return sendJson(res, auth.errorStatus, auth.errorPayload);
  }

  const { callerUser, callerAdmin, serviceClient } = auth;
  const callerRole = callerAdmin.role || 'admin';

  try {
    if (method === 'GET') {
      const [{ data: adminRows, error: listErr }, { data: authUsersData, error: authListErr }] =
        await Promise.all([
          serviceClient.from('adc_admins').select('*'),
          serviceClient.auth.admin.listUsers({ page: 1, perPage: 200 }),
        ]);

      if (listErr) {
        return sendJson(res, 500, { ok: false, message: 'Failed to load administrator list.' });
      }

      const authById = new Map();
      if (!authListErr && Array.isArray(authUsersData?.users)) {
        authUsersData.users.forEach((u) => {
          authById.set(u.id, u);
        });
      }

      const admins = (adminRows || [])
        .map((row) => {
          const authUser = authById.get(row.user_id);
          return {
            userId: row.user_id,
            email: row.email || authUser?.email || '',
            role: row.role || 'admin',
            createdAt: row.created_at || authUser?.created_at || null,
            lastSignInAt: authUser?.last_sign_in_at || null,
            confirmed: Boolean(authUser?.email_confirmed_at),
            isCurrentUser: row.user_id === callerUser.id,
          };
        })
        .sort(
          (a, b) =>
            new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
        );

      return sendJson(res, 200, {
        ok: true,
        callerRole,
        admins,
      });
    }

    if (method === 'POST') {
      const body = await parseJsonBody(req);
      const email = String(body?.email || '').trim().toLowerCase();
      const password = String(body?.password || '');
      const role = String(body?.role || 'admin').trim();

      if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
        return sendJson(res, 400, { ok: false, message: 'Enter a valid email address.' });
      }
      if (!password || password.length < 8 || password.length > 128) {
        return sendJson(res, 400, { ok: false, message: 'Password must be between 8 and 128 characters.' });
      }
      if (!ALLOWED_ROLES.has(role)) {
        return sendJson(res, 400, { ok: false, message: 'Invalid role selected.' });
      }
      if (role === 'super_admin' && callerRole !== 'super_admin') {
        return sendJson(res, 403, { ok: false, message: 'Only a Super Admin can grant the Super Admin role.' });
      }

      let targetUserId = null;

      const { data: created, error: createErr } = await serviceClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });

      if (createErr) {
        const msgLower = String(createErr.message || '').toLowerCase();
        if (msgLower.includes('already') || msgLower.includes('registered') || msgLower.includes('exists')) {
          const { data: existingList } = await serviceClient.auth.admin.listUsers({ page: 1, perPage: 500 });
          const matched = existingList?.users?.find((u) => (u.email || '').toLowerCase() === email);
          if (!matched) {
            return sendJson(res, 409, { ok: false, message: 'An account with this email already exists.' });
          }

          const { data: alreadyAdmin } = await serviceClient
            .from('adc_admins')
            .select('user_id')
            .eq('user_id', matched.id)
            .maybeSingle();
          if (alreadyAdmin) {
            return sendJson(res, 409, { ok: false, message: 'This email is already an administrator.' });
          }

          // Update password & confirm existing non-admin auth user being promoted
          const { error: updateErr } = await serviceClient.auth.admin.updateUserById(matched.id, {
            password,
            email_confirm: true,
          });
          if (updateErr) {
            return sendJson(res, 500, { ok: false, message: 'Could not configure credentials for existing account.' });
          }
          targetUserId = matched.id;
        } else {
          return sendJson(res, 400, { ok: false, message: createErr.message || 'Could not create user account.' });
        }
      } else {
        targetUserId = created?.user?.id || null;
      }

      if (!targetUserId) {
        return sendJson(res, 500, { ok: false, message: 'Failed to resolve created account identifier.' });
      }

      let { error: insertErr } = await serviceClient.from('adc_admins').upsert(
        {
          user_id: targetUserId,
          email,
          role,
        },
        { onConflict: 'user_id' }
      );

      if (insertErr && (insertErr.code === 'PGRST204' || String(insertErr.message || '').includes('email'))) {
        const retry = await serviceClient.from('adc_admins').upsert(
          {
            user_id: targetUserId,
            role,
          },
          { onConflict: 'user_id' }
        );
        insertErr = retry.error;
      }

      if (insertErr) {
        return sendJson(res, 500, { ok: false, message: 'User created, but failed to assign administrator role.' });
      }

      return sendJson(res, 201, {
        ok: true,
        message: `Administrator account created for ${email}.`,
        admin: {
          userId: targetUserId,
          email,
          role,
          confirmed: true,
          createdAt: new Date().toISOString(),
          lastSignInAt: null,
          isCurrentUser: false,
        },
      });
    }

    if (method === 'PATCH') {
      const body = await parseJsonBody(req);
      const userId = String(body?.userId || '').trim();
      const nextRole = body?.role !== undefined ? String(body.role).trim() : undefined;
      const nextPassword = body?.password !== undefined ? String(body.password) : undefined;

      if (!UUID_REGEX.test(userId)) {
        return sendJson(res, 400, { ok: false, message: 'Invalid administrator identifier.' });
      }
      if (nextRole === undefined && nextPassword === undefined) {
        return sendJson(res, 400, { ok: false, message: 'Specify a role or password update.' });
      }

      const { data: targetAdmin, error: fetchErr } = await serviceClient
        .from('adc_admins')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (fetchErr || !targetAdmin) {
        return sendJson(res, 404, { ok: false, message: 'Administrator account not found.' });
      }

      if (targetAdmin.role === 'super_admin' && callerRole !== 'super_admin') {
        return sendJson(res, 403, { ok: false, message: 'Only a Super Admin can modify a Super Admin account.' });
      }

      if (nextRole !== undefined) {
        if (!ALLOWED_ROLES.has(nextRole)) {
          return sendJson(res, 400, { ok: false, message: 'Invalid role selected.' });
        }
        if (nextRole === 'super_admin' && callerRole !== 'super_admin') {
          return sendJson(res, 403, { ok: false, message: 'Only a Super Admin can grant the Super Admin role.' });
        }
        if (userId === callerUser.id && nextRole !== targetAdmin.role) {
          return sendJson(res, 400, { ok: false, message: 'You cannot change your own administrator role.' });
        }

        const { error: roleErr } = await serviceClient
          .from('adc_admins')
          .update({ role: nextRole })
          .eq('user_id', userId);
        if (roleErr) {
          return sendJson(res, 500, { ok: false, message: 'Failed to update administrator role.' });
        }
      }

      if (nextPassword !== undefined) {
        if (nextPassword.length < 8 || nextPassword.length > 128) {
          return sendJson(res, 400, { ok: false, message: 'Password must be between 8 and 128 characters.' });
        }
        const { error: passErr } = await serviceClient.auth.admin.updateUserById(userId, {
          password: nextPassword,
          email_confirm: true,
        });
        if (passErr) {
          return sendJson(res, 500, { ok: false, message: 'Failed to update password.' });
        }
      }

      return sendJson(res, 200, {
        ok: true,
        message: `Updated administrator account for ${targetAdmin.email}.`,
      });
    }

    if (method === 'DELETE') {
      const body = await parseJsonBody(req).catch(() => ({}));
      const userId = String(getQueryParam(req, 'userId') || body?.userId || '').trim();

      if (!UUID_REGEX.test(userId)) {
        return sendJson(res, 400, { ok: false, message: 'Invalid administrator identifier.' });
      }
      if (userId === callerUser.id) {
        return sendJson(res, 400, { ok: false, message: 'You cannot revoke your own currently signed-in account.' });
      }

      const { data: targetAdmin, error: fetchErr } = await serviceClient
        .from('adc_admins')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (fetchErr || !targetAdmin) {
        return sendJson(res, 404, { ok: false, message: 'Administrator account not found.' });
      }

      if (targetAdmin.role === 'super_admin' && callerRole !== 'super_admin') {
        return sendJson(res, 403, { ok: false, message: 'Only a Super Admin can revoke another Super Admin.' });
      }

      const { error: delErr } = await serviceClient.from('adc_admins').delete().eq('user_id', userId);
      if (delErr) {
        return sendJson(res, 500, { ok: false, message: 'Failed to revoke administrator access.' });
      }

      return sendJson(res, 200, {
        ok: true,
        message: `Revoked administrator access for ${targetAdmin.email}.`,
      });
    }
  } catch (err) {
    return sendJson(res, 400, {
      ok: false,
      message: err?.message === 'Invalid JSON payload' ? 'Invalid JSON request body.' : 'Request failed.',
    });
  }
}
