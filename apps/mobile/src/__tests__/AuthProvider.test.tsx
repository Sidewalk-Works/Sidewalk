import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { ApiError, MobileClient } from '../api/mobileClient';
import { user } from '../api/__tests__/fixtures';
import { AuthProvider, SESSION_KEY, useAuth } from '../features/auth/AuthProvider';
import { createMemoryStorage } from '../storage/storage';

async function mount(overrides: Partial<MobileClient>) {
  const storage = createMemoryStorage();
  storage.setItem(SESSION_KEY, 'u1');
  const client: MobileClient = {
    categories: jest.fn().mockResolvedValue([]),
    createReport: jest.fn(),
    me: jest.fn().mockResolvedValue(user),
    login: jest.fn().mockResolvedValue(user),
    logout: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  let auth!: ReturnType<typeof useAuth>;
  const Probe = () => {
    auth = useAuth();
    return null;
  };
  await act(async () => {
    renderer.create(
      <AuthProvider client={client} storage={storage}>
        <Probe />
      </AuthProvider>,
    );
  });
  return { storage, auth: () => auth };
}

describe('AuthProvider', () => {
  it('bootstraps to signed in', async () => {
    expect((await mount({})).auth().status).toBe('signedIn');
  });

  it('clears storage for an invalid or expired session', async () => {
    const { auth, storage } = await mount({ me: jest.fn().mockRejectedValue(new ApiError(401, 'expired')) });
    expect(auth().status).toBe('signedOut');
    expect(storage.getItem(SESSION_KEY)).toBeNull();
  });

  it('keeps the stored hint on a network failure', async () => {
    const { storage } = await mount({ me: jest.fn().mockRejectedValue(new TypeError('offline')) });
    expect(storage.getItem(SESSION_KEY)).toBe('u1');
  });

  it('signs out and clears storage even if the request fails', async () => {
    const { auth, storage } = await mount({ logout: jest.fn().mockRejectedValue(new Error('down')) });
    await act(async () => {
      await auth().signOut().catch(() => {});
    });
    expect(auth().status).toBe('signedOut');
    expect(storage.getItem(SESSION_KEY)).toBeNull();
  });
});
