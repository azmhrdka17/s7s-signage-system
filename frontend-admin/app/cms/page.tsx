'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  Building2,
  Shield,
  KeyRound,
  Users,
  History,
  Settings,
  ShieldCheck,
  Monitor,
  Tv,
  Image,
  List,
  Puzzle,
  TrendingUp,
  Activity,
  ArrowUpRight,
} from 'lucide-react';
import { CmsShell } from '../../src/components/CmsShell';
import { useAuth } from '../../src/context/AuthContext';
import { useI18n } from '../../src/i18n/I18nContext';
import { apiFetch } from '../../src/lib/api';

interface DashboardStats {
  users: { total: number; active: number };
  layouts: { total: number; published: number };
  screens: { total: number; online: number };
  media: { total: number; size_mb: number };
  playlists: { total: number; active: number };
}

export default function CmsDashboardPage() {
  const { user, roles, permissions, hasPermission } = useAuth();
  const { t } = useI18n();
  
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  async function fetchStats() {
    try {
      setLoading(true);
      
      // Fetch counts from various endpoints
      const [usersRes, layoutsRes, screensRes, mediaRes, playlistsRes] = await Promise.allSettled([
        hasPermission('user:read') ? apiFetch<any>('/api/v1/users?limit=1') : null,
        hasPermission('layout:read') ? apiFetch<any>('/api/v1/layouts?limit=1') : null,
        hasPermission('screen:read') ? apiFetch<any>('/api/v1/screens?limit=1') : null,
        hasPermission('media:read') ? apiFetch<any>('/api/v1/media?limit=1') : null,
        hasPermission('playlist:read') ? apiFetch<any>('/api/v1/playlists?limit=1') : null,
      ]);

      setStats({
        users: {
          total: usersRes.status === 'fulfilled' && usersRes.value ? usersRes.value.meta.total : 0,
          active: usersRes.status === 'fulfilled' && usersRes.value ? usersRes.value.meta.total : 0,
        },
        layouts: {
          total: layoutsRes.status === 'fulfilled' && layoutsRes.value ? layoutsRes.value.meta.total : 0,
          published: layoutsRes.status === 'fulfilled' && layoutsRes.value ? 
            layoutsRes.value.data.filter((l: any) => l.status === 'published').length : 0,
        },
        screens: {
          total: screensRes.status === 'fulfilled' && screensRes.value ? screensRes.value.meta.total : 0,
          online: screensRes.status === 'fulfilled' && screensRes.value ?
            screensRes.value.data.filter((s: any) => s.status === 'online').length : 0,
        },
        media: {
          total: mediaRes.status === 'fulfilled' && mediaRes.value ? mediaRes.value.meta.total : 0,
          size_mb: 0, // Not available from API, would need separate endpoint
        },
        playlists: {
          total: playlistsRes.status === 'fulfilled' && playlistsRes.value ? playlistsRes.value.meta.total : 0,
          active: playlistsRes.status === 'fulfilled' && playlistsRes.value ?
            playlistsRes.value.data.filter((p: any) => p.isActive).length : 0,
        },
      });
    } catch (err) {
      console.error('Failed to fetch dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  }

  const shortcuts = [
    { href: '/cms/users', label: t('nav.users'), icon: Users, perm: 'user:read', color: 'blue' },
    { href: '/cms/roles', label: t('nav.roles'), icon: ShieldCheck, perm: 'role:read', color: 'purple' },
    { href: '/cms/layouts', label: t('nav.layouts'), icon: Monitor, perm: 'layout:read', color: 'emerald' },
    { href: '/cms/screens', label: t('nav.screens'), icon: Tv, perm: 'screen:read', color: 'orange' },
    { href: '/cms/media', label: t('nav.media'), icon: Image, perm: 'media:read', color: 'pink' },
    { href: '/cms/playlists', label: t('nav.playlists'), icon: List, perm: 'playlist:read', color: 'cyan' },
    { href: '/cms/widgets', label: t('nav.widgets'), icon: Puzzle, perm: 'layout:read', color: 'violet' },
    { href: '/cms/settings', label: t('nav.settings'), icon: Settings, perm: undefined, color: 'gray' },
  ].filter((item) => !item.perm || hasPermission(item.perm));

  const statCards = [
    {
      label: 'Users',
      value: stats?.users.total || 0,
      subtext: `${stats?.users.active || 0} active`,
      icon: Users,
      color: 'blue',
      href: '/cms/users',
      perm: 'user:read',
    },
    {
      label: 'Layouts',
      value: stats?.layouts.total || 0,
      subtext: `${stats?.layouts.published || 0} published`,
      icon: Monitor,
      color: 'emerald',
      href: '/cms/layouts',
      perm: 'layout:read',
    },
    {
      label: 'Screens',
      value: stats?.screens.total || 0,
      subtext: `${stats?.screens.online || 0} online`,
      icon: Tv,
      color: 'orange',
      href: '/cms/screens',
      perm: 'screen:read',
    },
    {
      label: 'Media Assets',
      value: stats?.media.total || 0,
      subtext: 'files uploaded',
      icon: Image,
      color: 'pink',
      href: '/cms/media',
      perm: 'media:read',
    },
    {
      label: 'Playlists',
      value: stats?.playlists.total || 0,
      subtext: `${stats?.playlists.active || 0} active`,
      icon: List,
      color: 'cyan',
      href: '/cms/playlists',
      perm: 'playlist:read',
    },
  ].filter((item) => !item.perm || hasPermission(item.perm));

  function getColorClasses(color: string) {
    const colorMap: Record<string, { bg: string; text: string; border: string }> = {
      blue: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
      emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200' },
      orange: { bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-200' },
      pink: { bg: 'bg-pink-50', text: 'text-pink-600', border: 'border-pink-200' },
      cyan: { bg: 'bg-cyan-50', text: 'text-cyan-600', border: 'border-cyan-200' },
      purple: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-200' },
      violet: { bg: 'bg-violet-50', text: 'text-violet-600', border: 'border-violet-200' },
      gray: { bg: 'bg-gray-50', text: 'text-gray-600', border: 'border-gray-200' },
    };
    return colorMap[color] || colorMap.gray;
  }

  return (
    <CmsShell>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('dashboard.title')}</h1>
          <p className="text-gray-600 mt-1">
            {t('dashboard.welcome', { name: user?.name || '' })}
          </p>
        </div>

        {/* User Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-6 flex items-start gap-4">
            <div className="p-3 rounded-lg bg-blue-50 text-blue-600">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500">{t('dashboard.tenant')}</div>
              <div className="text-xl font-semibold text-gray-900 mt-1">
                {user?.tenant?.name || user?.tenantId}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6 flex items-start gap-4">
            <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500">{t('dashboard.yourRoles')}</div>
              <div className="text-xl font-semibold text-gray-900 mt-1">
                {roles.join(', ') || '-'}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6 flex items-start gap-4">
            <div className="p-3 rounded-lg bg-violet-50 text-violet-600">
              <KeyRound className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500">
                {t('dashboard.permissionsCount')}
              </div>
              <div className="text-xl font-semibold text-gray-900 mt-1">
                {permissions.length}
              </div>
            </div>
          </div>
        </div>

        {/* System Statistics */}
        {loading ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <Activity className="w-12 h-12 text-gray-400 mx-auto animate-pulse mb-3" />
            <p className="text-gray-500">Loading system statistics...</p>
          </div>
        ) : statCards.length > 0 ? (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <TrendingUp className="w-6 h-6 text-blue-600" />
                System Overview
              </h2>
              <button
                onClick={fetchStats}
                className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                <Activity className="w-4 h-4" />
                Refresh
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {statCards.map((card) => {
                const Icon = card.icon;
                const colors = getColorClasses(card.color);
                return (
                  <Link
                    key={card.label}
                    href={card.href}
                    className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg hover:border-blue-300 transition group"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className={`p-3 rounded-lg ${colors.bg}`}>
                        <Icon className={`w-6 h-6 ${colors.text}`} />
                      </div>
                      <ArrowUpRight className="w-5 h-5 text-gray-400 opacity-0 group-hover:opacity-100 transition" />
                    </div>
                    <div className="text-sm font-medium text-gray-500 mb-1">{card.label}</div>
                    <div className="text-3xl font-bold text-gray-900 mb-1">{card.value}</div>
                    <div className="text-xs text-gray-500">{card.subtext}</div>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Quick Access */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">{t('dashboard.quickAccess')}</h2>
            <span className="text-xs text-gray-500">{t('dashboard.rbacNotice')}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {shortcuts.map((item) => {
              const Icon = item.icon;
              const colors = getColorClasses(item.color);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 p-4 rounded-xl border ${colors.border} hover:${colors.bg} transition`}
                >
                  <Icon className={`w-5 h-5 ${colors.text} shrink-0`} />
                  <span className="text-sm font-medium text-gray-800">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Help Banner */}
        <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border border-blue-200 p-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-white rounded-lg shadow-sm">
              <Shield className="w-6 h-6 text-blue-600" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                Welcome to S7S Digital Signage CMS
              </h3>
              <p className="text-sm text-gray-700 mb-4">
                Manage your digital signage content, layouts, screens, and media assets from this central dashboard. 
                Your permissions determine which features you can access.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/cms/layouts"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm font-medium"
                >
                  Create Layout
                </Link>
                <Link
                  href="/cms/media"
                  className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition text-sm font-medium"
                >
                  Upload Media
                </Link>
                <Link
                  href="/cms/screens"
                  className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition text-sm font-medium"
                >
                  Pair Screen
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CmsShell>
  );
}
