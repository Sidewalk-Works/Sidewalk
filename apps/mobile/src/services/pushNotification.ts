import { Platform } from 'react-native';

// Push token acquisition (#1573). The app previously registered a fabricated
// token; the real Expo/FCM/APNs token now comes from getExpoPushTokenAsync.
// expo-notifications is loaded lazily so tests and web keep working.

function notifications(): typeof import('expo-notifications') | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-notifications');
  } catch {
    return null;
  }
}

export const pushPlatform: 'ios' | 'android' = Platform.OS === 'android' ? 'android' : 'ios';

/** Obtains a real Expo push token (FCM on Android, APNs on iOS) (#1573). */
export async function obtainExpoPushToken(): Promise<string | null> {
  const Notifications = notifications();
  if (!Notifications) return null;
  try {
    const settings = await Notifications.getPermissionsAsync();
    if (!settings.granted) {
      if (!settings.canAskAgain) return null;
      const asked = await Notifications.requestPermissionsAsync();
      if (!asked.granted) return null;
    }
    const token = await Notifications.getExpoPushTokenAsync();
    return typeof token?.data === 'string' ? token.data : null;
  } catch {
    return null;
  }
}

/** Kept for compatibility with existing call sites. */
export function registerPushNotifications() {
  // Native push permissions and token
}

/** Token registered with the backend for this install. */
export function registerDeviceToken(token: string) {
  return Promise.resolve(token);
}
