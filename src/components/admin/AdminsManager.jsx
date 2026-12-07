import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  UserPlus,
  ShieldCheck,
  KeyRound,
  Trash2,
  RefreshCw,
  Eye,
  EyeOff,
  Copy,
  Check,
  AlertCircle,
  CheckCircle2,
  X,
  Wand2,
} from 'lucide-react';
import { getSupabaseAccessToken } from '../../services/supabaseClient';
import { copyTextToClipboard } from '../../utils/clipboard';

function generateStrongPassword(length = 14) {
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
  const randomBytes = new Uint32Array(length);
  crypto.getRandomValues(randomBytes);
  let output = '';
  for (let i = 0; i < length; i += 1) {
    output += charset[randomBytes[i] % charset.length];
  }
  return output;
}

function formatShortDate(iso) {
  if (!iso) return 'Never';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '—';
  }
}

export function AdminsManager({ adminUser, onNotify }) {
  const [admins, setAdmins] = useState([]);
  const [callerRole, setCallerRole] = useState(adminUser?.role || 'admin');
  const [loading, setLoading] = useState(true);
  const [needsServiceKey, setNeedsServiceKey] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Create modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState('admin');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);

  // Revoke confirmation modal
  const [revokeTarget, setRevokeTarget] = useState(null);

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    setNeedsServiceKey(false);
    try {
      const token = await getSupabaseAccessToken();
      if (!token) {
        setErrorMsg('Active administrator session is required.');
        setLoading(false);
        return;
      }

      const res = await fetch('/api/admin-users', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (data?.needsServiceKey) {
          setNeedsServiceKey(true);
        } else {
          setErrorMsg(data?.message || 'Unable to load administrator accounts.');
        }
        setAdmins([]);
      } else {
        setAdmins(Array.isArray(data.admins) ? data.admins : []);
        if (data.callerRole) setCallerRole(data.callerRole);
      }
    } catch {
      setErrorMsg('Network error while connecting to admin management endpoint.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  const handleOpenCreate = () => {
    setFormError('');
    setNewEmail('');
    setNewPassword('');
    setNewRole('admin');
    setShowNewPassword(true);
    setIsCreateOpen(true);
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setFormError('');
    const trimmedEmail = newEmail.trim().toLowerCase();
    if (!trimmedEmail || !newPassword || newPassword.length < 8) {
      setFormError('Enter a valid email and a password of at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const token = await getSupabaseAccessToken();
      const res = await fetch('/api/admin-users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: trimmedEmail,
          password: newPassword,
          role: newRole,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.needsServiceKey) {
          setIsCreateOpen(false);
          setNeedsServiceKey(true);
        } else {
          setFormError(data?.message || 'Could not create administrator account.');
        }
        return;
      }

      setIsCreateOpen(false);
      setCreatedCredentials({
        email: trimmedEmail,
        password: newPassword,
        role: newRole,
      });
      onNotify?.('success', data.message || `Created admin account for ${trimmedEmail}.`);
      await loadAdmins();
    } catch {
      setFormError('Request failed. Check your network connection.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangeRole = async (targetUser, nextRole) => {
    if (!targetUser || targetUser.role === nextRole) return;
    try {
      const token = await getSupabaseAccessToken();
      const res = await fetch('/api/admin-users', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ userId: targetUser.userId, role: nextRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify?.('error', data?.message || 'Failed to update role.');
        return;
      }
      onNotify?.('success', data.message || 'Role updated.');
      await loadAdmins();
    } catch {
      onNotify?.('error', 'Failed to update role.');
    }
  };

  const handleConfirmResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget || resetPasswordVal.length < 8) {
      onNotify?.('error', 'Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const token = await getSupabaseAccessToken();
      const res = await fetch('/api/admin-users', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ userId: resetTarget.userId, password: resetPasswordVal }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify?.('error', data?.message || 'Could not reset password.');
        return;
      }
      setCreatedCredentials({
        email: resetTarget.email,
        password: resetPasswordVal,
        role: resetTarget.role,
      });
      setResetTarget(null);
      setResetPasswordVal('');
      onNotify?.('success', data.message || 'Password updated.');
    } catch {
      onNotify?.('error', 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    setSubmitting(true);
    try {
      const token = await getSupabaseAccessToken();
      const res = await fetch(`/api/admin-users?userId=${encodeURIComponent(revokeTarget.userId)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify?.('error', data?.message || 'Failed to revoke access.');
        return;
      }
      setRevokeTarget(null);
      onNotify?.('success', data.message || 'Administrator access revoked.');
      await loadAdmins();
    } catch {
      onNotify?.('error', 'Failed to revoke access.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCredentials = async () => {
    if (!createdCredentials) return;
    const text = `ADC Control Room Login\nEmail: ${createdCredentials.email}\nPassword: ${createdCredentials.password}\nRole: ${createdCredentials.role}`;
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedCreds(true);
      setTimeout(() => setCopiedCreds(false), 2500);
    }
  };

  const isSuperAdmin = callerRole === 'super_admin';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <Users className="w-5 h-5 text-amber-400" />
            <span>Administrators</span>
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Create new administrator accounts, manage permissions, and control Control Room access.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={loadAdmins}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-[#0E131C] hover:bg-[#151C28] border border-white/10 text-xs font-medium text-neutral-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            disabled={needsServiceKey}
            onClick={handleOpenCreate}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-neutral-950 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Administrator</span>
          </button>
        </div>
      </div>

      {/* One-time Created/Updated Credentials Banner */}
      {createdCredentials && (
        <div className="bg-emerald-950/25 border border-emerald-500/30 rounded-xl p-5 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Administrator Credentials Ready
                </h3>
                <p className="text-xs text-neutral-300 mt-0.5">
                  Share these sign-in details securely. This password is not stored or shown again once dismissed.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCreatedCredentials(null)}
              className="text-neutral-400 hover:text-white p-1"
              aria-label="Dismiss credentials"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="bg-[#0B0E14] border border-white/10 rounded-lg p-3.5 font-mono text-xs text-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div>
                <span className="text-neutral-500">Email: </span>
                <span className="text-white">{createdCredentials.email}</span>
              </div>
              <div>
                <span className="text-neutral-500">Password: </span>
                <span className="text-amber-300">{createdCredentials.password}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyCredentials}
              className="px-3 py-1.5 rounded-lg bg-[#151C28] hover:bg-[#1E2738] border border-white/10 text-xs font-sans font-medium text-white flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {copiedCreds ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Credentials</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Server Service Key Requirement Notice (never puts secret inputs in UI) */}
      {needsServiceKey && (
        <div className="bg-[#0E131C] border border-amber-500/30 rounded-xl p-6 space-y-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-white">
                Server Environment Configuration Needed for Account Creation
              </h3>
              <p className="text-xs text-neutral-300 leading-relaxed max-w-2xl">
                Creating or revoking administrator accounts runs securely on the server. Add{' '}
                <code className="font-mono text-amber-300">SUPABASE_SERVICE_ROLE_KEY</code> to your
                server or Vercel Environment Variables (never prefixed with{' '}
                <code className="font-mono">VITE_</code>) and redeploy to enable creating additional
                team administrators directly from this panel.
              </p>
            </div>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Administrators Directory Table */}
      <div className="bg-[#0E131C] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Authorized Administrators</h3>
            <p className="text-xs text-neutral-400 mt-0.5 tabular-nums">
              {needsServiceKey
                ? '1 active session'
                : `${admins.length} administrator account${admins.length === 1 ? '' : 's'}`}
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>{isSuperAdmin ? 'Super Admin Access' : 'Admin Access'}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-neutral-300">
            <thead className="bg-[#0B0E14] text-[11px] uppercase tracking-wider text-neutral-400 border-b border-white/[0.08]">
              <tr>
                <th className="py-3 px-5 font-medium">Administrator Email</th>
                <th className="py-3 px-4 font-medium">Role</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Last Sign-In</th>
                <th className="py-3 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 px-5 text-center text-neutral-400">
                    Loading administrator directory...
                  </td>
                </tr>
              ) : needsServiceKey ? (
                <tr className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-5 font-mono text-white">
                    {adminUser?.email || 'Current Administrator'}
                    <span className="ml-2 text-amber-400 font-sans text-[11px]">(You)</span>
                  </td>
                  <td className="py-3.5 px-4 capitalize text-neutral-200">
                    {(adminUser?.role || 'admin').replace('_', ' ')}
                  </td>
                  <td className="py-3.5 px-4 text-emerald-400 font-medium">Active</td>
                  <td className="py-3.5 px-4 text-neutral-400 tabular-nums">Current session</td>
                  <td className="py-3.5 px-5 text-right text-neutral-500">—</td>
                </tr>
              ) : admins.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-5 text-center text-neutral-400">
                    No administrator accounts found.
                  </td>
                </tr>
              ) : (
                admins.map((item) => {
                  const canManageTarget =
                    !item.isCurrentUser && (isSuperAdmin || item.role !== 'super_admin');

                  return (
                    <tr key={item.userId} className="hover:bg-white/[0.025] transition-colors">
                      <td className="py-3.5 px-5">
                        <span className="font-mono text-white">{item.email}</span>
                        {item.isCurrentUser && (
                          <span className="ml-2 text-amber-400 font-sans text-[11px] font-medium">
                            (You)
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {canManageTarget ? (
                          <select
                            value={item.role}
                            onChange={(e) => handleChangeRole(item, e.target.value)}
                            className="bg-[#0B0E14] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-neutral-200 focus:outline-none focus:border-amber-500 cursor-pointer"
                          >
                            <option value="admin">Admin</option>
                            {isSuperAdmin && <option value="super_admin">Super Admin</option>}
                          </select>
                        ) : (
                          <span className="capitalize text-neutral-200 font-medium">
                            {(item.role || 'admin').replace('_', ' ')}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={item.confirmed ? 'text-emerald-400' : 'text-amber-400'}>
                          {item.confirmed ? 'Confirmed' : 'Pending'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-neutral-400 tabular-nums">
                        {formatShortDate(item.lastSignInAt)}
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {canManageTarget ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setResetTarget(item);
                                setResetPasswordVal('');
                                setShowResetPassword(true);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#151C28] hover:bg-[#1E2738] border border-white/10 text-neutral-200 hover:text-white text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                              <span>Password</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setRevokeTarget(item)}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Revoke</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-neutral-500">Protected</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Administrator Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#0E131C] border border-white/15 rounded-2xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-amber-400" />
                <span>Create Administrator Account</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="text-neutral-400 hover:text-white"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="colleague@africandiasporachannels.com"
                  className="w-full px-3.5 py-2.5 bg-[#0B0E14] border border-white/10 rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-neutral-300">
                    Temporary Password (min 8 chars)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setNewPassword(generateStrongPassword());
                      setShowNewPassword(true);
                    }}
                    className="text-[11px] font-medium text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>Generate</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter temporary password"
                    className="w-full pl-3.5 pr-10 py-2.5 bg-[#0B0E14] border border-white/10 rounded-xl text-sm text-white font-mono placeholder-neutral-500 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-neutral-500 hover:text-white"
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Permission Role
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0B0E14] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="admin">Admin (Manage Broadcasts &amp; Content)</option>
                  {isSuperAdmin && (
                    <option value="super_admin">Super Admin (Full Team &amp; Content Control)</option>
                  )}
                </select>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/30 text-xs text-rose-300">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#0B0E14] hover:bg-white/5 border border-white/10 text-xs font-medium text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-neutral-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
                  <span>Create Account</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#0E131C] border border-white/15 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Reset Administrator Password</h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="text-neutral-400 hover:text-white"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-neutral-400">
              Set a new password for <span className="font-mono text-white">{resetTarget.email}</span>.
            </p>

            <form onSubmit={handleConfirmResetPassword} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-neutral-300">New Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetPasswordVal(generateStrongPassword());
                      setShowResetPassword(true);
                    }}
                    className="text-[11px] font-medium text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>Generate</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={resetPasswordVal}
                    onChange={(e) => setResetPasswordVal(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full pl-3.5 pr-10 py-2.5 bg-[#0B0E14] border border-white/10 rounded-xl text-sm text-white font-mono placeholder-neutral-500 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword(!showResetPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-neutral-500 hover:text-white"
                  >
                    {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-4 py-2 rounded-xl bg-[#0B0E14] hover:bg-white/5 border border-white/10 text-xs text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-neutral-950 text-xs font-semibold"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Revoke Confirmation Modal */}
      {revokeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#0E131C] border border-white/15 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Revoke Administrator Access?</h3>
              <button
                type="button"
                onClick={() => setRevokeTarget(null)}
                className="text-neutral-400 hover:text-white"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              <span className="font-mono text-white">{revokeTarget.email}</span> will immediately lose
              access to the ADC Control Room and cloud publishing permissions.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRevokeTarget(null)}
                className="px-4 py-2 rounded-xl bg-[#0B0E14] hover:bg-white/5 border border-white/10 text-xs text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmRevoke}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-xs font-semibold text-white"
              >
                Revoke Access
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
