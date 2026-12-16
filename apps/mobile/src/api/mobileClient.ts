/** Client for the Sidewalk API. Sessions are HttpOnly cookies kept by the native networking layer. */
export interface User {
  id: string;
  email: string;
  displayName: string;
  role: 'CITIZEN' | 'MODERATOR' | 'ADMIN';
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface MobileClient {
  login(email: string, password: string): Promise<User>;
  me(): Promise<User>;
  logout(): Promise<void>;
}

export function createMobileClient(baseUrl: string, fetchFn: typeof fetch = fetch): MobileClient {
  const send = (path: string, method: string, body?: unknown) =>
    fetchFn(`${baseUrl}/api/v1${path}`, {
      method,
      credentials: 'include',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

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
    login: async (email, password) => (await request<{ user: User }>('/auth/login', 'POST', { email, password })).user,
    me: async () => (await request<{ user: User }>('/auth/me', 'GET', undefined, true)).user,
    logout: async () => {
      await request('/auth/logout', 'POST');
    },
  };
}
