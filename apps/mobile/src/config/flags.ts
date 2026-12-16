import { useSyncExternalStore } from 'react';

export const DEFAULT_FLAGS = { map: false, onboarding: false };
export type Flag = keyof typeof DEFAULT_FLAGS;

let remote: Partial<Record<Flag, boolean>> = {};
const overrides: Partial<Record<Flag, boolean>> = {};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

const dev = () => typeof __DEV__ !== 'undefined' && __DEV__;

export function getFlag(flag: Flag): boolean {
  return (dev() ? overrides[flag] : undefined) ?? remote[flag] ?? DEFAULT_FLAGS[flag];
}

/** Ignored outside development builds. */
export function setOverride(flag: Flag, value: boolean | undefined): void {
  if (!dev()) return;
  if (value === undefined) delete overrides[flag];
  else overrides[flag] = value;
  emit();
}

/** Applies remote config. Any failure leaves the current values (defaults when offline). */
export async function loadRemoteFlags(url: string, fetchFn: typeof fetch = fetch): Promise<void> {
  try {
    const res = await fetchFn(url);
    if (!res.ok) return;
    const body = (await res.json()) as Record<string, unknown>;
    remote = Object.fromEntries(
      Object.entries(body).filter(([k, v]) => k in DEFAULT_FLAGS && typeof v === 'boolean'),
    );
    emit();
  } catch {
    // Keep what we have.
  }
}

export function useFlag(flag: Flag): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => getFlag(flag),
  );
}
