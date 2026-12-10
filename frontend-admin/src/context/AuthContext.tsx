'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, getStoredTokens, setStoredTokens } from '../lib/api';
import { useI18n, Locale } from '../i18n/I18nContext';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  tenantId: string;
  locale?: string;
  mustChangePassword: boolean;
  tenant?: {
    id: string;
    name: string;
    slug: string;
  };
}

interface AuthContextValue {
  user: AuthUser | null;
  roles: string[];
  permissions: string[];
  loading: boolean;
  isAuthenticated: boolean;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  loginSuccess: (payload: {
    accessToken: string;
    refreshToken: string;
    user: AuthUser;
    roles: string[];
    permissions: string[];
  }) => void;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { setLocale } = useI18n();

  const refreshProfile = useCallback(async () => {
    const tokens = getStoredTokens();
    if (!tokens?.accessToken) {
      setUser(null);
      setRoles([]);
      setPermissions([]);
      setLoading(false);
      return;
    }

    try {
      const profile = await apiFetch('/api/v1/users/me');
      setUser(profile);
      setRoles(profile.roleNames || []);
      setPermissions(profile.permissions || []);
      if (profile.locale === 'id' || profile.locale === 'en') {
        setLocale(profile.locale as Locale);
      }
    } catch {
      setStoredTokens(null);
      setUser(null);
      setRoles([]);
      setPermissions([]);
    } finally {
      setLoading(false);
    }
  }, [setLocale]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const loginSuccess = useCallback(
    (payload: {
      accessToken: string;
      refreshToken: string;
      user: AuthUser;
      roles: string[];
      permissions: string[];
    }) => {
      setStoredTokens({
        accessToken: payload.accessToken,
        refreshToken: payload.refreshToken,
      });
      setUser(payload.user);
      setRoles(payload.roles || []);
      setPermissions(payload.permissions || []);
      if (payload.user?.locale === 'id' || payload.user?.locale === 'en') {
        setLocale(payload.user.locale as Locale);
      }
      setLoading(false);
    },
    [setLocale],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/v1/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors during logout
    } finally {
      setStoredTokens(null);
      setUser(null);
      setRoles([]);
      setPermissions([]);
      router.push('/login');
    }
  }, [router]);

  const hasPermission = useCallback(
    (permission: string) => permissions.includes(permission),
    [permissions],
  );

  const hasAnyPermission = useCallback(
    (perms: string[]) => perms.some((p) => permissions.includes(p)),
    [permissions],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        roles,
        permissions,
        loading,
        isAuthenticated: Boolean(user),
        hasPermission,
        hasAnyPermission,
        loginSuccess,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
