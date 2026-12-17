import * as Sentry from '@sentry/react-native';

const PII: [RegExp, string][] = [
  [/Bearer\s+[\w.~+/=-]+/gi, 'Bearer [redacted]'],
  [/\b(?:Expo|Exponent)PushToken\[[^\]]*\]/g, '[token]'],
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]'],
  [/-?\d{1,3}\.\d{4,}\s*,\s*-?\d{1,3}\.\d{4,}/g, '[coordinates]'],
];

/** Scrubs every string in an event before it leaves the device. */
export function scrubEvent<T>(value: T, depth = 0): T {
  if (typeof value === 'string') return PII.reduce<string>((s, [re, to]) => s.replace(re, to), value) as T;
  if (value === null || typeof value !== 'object' || depth > 8) return value;
  if (Array.isArray(value)) return value.map((v) => scrubEvent(v, depth + 1)) as T;
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, k === 'user' || k === 'cookies' ? undefined : scrubEvent(v, depth + 1)]),
  ) as T;
}

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

/** Does nothing without a DSN, so development and forks stay silent. */
export function initMonitoring(): void {
  if (!dsn) return;
  Sentry.init({ dsn, sendDefaultPii: false, beforeSend: (event) => scrubEvent(event) });
}

export function captureError(error: unknown, componentStack?: string): void {
  if (!dsn) {
    console.error(scrubEvent(String(error)));
    return;
  }
  Sentry.captureException(error, { extra: { componentStack } });
}
