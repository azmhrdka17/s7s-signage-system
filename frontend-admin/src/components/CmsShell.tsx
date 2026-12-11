'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  History,
  Settings,
  UserCog,
  LogOut,
  Menu,
  X,
  PhoneCall,
  Globe,
  Monitor,
  Tv,
  Image,
  List,
  Puzzle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';

interface NavItem {
  href: string;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
  requiredPermission?: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/cms', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { href: '/cms/users', labelKey: 'nav.users', icon: Users, requiredPermission: 'user:read' },
  { href: '/cms/roles', labelKey: 'nav.roles', icon: ShieldCheck, requiredPermission: 'role:read' },
  { href: '/cms/layouts', labelKey: 'nav.layouts', icon: Monitor, requiredPermission: 'layout:read' },
  { href: '/cms/screens', labelKey: 'nav.screens', icon: Tv, requiredPermission: 'screen:read' },
  { href: '/cms/media', labelKey: 'nav.media', icon: Image, requiredPermission: 'media:read' },
  { href: '/cms/playlists', labelKey: 'nav.playlists', icon: List, requiredPermission: 'playlist:read' },
  { href: '/cms/widgets', labelKey: 'nav.widgets', icon: Puzzle, requiredPermission: 'layout:read' },
  { href: '/cms/audit-logs', labelKey: 'nav.auditLogs', icon: History, requiredPermission: 'audit:read' },
  { href: '/cms/settings', labelKey: 'nav.settings', icon: Settings },
  { href: '/cms/profile', labelKey: 'nav.profile', icon: UserCog },
  { href: '/operator', labelKey: 'nav.operator', icon: PhoneCall },
];

export function CmsShell({
  children,
  requiredPermission,
}: {
  children: React.ReactNode;
  requiredPermission?: string;
}) {
  const { user, roles, loading, isAuthenticated, hasPermission, logout } = useAuth();
  const { locale, setLocale, t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [loading, isAuthenticated, router]);

  if (loading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600">
        <div className="animate-pulse text-sm font-medium">{t('app.loading')}</div>
      </div>
    );
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-xl p-6 text-center shadow-sm">
          <ShieldCheck className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-slate-900">403 — Akses Ditolak</h2>
          <p className="text-sm text-slate-600 mt-1">{t('dashboard.rbacNotice')}</p>
          <Link
            href="/cms"
            className="inline-block mt-4 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
          >
            {t('nav.dashboard')}
          </Link>
        </div>
      </div>
    );
  }

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.requiredPermission || hasPermission(item.requiredPermission),
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-56 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <div className="font-bold text-base tracking-tight text-white">{t('app.name')}</div>
            <div className="text-xs text-slate-400 truncate">
              {user?.tenant?.name || user?.tenantId}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/cms'
                ? pathname === '/cms'
                : pathname?.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{t(item.labelKey)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              {t('app.language')}
            </span>
            <div className="flex rounded-md overflow-hidden border border-slate-700">
              {(['id', 'en'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLocale(lang)}
                  className={`px-2 py-0.5 uppercase font-semibold ${
                    locale === lang ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-slate-800/70 rounded-lg p-2.5">
            <div className="text-sm font-medium text-white truncate">{user?.name}</div>
            <div className="text-xs text-slate-400 truncate">{user?.email}</div>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {roles.map((r) => (
                <span
                  key={r}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-200"
                >
                  {r}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-red-600/90 text-slate-200 hover:text-white text-sm font-medium transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('auth.logout')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 -ml-2 text-slate-600 hover:text-slate-900"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-semibold text-slate-900 text-sm">{t('app.name')}</span>
          <div className="w-6" />
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
