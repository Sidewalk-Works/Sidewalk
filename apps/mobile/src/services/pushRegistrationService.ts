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


/** Re-registers the device when the OS token differs from the stored one (#1575). */
export async function ensureCurrentRegistration(
  currentToken: string | null,
  apiRegisterFn?: (data: PushRegistrationData) => Promise<void>,
): Promise<PushRegistrationState | null> {
  const stored = getStoredRegistration();
  if (!currentToken) return stored;
  if (stored?.deviceToken === currentToken && stored.isRegistered && !stored.optOut) return stored;

  const platform = detectPlatform();
  const state: PushRegistrationState = {
    isRegistered: true,
    deviceToken: currentToken,
    platform,
    permissionState: 'granted',
    registeredAtIso: new Date().toISOString(),
    optOut: getOptOutState(),
  };
  saveRegistration(state);
  if (apiRegisterFn) {
    try {
      await apiRegisterFn(buildPushRegistrationData(currentToken, platform));
    } catch {
      // Retried on the next launch; the local state already holds the new token.
    }
  }
  return state;
}

const PREFS_KEY = 'sidewalk_notification_preferences_v1';

export interface NotificationPreferences {
  /** Quiet hours: pushes are suppressed inside this window (#1579). */
  quietHours: { enabled: boolean; start: string; end: string };
  /** Per-category delivery preferences (#1577). */
  categories: { reports: boolean; cases: boolean; system: boolean };
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  quietHours: { enabled: false, start: '22:00', end: '07:00' },
  categories: { reports: true, cases: true, system: true },
};

export function loadNotificationPreferences(): NotificationPreferences {
  const raw = getStorage().getItem(PREFS_KEY);
  if (!raw) return DEFAULT_NOTIFICATION_PREFERENCES;
  try {
    return { ...DEFAULT_NOTIFICATION_PREFERENCES, ...(JSON.parse(raw) as Partial<NotificationPreferences>) };
  } catch {
    return DEFAULT_NOTIFICATION_PREFERENCES;
  }
}

export function saveNotificationPreferences(prefs: NotificationPreferences): void {
  getStorage().setItem(PREFS_KEY, JSON.stringify(prefs));
}

/** True when `at` (HH:mm) falls inside the stored quiet-hours window (#1579). */
export function isInQuietHours(prefs: NotificationPreferences, at = new Date()): boolean {
  if (!prefs.quietHours.enabled) return false;
  const minutes = (hhmm: string): number => {
    const [h, m] = hhmm.split(':').map((part) => Number.parseInt(part, 10));
    return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : -1;
  };
  const now = at.getHours() * 60 + at.getMinutes();
  const start = minutes(prefs.quietHours.start);
  const end = minutes(prefs.quietHours.end);
  if (start < 0 || end < 0) return false;
  return start <= end ? now >= start && now < end : now >= start || now < end;
}
