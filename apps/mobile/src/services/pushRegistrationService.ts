import { getStorage } from '../storage/storage';

export type PushPermissionStatus = 'granted' | 'denied' | 'default';

export interface PushRegistrationData {
  deviceToken: string;
  platform: 'ios' | 'android' | 'web';
  optIn: boolean;
  registeredAtIso: string;
}

export interface PushRegistrationResult {
  success: boolean;
  deviceToken?: string;
  error?: string;
  permissionState: PushPermissionStatus;
}

export interface PushRegistrationState {
  isRegistered: boolean;
  deviceToken: string | null;
  platform: 'ios' | 'android' | 'web';
  permissionState: PushPermissionStatus;
  registeredAtIso: string | null;
  optOut: boolean;
}

const STORAGE_KEY = 'sidewalk_push_registration_v1';
const OPT_OUT_KEY = 'sidewalk_push_opt_out_v1';

export function getStoredRegistration(): PushRegistrationState | null {
  const raw = getStorage().getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PushRegistrationState;
  } catch {
    return null;
  }
}

export function saveRegistration(state: PushRegistrationState): void {
  getStorage().setItem(STORAGE_KEY, JSON.stringify(state));
}

export function clearRegistration(): void {
  getStorage().removeItem(STORAGE_KEY);
  getStorage().removeItem(OPT_OUT_KEY);
}

export function getOptOutState(): boolean {
  return getStorage().getItem(OPT_OUT_KEY) === 'true';
}

export function setOptOutState(optedOut: boolean): void {
  getStorage().setItem(OPT_OUT_KEY, String(optedOut));
}

function detectPlatform(): 'ios' | 'android' | 'web' {
  if (typeof navigator === 'undefined') return 'web';
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  return 'web';
}

export async function requestPushPermission(): Promise<PushPermissionStatus> {
  if (typeof Notification === 'undefined') return 'default';
  try {
    const result = await Notification.requestPermission();
    return result as PushPermissionStatus;
  } catch {
    return 'default';
  }
}

export function buildPushRegistrationData(
  deviceToken: string,
  platform: 'ios' | 'android' | 'web',
): PushRegistrationData {
  return {
    deviceToken,
    platform,
    optIn: true,
    registeredAtIso: new Date().toISOString(),
  };
}

export function buildInitialState(
  token: string,
  permissionState: PushPermissionStatus,
): PushRegistrationState {
  return {
    isRegistered: true,
    deviceToken: token,
    platform: detectPlatform(),
    permissionState,
    registeredAtIso: new Date().toISOString(),
    optOut: false,
  };
}

