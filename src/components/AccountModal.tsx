import { useState, type FormEvent } from 'react';
import {
  CloudDownload,
  CloudUpload,
  Eye,
  EyeOff,
  LogOut,
  ShieldCheck,
  Trash2,
  UserCircle2,
  X,
} from 'lucide-react';
import { MahirinoMascot } from './MahirinoMascot';
import type { MahigoAccountUser } from '../types';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  user: MahigoAccountUser | null;
  authToken: string | null;
  onAuthenticated: (token: string, user: MahigoAccountUser) => void;
  onSignedOut: () => void;
  onSaveWorkspace: () => Promise<void>;
  onLoadWorkspace: () => Promise<void>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function AccountModal({
  open,
  onClose,
  user,
  authToken,
  onAuthenticated,
  onSignedOut,
  onSaveWorkspace,
  onLoadWorkspace,
}: AccountModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');

  if (!open) return null;

  const resetMessages = () => {
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetMessages();
    setBusy(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body =
        mode === 'register'
          ? { email: email.trim(), password, displayName: displayName.trim() }
          : { email: email.trim(), password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { token?: string; user?: MahigoAccountUser; error?: string };
      if (!res.ok || !data.token || !data.user) {
        setError(data.error || 'Could not sign in. Please check your details.');
        return;
      }
      setPassword('');
      setDisplayName('');
      onAuthenticated(data.token, data.user);
      setNotice(mode === 'register' ? 'Account created and signed in.' : 'Welcome back!');
    } catch {
      setError('Could not reach the Mahigo Account server right now.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    resetMessages();
    setBusy(true);
    try {
      if (authToken) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      }
    } catch {
      // Clear local session regardless of network hiccup
    } finally {
      setBusy(false);
      setConfirmDelete(false);
      setDeletePassword('');
      onSignedOut();
    }
  };

  const handleSave = async () => {
    resetMessages();
    setBusy(true);
    try {
      await onSaveWorkspace();
      setNotice('Workspace backed up to your Mahigo Account server.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to back up workspace.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoad = async () => {
    resetMessages();
    setBusy(true);
    try {
      await onLoadWorkspace();
      setNotice('Workspace restored from your Mahigo Account server.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to restore workspace.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    resetMessages();
    setBusy(true);
    try {
      const res = await fetch('/api/account', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ password: deletePassword }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not delete account.');
        return;
      }
      setConfirmDelete(false);
      setDeletePassword('');
      onSignedOut();
      onClose();
    } catch {
      setError('Could not reach the Mahigo Account server right now.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mahigo-account-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1623] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <MahirinoMascot mood={user ? 'happy' : 'neutral'} size={30} animate={false} />
            <div>
              <h2 id="mahigo-account-title" className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                Mahigo Account
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Server-stored credentials & workspace sync
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {user ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                <div className="w-11 h-11 rounded-xl bg-blue-600 text-white font-semibold text-sm flex items-center justify-center shrink-0">
                  {getInitials(user.displayName)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {user.displayName}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {user.email}
                  </div>
                </div>
                <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSave}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  <CloudUpload className="w-4 h-4" />
                  Save Workspace to Server
                </button>
                <button
                  type="button"
                  disabled={busy || !user.hasSyncedWorkspace}
                  onClick={handleLoad}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/80 disabled:opacity-50 text-slate-800 dark:text-slate-200 text-sm font-medium transition-colors cursor-pointer"
                >
                  <CloudDownload className="w-4 h-4" />
                  Restore Workspace from Server
                </button>
                {user.workspaceUpdatedAt && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
                    Last backed up {new Date(user.workspaceUpdatedAt).toLocaleString()}
                  </p>
                )}
              </div>

              {error && (
                <div className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}
              {notice && (
                <div className="text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-lg px-3 py-2">
                  {notice}
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDelete((v) => !v);
                    resetMessages();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Account
                </button>
              </div>

              {confirmDelete && (
                <form
                  onSubmit={handleDeleteAccount}
                  className="p-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25 space-y-2.5"
                >
                  <p className="text-xs text-rose-700 dark:text-rose-300">
                    Confirm your password to permanently delete your account from the server.
                  </p>
                  <input
                    type="password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Current password"
                    required
                    className="w-full px-3 py-2 rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-rose-500"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-3 py-1.5 rounded-lg text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                    >
                      Permanently Delete
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    resetMessages();
                  }}
                  className={`py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    resetMessages();
                  }}
                  className={`py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'register' && (
                  <div className="space-y-1">
                    <label htmlFor="mahigo-name" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      Display name
                    </label>
                    <input
                      id="mahigo-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Mahigo Creator"
                      minLength={2}
                      maxLength={40}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label htmlFor="mahigo-email" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Email
                  </label>
                  <input
                    id="mahigo-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="mahigo-password" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="mahigo-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                      minLength={mode === 'register' ? 8 : 1}
                      maxLength={128}
                      required
                      className="w-full px-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg px-3 py-2">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  <UserCircle2 className="w-4 h-4" />
                  {busy
                    ? 'Please wait...'
                    : mode === 'register'
                      ? 'Create Mahigo Account'
                      : 'Sign In'}
                </button>
              </form>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed flex items-start gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                Passwords are salted and hashed with scrypt on the Mahigo server before storage. Session tokens stay in memory only.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
