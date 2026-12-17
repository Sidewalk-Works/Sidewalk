// Push inbox handling and rich notification content (#1589, #1591).
// expo-notifications is loaded lazily so this module stays importable in
// Jest runs where native modules are absent.

export interface RichNotificationInput {
  title: string;
  body: string;
  imageUrl?: string;
  actions?: ReadonlyArray<{ identifier: string; label: string }>;
}

export interface BuiltNotification {
  title: string;
  body: string;
  imageUri?: string;
  categoryIdentifier?: string;
}

function notifications(): typeof import('expo-notifications') | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-notifications');
  } catch {
    return null;
  }
}

/** Builds rich notification content: a remote image and action buttons (#1591). */
export function buildRichNotification(input: RichNotificationInput): BuiltNotification {
  const image = typeof input.imageUrl === 'string' ? input.imageUrl.trim() : '';
  const actions = input.actions ?? [];
  return {
    title: input.title,
    body: input.body,
    imageUri: /^https:\/\//.test(image) ? image : undefined,
    categoryIdentifier: actions.length
      ? `sidewalk-rich-${actions.map((action) => action.identifier).join('-')}`
      : undefined,
  };
}

/** Clears the app icon badge and all delivered notifications (#1589). Call when the inbox opens. */
export async function clearDeliveredNotifications(): Promise<void> {
  const Notifications = notifications();
  if (!Notifications) return;
  try {
    await Notifications.setBadgeCountAsync(0);
    await Notifications.dismissAllNotificationsAsync();
  } catch {
    // No notification support in this runtime (tests, web); nothing to clear.
  }
}