export async function registerDevice(
  deviceToken: string,
  apiRegisterFn?: (data: PushRegistrationData) => Promise<void>,
): Promise<PushRegistrationResult> {
  const permissionState = await requestPushPermission();
  const platform = detectPlatform();
  const data = buildPushRegistrationData(deviceToken, platform);

  try {
    if (apiRegisterFn) {
      await apiRegisterFn(data);
    }

    const state = buildInitialState(deviceToken, permissionState);
    saveRegistration(state);
    setOptOutState(false);

    return {
      success: true,
      deviceToken,
      permissionState,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Registration failed';
    return {
      success: false,
      error: message,
      permissionState,
    };
  }
}

export async function unregisterDevice(
  apiUnregisterFn?: (deviceToken: string) => Promise<void>,
): Promise<{ success: boolean; error?: string }> {
  const stored = getStoredRegistration();
  if (!stored?.deviceToken) {
    return { success: false, error: 'No device registered' };
  }

  try {
    if (apiUnregisterFn) {
      await apiUnregisterFn(stored.deviceToken);
    }
    clearRegistration();
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unregister failed';
    return { success: false, error: message };
  }
}

export function optOut(apiOptOutFn?: (optedOut: boolean) => Promise<void>): void {
  setOptOutState(true);
  const stored = getStoredRegistration();
  if (stored) {
    saveRegistration({ ...stored, optOut: true });
  }
  apiOptOutFn?.(true);
}

export function optIn(apiOptInFn?: (optedOut: boolean) => Promise<void>): void {
  setOptOutState(false);
  const stored = getStoredRegistration();
  if (stored) {
    saveRegistration({ ...stored, optOut: false });
  }
  apiOptInFn?.(false);
}


const PENDING_SYNC_KEY = 'sidewalk_push_opt_out_pending_v1';
const VALUE_MOMENT_KEY = 'sidewalk_value_moment_seen_v1';

/** Local opt-out changes are queued here when the server cannot be reached (#1587). */
export function setPendingOptOutSync(optedOut: boolean): void {
  getStorage().setItem(PENDING_SYNC_KEY, String(optedOut));
}

export function getPendingOptOutSync(): boolean | null {
  const raw = getStorage().getItem(PENDING_SYNC_KEY);
  return raw === null ? null : raw === 'true';
}

export function clearPendingOptOutSync(): void {
  getStorage().removeItem(PENDING_SYNC_KEY);
}

/**
 * On launch the local pending change wins; otherwise the server preference is
 * adopted so the device converges with the account (#1587).
 */
export async function reconcileOptOutOnLaunch(
  getServerOptOut: () => Promise<boolean>,
): Promise<boolean> {
  const pending = getPendingOptOutSync();
  if (pending !== null) {
    clearPendingOptOutSync();
    setOptOutState(pending);
    return pending;
  }
  try {
    const server = await getServerOptOut();
    setOptOutState(server);
    const stored = getStoredRegistration();
    if (stored) saveRegistration({ ...stored, optOut: server });
    return server;
  } catch {
    return getOptOutState();
  }
}

/** Marks that the user reached the value-first moment gating the push prompt (#1585). */
export function markValueMomentSeen(): void {
  getStorage().setItem(VALUE_MOMENT_KEY, 'true');
}

export function hasReachedValueMoment(): boolean {
  return getStorage().getItem(VALUE_MOMENT_KEY) === 'true';
}


const PENDING_SYNC_KEY = 'sidewalk_push_opt_out_pending_v1';
const VALUE_MOMENT_KEY = 'sidewalk_value_moment_seen_v1';

/** Local opt-out changes are queued here when the server cannot be reached (#1587). */
export function setPendingOptOutSync(optedOut: boolean): void {
  getStorage().setItem(PENDING_SYNC_KEY, String(optedOut));
}

export function getPendingOptOutSync(): boolean | null {
  const raw = getStorage().getItem(PENDING_SYNC_KEY);
  return raw === null ? null : raw === 'true';
}

export function clearPendingOptOutSync(): void {
  getStorage().removeItem(PENDING_SYNC_KEY);
}

/**
 * On launch the local pending change wins; otherwise the server preference is
 * adopted so the device converges with the account (#1587).
 */
export async function reconcileOptOutOnLaunch(
  getServerOptOut: () => Promise<boolean>,
): Promise<boolean> {
  const pending = getPendingOptOutSync();
  if (pending !== null) {
    clearPendingOptOutSync();
    setOptOutState(pending);
    return pending;
  }
  try {
    const server = await getServerOptOut();
    setOptOutState(server);
    const stored = getStoredRegistration();
    if (stored) saveRegistration({ ...stored, optOut: server });
    return server;
  } catch {
    return getOptOutState();
  }
}

/** Marks that the user reached the value-first moment gating the push prompt (#1585). */
export function markValueMomentSeen(): void {
  getStorage().setItem(VALUE_MOMENT_KEY, 'true');
}

export function hasReachedValueMoment(): boolean {
  return getStorage().getItem(VALUE_MOMENT_KEY) === 'true';
}


const PENDING_SYNC_KEY = 'sidewalk_push_opt_out_pending_v1';
const VALUE_MOMENT_KEY = 'sidewalk_value_moment_seen_v1';

/** Local opt-out changes are queued here when the server cannot be reached (#1587). */
export function setPendingOptOutSync(optedOut: boolean): void {
  getStorage().setItem(PENDING_SYNC_KEY, String(optedOut));
}

export function getPendingOptOutSync(): boolean | null {
  const raw = getStorage().getItem(PENDING_SYNC_KEY);
  return raw === null ? null : raw === 'true';
}

export function clearPendingOptOutSync(): void {
  getStorage().removeItem(PENDING_SYNC_KEY);
}

/**
 * On launch the local pending change wins; otherwise the server preference is
 * adopted so the device converges with the account (#1587).
 */
export async function reconcileOptOutOnLaunch(
  getServerOptOut: () => Promise<boolean>,
): Promise<boolean> {
  const pending = getPendingOptOutSync();
  if (pending !== null) {
    clearPendingOptOutSync();
    setOptOutState(pending);
    return pending;
  }
  try {
    const server = await getServerOptOut();
    setOptOutState(server);
    const stored = getStoredRegistration();
    if (stored) saveRegistration({ ...stored, optOut: server });
    return server;
  } catch {
    return getOptOutState();
  }
}

/** Marks that the user reached the value-first moment gating the push prompt (#1585). */
export function markValueMomentSeen(): void {
  getStorage().setItem(VALUE_MOMENT_KEY, 'true');
}

export function hasReachedValueMoment(): boolean {
  return getStorage().getItem(VALUE_MOMENT_KEY) === 'true';
}
