import type { PushRegistrationState } from './pushRegistrationService';

export interface NotificationTarget {
  kind: 'report' | 'case' | 'inbox';
  id?: string;
}

export interface ForegroundNotification {
  title: string;
  body: string;
}

const foregroundListeners = new Set<(notification: ForegroundNotification) => void>();
const tapListeners = new Set<(target: NotificationTarget) => void>();

function requireNotifications(): typeof import('expo-notifications') | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-notifications');
  } catch {
    return null;
  }
}

import {
  clearRegistration,
  getOptOutState,
  getStoredRegistration,
  saveRegistration,
  setOptOutState,
} from './pushRegistrationService';

export interface PushNotificationManagerConfig {
  onPermissionDenied?: () => void;
  onTokenRefreshed?: (newToken: string) => void;
  onOptOutChanged?: (optedOut: boolean) => void;
}

export class PushNotificationManager {
  constructor(private readonly config: PushNotificationManagerConfig = {}) {}

  getState(): PushRegistrationState | null {
    return getStoredRegistration();
  }

  isOptedOut(): boolean {
    return getOptOutState();
  }

  hasPermission(): boolean {
    if (typeof Notification === 'undefined') return false;
    return Notification.permission === 'granted';
  }

  refreshState(): PushRegistrationState | null {
    const state = getStoredRegistration();
    if (!state) return null;

    const permissionState = this.hasPermission() ? 'granted' : 'denied';
    if (permissionState === 'denied') {
      this.config.onPermissionDenied?.();
    }

    const updated: PushRegistrationState = {
      ...state,
      permissionState,
      optOut: getOptOutState(),
    };
    saveRegistration(updated);
    return updated;
  }

  setOptedOut(optedOut: boolean): void {
    setOptOutState(optedOut);
    const state = getStoredRegistration();
    if (state) {
      saveRegistration({ ...state, optOut: optedOut });
    }
    if (optedOut) {
      clearRegistration();
    }
    this.config.onOptOutChanged?.(optedOut);
  }

  handleTokenRefreshed(newToken: string): void {
    const state = getStoredRegistration();
    if (state) {
      saveRegistration({ ...state, deviceToken: newToken });
    }
    this.config.onTokenRefreshed?.(newToken);
  }

  /** Creates Android notification channels with importance and sound (#1571). */
  async configureAndroidChannels(): Promise<void> {
    const Notifications = requireNotifications();
    if (!Notifications) return;
    try {
      await Notifications.setNotificationChannelAsync('reports', {
        name: 'Report updates',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
      });
      await Notifications.setNotificationChannelAsync('cases', {
        name: 'Case updates',
        importance: Notifications.AndroidImportance.DEFAULT,
        sound: 'default',
      });
      await Notifications.setNotificationChannelAsync('system', {
        name: 'System',
        importance: Notifications.AndroidImportance.LOW,
      });
    } catch {
      // Unsupported runtime (tests, web, iOS).
    }
  }

  /** Emits a foreground push so it shows as an in-app banner instead of being dropped (#1567). */
  emitForegroundPush(notification: ForegroundNotification): void {
    foregroundListeners.forEach((listener) => listener(notification));
  }

  /** Emits a tapped notification so navigation routes to the right screen (#1569). */
  emitNotificationTapped(target: NotificationTarget): void {
    tapListeners.forEach((listener) => listener(target));
  }

  /** Subscribes to foreground pushes for banners and inbox refresh (#1565, #1567). */
  onForegroundPush(listener: (notification: ForegroundNotification) => void): () => void {
    foregroundListeners.add(listener);
    return () => {
      foregroundListeners.delete(listener);
    };
  }

  /** Subscribes to tapped-notification routing (#1569). */
  onNotificationTapped(listener: (target: NotificationTarget) => void): () => void {
    tapListeners.add(listener);
    return () => {
      tapListeners.delete(listener);
    };
  }
}
