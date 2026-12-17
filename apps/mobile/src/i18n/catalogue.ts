// String catalogue and locale-aware formatting (#1617, #1619). Device locale
// comes from expo-localization; formatting uses Intl with that locale tag.
import * as Localization from 'expo-localization';

export const messages = {
  en: {
    signIn: 'Sign in',
    newReport: 'New report',
    profile: 'Profile',
    settings: 'Settings',
    inboxEmpty: 'You are all caught up.',
    reportCount: '{count} reports',
    submit: 'Submit report',
  },
} as const;

export type Locale = keyof typeof messages;
export type MessageKey = keyof (typeof messages)['en'];

export function localeTag(): string {
  const device = Localization.getDeviceLocale?.();
  return typeof device === 'string' ? device : 'en';
}

export function currentLocale(): Locale {
  return localeTag().toLowerCase().startsWith('en') ? 'en' : 'en';
}

/** Catalogue lookup with `{placeholder}` interpolation (#1617). */
export function t(key: MessageKey, params: Record<string, string | number> = {}, locale: Locale = currentLocale()): string {
  let text: string = messages[locale][key];
  for (const [name, value] of Object.entries(params)) {
    text = text.split(`{${name}}`).join(String(value));
  }
  return text;
}

/** Locale-aware absolute dates, e.g. profile timestamps (#1619). */
export function formatDate(iso: string, locale = localeTag()): string {
  return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(iso));
}

/** Locale-aware numbers, e.g. report counts (#1619). */
export function formatNumber(value: number, locale = localeTag()): string {
  return new Intl.NumberFormat(locale).format(value);
}

/** Locale-aware relative times, e.g. "3 days ago" for case updates (#1619). */
export function formatRelativeTime(iso: string, now = new Date(), locale = localeTag()): string {
  const diffSeconds = Math.round((new Date(iso).getTime() - now.getTime()) / 1000);
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['year', 31536000],
    ['month', 2592000],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  const abs = Math.abs(diffSeconds);
  const [unit, size] = units.find(([, seconds]) => abs >= seconds) ?? ['minute', 60];
  return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(Math.round(diffSeconds / size), unit);
}
