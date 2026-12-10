'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Mail, MonitorPlay, Globe } from 'lucide-react';
import { apiFetch, ApiError } from '../../src/lib/api';
import { useAuth } from '../../src/context/AuthContext';
import { useI18n } from '../../src/i18n/I18nContext';

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated, loginSuccess } = useAuth();
  const { t, locale, setLocale } = useI18n();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Forced password change flow
  const [tempToken, setTempToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/cms');
    }
  }, [isAuthenticated, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setSubmitting(true);

    try {
      const data = await apiFetch('/api/v1/auth/login', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ email, password }),
      });
      loginSuccess(data);
      router.replace('/cms');
    } catch (err) {
      if (err instanceof ApiError && err.status === 403 && err.data?.tempToken) {
        setTempToken(err.data.tempToken);
      } else if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(t('app.errorGeneric'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForcedPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempToken) return;
    setError('');
    setSubmitting(true);

    try {
      await apiFetch('/api/v1/users/me/password', {
        method: 'PUT',
        bearerToken: tempToken,
        body: JSON.stringify({ newPassword, confirmPassword }),
      });
      setTempToken(null);
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setInfoMessage(t('auth.passwordChanged'));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 px-4 py-12 relative">
      <div className="absolute top-5 right-5 flex items-center gap-2">
        <Globe className="w-4 h-4 text-slate-400" />
        <div className="flex rounded-md overflow-hidden border border-slate-700">
          {(['id', 'en'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLocale(lang)}
              className={`px-2.5 py-1 text-xs font-semibold uppercase ${
                locale === lang ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center mx-auto">
            <MonitorPlay className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {tempToken ? t('auth.mustChangeTitle') : t('auth.loginTitle')}
          </h1>
          <p className="text-sm text-slate-500">
            {tempToken ? t('auth.mustChangeDesc') : t('auth.loginSubtitle')}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {infoMessage && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
            {infoMessage}
          </div>
        )}

        {!tempToken ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('auth.email')}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('auth.password')}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm transition"
            >
              {submitting ? t('auth.loggingIn') : t('auth.loginButton')}
            </button>
          </form>
        ) : (
          <form onSubmit={handleForcedPasswordChange} className="space-y-4">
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
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm transition"
            >
              {t('auth.changePasswordButton')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
