import { useState, useEffect, useCallback, useRef } from 'react';
import type { PushRegistrationState, PushRegistrationResult } from '../services/pushRegistrationService';
import {
  getStoredRegistration,
  registerDevice,
  unregisterDevice,
  optOut as optOutService,
  optIn as optInService,
  getOptOutState,
  clearPendingOptOutSync,
  reconcileOptOutOnLaunch,
  setPendingOptOutSync,
} from '../services/pushRegistrationService';
import { useLatest } from './useLatest';

type SyncStatus = 'idle' | 'pending' | 'failed';

interface PendingOptAction {
  optedOut: boolean;
}

interface UsePushRegistrationOptions {
  apiRegisterFn?: (data: { deviceToken: string; platform: string; optIn: boolean; registeredAtIso: string }) => Promise<void>;
  apiUnregisterFn?: (deviceToken: string) => Promise<void>;
  apiOptOutFn?: (optedOut: boolean) => Promise<void>;
  apiGetOptOutFn?: () => Promise<boolean>;
  isOnline?: () => boolean;
  subscribeOnline?: (listener: () => void) => () => void;
}

interface UsePushRegistrationReturn {
  state: PushRegistrationState | null;
  isLoading: boolean;
  isOptedOut: boolean;
  syncStatus: SyncStatus;
  syncError?: string;
  register: (deviceToken: string) => Promise<PushRegistrationResult>;
  unregister: () => Promise<{ success: boolean; error?: string }>;
  optOut: () => void;
  optIn: () => void;
  refresh: () => void;
}

const defaultIsOnline = () => {
  if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
    return navigator.onLine;
  }
  return true;
};

const defaultSubscribeOnline = (listener: () => void) => {
  const target = (typeof window !== 'undefined' ? window : globalThis) as unknown as Partial<EventTarget>;
  if (target.addEventListener) {
    target.addEventListener('online', listener);
    return () => target.removeEventListener?.('online', listener);
  }
  return () => {};
};

export function usePushRegistration(
  options: UsePushRegistrationOptions = {},
): UsePushRegistrationReturn {
  const [state, setState] = useState<PushRegistrationState | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isOptedOut, setIsOptedOut] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | undefined>(undefined);
  const pendingAction = useRef<PendingOptAction | null>(null);
  const mounted = useRef(true);

  // Read through a ref so inline option callbacks don't change what we return.
  const latest = useLatest(options);
  const subscribeOnline = options.subscribeOnline ?? defaultSubscribeOnline;
  const latestSubscribe = useLatest(subscribeOnline);

  useEffect(() => {
    mounted.current = true;
    const stored = getStoredRegistration();
    if (stored) setState(stored);
    setIsOptedOut(getOptOutState());
    void reconcileOptOutOnLaunch(async () => {
      const getServer = latest.current.apiGetOptOutFn;
      return getServer ? await getServer() : getOptOutState();
    }).then(() => {
      if (!mounted.current) return;
      setState(getStoredRegistration());
      setIsOptedOut(getOptOutState());
    });
    return () => {
      mounted.current = false;
    };
  }, []);

  const flushPendingAction = useCallback(async () => {
    const action = pendingAction.current;
    if (!action || !latest.current.apiOptOutFn) {
      if (action && !latest.current.apiOptOutFn) {
        pendingAction.current = null;
        clearPendingOptOutSync();
        if (mounted.current) {
          setSyncStatus('idle');
          setSyncError(undefined);
        }
      }
      return;
    }
    if (!(latest.current.isOnline ?? defaultIsOnline)()) {
      if (mounted.current) setSyncStatus('pending');
      return;
    }

    if (mounted.current) {
      setSyncStatus('pending');
      setSyncError(undefined);
    }

    try {
      await latest.current.apiOptOutFn(action.optedOut);
      if (pendingAction.current === action) {
        pendingAction.current = null;
        clearPendingOptOutSync();
      }
      if (mounted.current) {
        setSyncStatus('idle');
        setSyncError(undefined);
      }
    } catch (error) {
      if (mounted.current) {
        setSyncStatus('failed');
        setSyncError(error instanceof Error ? error.message : 'Failed to sync push settings');
      }
    }
  }, [latest]);

  useEffect(() => {
    return latestSubscribe.current(() => {
      void flushPendingAction();
    });
  }, [flushPendingAction, latestSubscribe]);

  const register = useCallback(
    async (deviceToken: string) => {
      setIsLoading(true);
      try {
        const result = await registerDevice(deviceToken, latest.current.apiRegisterFn);
        if (result.success) {
          const updated = getStoredRegistration();
          if (updated && mounted.current) setState(updated);
          if (mounted.current) setIsOptedOut(false);
        }
        return result;
      } finally {
        if (mounted.current) setIsLoading(false);
      }
    },
    [latest],
  );

  const unregister = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await unregisterDevice(latest.current.apiUnregisterFn);
      if (result.success && mounted.current) {
        setState(null);
      }
      return result;
    } finally {
      if (mounted.current) setIsLoading(false);
    }
  }, [latest]);

  const applyOptAction = useCallback(
    (optedOut: boolean) => {
      if (optedOut) {
        optOutService();
      } else {
        optInService();
      }
      setIsOptedOut(optedOut);
      const stored = getStoredRegistration();
      if (stored) setState({ ...stored, optOut: optedOut });

      if (!latest.current.apiOptOutFn) {
        setSyncStatus('idle');
        setSyncError(undefined);
        return;
      }

      pendingAction.current = { optedOut };
      setPendingOptOutSync(optedOut);
      setSyncStatus('pending');
      setSyncError(undefined);
      void flushPendingAction();
    },
    [flushPendingAction, latest],
  );

  const optOut = useCallback(() => {
    applyOptAction(true);
  }, [applyOptAction]);

  const optIn = useCallback(() => {
    applyOptAction(false);
  }, [applyOptAction]);

  const refresh = useCallback(() => {
    const stored = getStoredRegistration();
    if (stored) setState(stored);
    setIsOptedOut(getOptOutState());
  }, []);

  return {
    state,
    isLoading,
    isOptedOut,
    syncStatus,
    syncError,
    register,
    unregister,
    optOut,
    optIn,
    refresh,
  };
}
