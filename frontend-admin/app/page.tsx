'use client';

import Link from 'next/link';
import { MonitorPlay, PhoneCall, ShieldCheck } from 'lucide-react';
import { useI18n } from '../src/i18n/I18nContext';
import { useAuth } from '../src/context/AuthContext';

export default function HomePage() {
  const { t, locale, setLocale } = useI18n();
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 text-white p-6">
      <div className="absolute top-5 right-5 flex rounded-lg overflow-hidden border border-slate-700 bg-slate-800/80">
        {(['id', 'en'] as const).map((lang) => (
          <button
            key={lang}
            type="button"
            onClick={() => setLocale(lang)}
            className={`px-3 py-1 text-xs font-semibold uppercase ${
              locale === lang ? 'bg-blue-600 text-white' : 'text-slate-300'
            }`}
          >
            {lang}
          </button>
        ))}
      </div>

      <div className="max-w-3xl w-full text-center space-y-8">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>Multi-Tenant SaaS</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">{t('app.name')}</h1>
          <p className="text-slate-300 text-base sm:text-lg">{t('app.tagline')}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Link
            href={isAuthenticated ? '/cms' : '/login'}
            className="group bg-white/10 hover:bg-white/15 border border-white/15 rounded-2xl p-8 transition text-left space-y-3"
          >
            <MonitorPlay className="w-10 h-10 text-blue-400 group-hover:scale-105 transition-transform" />
            <div className="text-xl font-semibold">
              {isAuthenticated ? t('nav.dashboard') : t('auth.loginTitle')}
            </div>
            <div className="text-sm text-slate-300">{t('app.tagline')}</div>
          </Link>

          <Link
            href="/operator"
            className="group bg-white/10 hover:bg-white/15 border border-white/15 rounded-2xl p-8 transition text-left space-y-3"
          >
            <PhoneCall className="w-10 h-10 text-emerald-400 group-hover:scale-105 transition-transform" />
            <div className="text-xl font-semibold">{t('nav.operator')}</div>
            <div className="text-sm text-slate-300">Panggil & kelola nomor antrian realtime</div>
          </Link>
        </div>
      </div>
    </div>
  );
}
