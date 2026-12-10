'use client';

import React, { useState } from 'react';
import { CmsShell } from '../../../src/components/CmsShell';
import { useAuth } from '../../../src/context/AuthContext';
import { useI18n, Locale } from '../../../src/i18n/I18nContext';
import { apiFetch, ApiError } from '../../../src/lib/api';

export default function ProfilePage() {
  const { user, roles, refreshProfile, logout } = useAuth();
  const { t, locale, setLocale } = useI18n();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleLocaleChange = async (next: Locale) => {
    setLocale(next);
    try {
      await apiFetch('/api/v1/users/me/locale', {
        method: 'PUT',
        body: JSON.stringify({ locale: next }),
      });
      await refreshProfile();
    } catch {
      // Locale still updated locally
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await apiFetch('/api/v1/users/me/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      setSuccess(t('auth.passwordChanged'));
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        logout();
      }, 1500);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <CmsShell>
      <div className="max-w-2xl space-y-6">
        <h1 className="text-2xl font-bold text-slate-900">{t('profile.title')}</h1>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">{t('profile.accountInfo')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-slate-500">{t('users.name')}</div>
              <div className="font-medium text-slate-900">{user?.name}</div>
            </div>
            <div>
              <div className="text-slate-500">{t('users.email')}</div>
              <div className="font-medium text-slate-900">{user?.email}</div>
            </div>
            <div>
              <div className="text-slate-500">{t('dashboard.tenant')}</div>
              <div className="font-medium text-slate-900">{user?.tenant?.name || user?.tenantId}</div>
            </div>
            <div>
              <div className="text-slate-500">{t('users.roles')}</div>
              <div className="font-medium text-slate-900">{roles.join(', ') || '-'}</div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">{t('profile.preferredLanguage')}</span>
            <div className="flex rounded-lg overflow-hidden border border-slate-300">
              {(['id', 'en'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => handleLocaleChange(lang)}
                  className={`px-3 py-1 text-xs font-semibold uppercase ${
                    locale === lang ? 'bg-blue-600 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">{t('profile.changePassword')}</h2>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
              {success}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('auth.currentPassword')}
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('auth.newPassword')}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('auth.confirmPassword')}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold"
            >
              {t('auth.changePasswordButton')}
            </button>
          </form>
        </div>
      </div>
    </CmsShell>
  );
}
