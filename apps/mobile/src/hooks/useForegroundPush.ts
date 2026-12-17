import { useCallback, useEffect, useState } from 'react';
import { ForegroundNotification, PushNotificationManager } from '../services/pushNotificationManager';

export interface ForegroundBanner {
  title: string;
  body: string;
}

/**
 * Subscribes to foreground pushes: surfaces an in-app banner (#1567) and
 * signals the caller to refresh the inbox (#1565).
 */
export function useForegroundPush(
  manager: PushNotificationManager,
  onPush?: () => void,
): { banner: ForegroundBanner | null; dismiss: () => void } {
  const [banner, setBanner] = useState<ForegroundBanner | null>(null);

  useEffect(() => {
    const unsubscribe = manager.onForegroundPush((notification: ForegroundNotification) => {
      setBanner({ title: notification.title, body: notification.body });
      onPush?.();
    });
    return unsubscribe;
  }, [manager, onPush]);

  const dismiss = useCallback(() => setBanner(null), []);

  return { banner, dismiss };
}
