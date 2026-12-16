import { ApiError, createMobileClient } from '../api/mobileClient';
import { mockFetch, user } from '../api/__tests__/fixtures';
import { createMemoryStorage } from '../storage/storage';

const client = (fetchFn: ReturnType<typeof mockFetch>) =>
  createMobileClient('https://api.test', fetchFn as unknown as typeof fetch);

describe('mobileClient', () => {
  it('login: success and error', async () => {
    await expect(client(mockFetch({ 'POST /auth/login': [{ status: 200, body: { user } }] })).login('a', 'b')).resolves.toEqual(user);
    await expect(
      client(mockFetch({ 'POST /auth/login': [{ status: 401, body: { message: 'bad credentials' } }] })).login('a', 'b'),
    ).rejects.toThrow('bad credentials');
  });

  it('me: success and error', async () => {
    await expect(client(mockFetch({ 'GET /auth/me': [{ status: 200, body: { user } }] })).me()).resolves.toEqual(user);
    await expect(client(mockFetch({ 'GET /auth/me': [{ status: 500 }] })).me()).rejects.toBeInstanceOf(ApiError);
  });

  it('logout: success and error', async () => {
    await expect(client(mockFetch({ 'POST /auth/logout': [{ status: 204 }] })).logout()).resolves.toBeUndefined();
    await expect(client(mockFetch({ 'POST /auth/logout': [{ status: 500 }] })).logout()).rejects.toThrow('500');
  });

  it('sends the CSRF token from the session cookie on unsafe requests', async () => {
    const fetchFn = jest.fn(async (_url: string, _init?: RequestInit) => ({
      status: 200,
      ok: true,
      headers: { get: () => 'sw_csrf=tok123; Path=/' },
      json: async () => ({ user }),
    }));
    const c = createMobileClient('https://api.test', fetchFn as unknown as typeof fetch, createMemoryStorage());
    await c.login('a', 'b');
    await c.logout();
    expect(fetchFn.mock.calls[1]![1]!.headers).toMatchObject({ 'X-CSRF-Token': 'tok123' });
  });

  it('refreshes once for concurrent 401s', async () => {
    const fetchFn = mockFetch({
      'GET /auth/me': [{ status: 401 }, { status: 401 }, { status: 200, body: { user } }],
      'POST /auth/refresh': [{ status: 200 }],
    });
    const c = client(fetchFn);
    await expect(Promise.all([c.me(), c.me()])).resolves.toEqual([user, user]);
    expect(fetchFn.mock.calls.filter(([url]) => url.endsWith('/refresh'))).toHaveLength(1);
  });
});
