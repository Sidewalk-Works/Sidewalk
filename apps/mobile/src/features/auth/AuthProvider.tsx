import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ApiError, MobileClient, User } from '../../api/mobileClient';
import { getStorage, KeyValueStorage } from '../../storage/storage';

/** Only a hint that a session may exist. The credentials are the HttpOnly cookies. */
export const SESSION_KEY = 'sidewalk_session_user_v1';

type Status = 'loading' | 'signedIn' | 'signedOut';

interface Auth {
  status: Status;
  user: User | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({
  client,
  storage = getStorage(),
  children,
}: {
  client: MobileClient;
  storage?: KeyValueStorage;
  children: ReactNode;
}) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<User | null>(null);

  const apply = useCallback(
    (next: User | null) => {
      if (next) storage.setItem(SESSION_KEY, next.id);
      else storage.removeItem(SESSION_KEY);
      setUser(next);
      setStatus(next ? 'signedIn' : 'signedOut');
    },
    [storage],
  );

  useEffect(() => {
    let active = true;
    client.me().then(
      (me) => active && apply(me),
      (error) => {
        if (!active) return;
        // Only a 401 ends the session; a network failure keeps the stored hint.
        if (error instanceof ApiError && error.status === 401) apply(null);
        else setStatus('signedOut');
      },
    );
    return () => {
      active = false;
    };
  }, [client, apply]);

  const signIn = useCallback(
    async (email: string, password: string) => apply(await client.login(email, password)),
    [client, apply],
  );

  const signOut = useCallback(async () => {
    try {
      await client.logout();
    } finally {
      apply(null);
    }
  }, [client, apply]);

  const value = useMemo(() => ({ status, user, signIn, signOut }), [status, user, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside AuthProvider');
  return auth;
}
