/** Client for the Sidewalk API. Sessions are HttpOnly cookies kept by the native networking layer. */
export interface User {
  id: string;
  email: string;
  displayName: string;
  role: 'CITIZEN' | 'MODERATOR' | 'ADMIN';
}

import { getStorage, KeyValueStorage } from '../storage/storage';

const CSRF_KEY = 'sidewalk_csrf_v1';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface Category {
  slug: string;
  name: string;
}

export interface NewReport {
  title: string;
  description: string;
  categorySlug: string;
  latitude: number;
  longitude: number;
  /** UUID v4; reuse it when retrying so only one report is created. */
  clientRequestId: string;
}

export interface ProfilePatch {
  displayName?: string;
  email?: string;
}

export interface MobileClient {
  categories(): Promise<Category[]>;
  createReport(report: NewReport): Promise<{ reference: string }>;
  login(email: string, password: string): Promise<User>;
  me(): Promise<User>;
  updateMe(patch: ProfilePatch): Promise<User>;
  requestAccountDeletion(): Promise<void>;
  requestDataExport(): Promise<void>();
  logout(): Promise<void>;
}

export function createMobileClient(
  baseUrl: string,
  fetchFn: typeof fetch = fetch,
  storage: KeyValueStorage = getStorage(),
): MobileClient {
  // Unsafe requests made with session cookies must echo the sw_csrf cookie in a header.
  const send = async (path: string, method: string, body?: unknown) => {
    const csrf = storage.getItem(CSRF_KEY);
    const res = await fetchFn(`${baseUrl}/api/v1${path}`, {
      method,
      credentials: 'include',
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(csrf && method !== 'GET' ? { 'X-CSRF-Token': csrf } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const next = /sw_csrf=([^;,\s]+)/.exec(res.headers?.get('set-cookie') ?? '')?.[1];
    if (next) storage.setItem(CSRF_KEY, decodeURIComponent(next));
    return res;
  };

  // Concurrent 401s share one refresh: the API rotates the refresh token.
  let refreshing: Promise<boolean> | null = null;
  const refresh = () => {
    refreshing ??= send('/auth/refresh', 'POST')
      .then((res) => res.ok)
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  };

  const request = async <T>(path: string, method: string, body?: unknown, retry = false): Promise<T> => {
    let res = await send(path, method, body);
    if (res.status === 401 && retry && (await refresh())) res = await send(path, method, body);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { message?: string };
      throw new ApiError(res.status, data.message ?? `Request failed with status ${res.status}`);
    }
    return (res.status === 204 ? undefined : await res.json().catch(() => undefined)) as T;
  };

  return {
    categories: async () => (await request<{ items: Category[] }>('/categories', 'GET')).items,
    createReport: (report) => request<{ reference: string }>('/reports', 'POST', report, true),
    login: async (email, password) => (await request<{ user: User }>('/auth/login', 'POST', { email, password })).user,
    me: async () => (await request<{ user: User }>('/auth/me', 'GET', undefined, true)).user,
    updateMe: async (patch) => {
      validateProfilePatch(patch);
      return (await request<{ user: User }>('/users/me', 'PATCH', patch, true)).user;
    },
    requestAccountDeletion: async () => {
      await request('/users/me/deletion', 'POST', undefined, true);
    },
    requestDataExport: async () => {
      await request('/users/me/export', 'POST', undefined, true);
    },
    logout: async () => {
      await request('/auth/logout', 'POST');
    },
  };
}


/** Field-level validation shared by every profile edit form (#1597). */
export function validateProfilePatch(patch: ProfilePatch): void {
  if (patch.displayName !== undefined) {
    const name = patch.displayName.trim();
    if (name.length < 2 || name.length > 80) throw new Error('Display name must be 2-80 characters');
  }
  if (patch.email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patch.email.trim())) {
    throw new Error('Enter a valid email address');
  }
}
