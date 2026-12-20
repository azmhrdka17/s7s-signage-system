const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(status: number, message: string, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}

const TOKEN_STORAGE_KEY = 's7s_auth_tokens';

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
}

export function getStoredTokens(): StoredTokens | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setStoredTokens(tokens: StoredTokens | null) {
  if (typeof window === 'undefined') return;
  if (!tokens) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } else {
    localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokens));
  }
}

let refreshPromise: Promise<StoredTokens | null> | null = null;

async function refreshTokensOnce(): Promise<StoredTokens | null> {
  const current = getStoredTokens();
  if (!current?.refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: current.refreshToken }),
        });
        if (!res.ok) {
          setStoredTokens(null);
          return null;
        }
        const data = await res.json();
        const next: StoredTokens = {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        };
        setStoredTokens(next);
        return next;
      } catch {
        setStoredTokens(null);
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit & { skipAuth?: boolean; bearerToken?: string } = {},
): Promise<T> {
  const { skipAuth, bearerToken, headers, ...rest } = options;

  const buildHeaders = (token?: string) => {
    const h = new Headers(headers);
    if (!h.has('Content-Type') && !(rest.body instanceof FormData)) {
      h.set('Content-Type', 'application/json');
    }
    if (!skipAuth) {
      const t = token ?? getStoredTokens()?.accessToken;
      console.log('🔑 apiFetch token:', t ? `${t.substring(0, 20)}...` : 'NO TOKEN');
      if (t) {
        h.set('Authorization', `Bearer ${t}`);
        console.log('✅ Authorization header set');
      } else {
        console.warn('⚠️ No token available for', path);
      }
    }
    return h;
  };

  const url = `${API_BASE_URL}${path}`;
  let res = await fetch(url, {
    ...rest,
    headers: buildHeaders(bearerToken),
  });

  if (res.status === 401 && !skipAuth && !bearerToken) {
    const refreshed = await refreshTokensOnce();
    if (refreshed?.accessToken) {
      res = await fetch(url, {
        ...rest,
        headers: buildHeaders(refreshed.accessToken),
      });
    }
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { message: text };
  }

  if (!res.ok) {
    const msg = Array.isArray(json?.message)
      ? json.message.join(', ')
      : json?.message || `HTTP ${res.status}`;
    throw new ApiError(res.status, msg, json);
  }

  // Auto-unwrap common response patterns from backend
  // Backend often returns {data: T} or {items: T} instead of T directly
  if (json && typeof json === 'object' && !Array.isArray(json)) {
    // SPECIAL CASE: Settings endpoint has both 'data' and 'items'
    // We want 'items' array, not 'data' object
    if ('items' in json && Array.isArray(json.items)) {
      return json.items as T;
    }
    // For all other responses, return as-is
    // Let each page handle {data: T, meta: ...} structure themselves
  }

  return json as T;
}
