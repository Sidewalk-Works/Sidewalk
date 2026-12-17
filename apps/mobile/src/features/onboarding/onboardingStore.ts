import * as SecureStore from 'expo-secure-store';

const KEY = 'sidewalk_onboarding_seen_v1';

export interface OnboardingStorage {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

export async function hasSeenOnboarding(storage: OnboardingStorage = SecureStore): Promise<boolean> {
  try {
    return (await storage.getItemAsync(KEY)) === 'true';
  } catch {
    // Unreadable storage must not trap the user in onboarding.
    return true;
  }
}

export async function markOnboardingSeen(storage: OnboardingStorage = SecureStore): Promise<void> {
  await storage.setItemAsync(KEY, 'true');
}

export async function resetOnboarding(storage: OnboardingStorage = SecureStore): Promise<void> {
  await storage.deleteItemAsync(KEY);
}
