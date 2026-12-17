// Accessibility helpers: announcements for async results and errors (#1607)
// and subscriptions for Reduce Motion / Reduce Transparency (#1609).
import { AccessibilityInfo, EmitterSubscription } from 'react-native';

/** Speaks a message to screen-reader users, e.g. the outcome of a network call (#1607). */
export function announceForScreenReader(message: string): void {
  AccessibilityInfo.announceForAccessibility(message);
}

/** True when the user has enabled a screen reader right now. */
export async function isScreenReaderEnabled(): Promise<boolean> {
  try {
    return await AccessibilityInfo.isScreenReaderEnabled();
  } catch {
    return false;
  }
}

export function subscribeScreenReaderEnabled(listener: (enabled: boolean) => void): EmitterSubscription {
  return AccessibilityInfo.addEventListener('screenReaderEnabled', listener);
}

/** True when the OS Reduce Motion setting is on (#1609). */
export async function prefersReducedMotion(): Promise<boolean> {
  try {
    return await AccessibilityInfo.isReduceMotionEnabled();
  } catch {
    return false;
  }
}

export function subscribeReduceMotion(listener: (enabled: boolean) => void): EmitterSubscription {
  return AccessibilityInfo.addEventListener('reduceMotionEnabled', listener);
}

/** True when the OS Reduce Transparency setting is on (#1609). */
export async function prefersReducedTransparency(): Promise<boolean> {
  try {
    return await AccessibilityInfo.isReduceTransparencyEnabled();
  } catch {
    return false;
  }
}

export function subscribeReduceTransparency(listener: (enabled: boolean) => void): EmitterSubscription {
  return AccessibilityInfo.addEventListener('reduceTransparencyEnabled', listener);
}
