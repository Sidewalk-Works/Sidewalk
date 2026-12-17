// Pluralization and right-to-left layout helpers (#1621, #1623).
import { I18nManager } from 'react-native';

export interface PluralForms {
  one: string;
  other: string;
}

/** Locale-aware plural form selection with `{count}` interpolation (#1623). */
export function pluralize(count: number, forms: PluralForms, locale = 'en'): string {
  const rules =
    typeof Intl !== 'undefined' && 'PluralRules' in Intl ? new Intl.PluralRules(locale) : null;
  const category = rules ? rules.select(count) : count === 1 ? 'one' : 'other';
  const template = category === 'one' ? forms.one : forms.other;
  return template.replace('{count}', String(count));
}

/** True when the app is running in a right-to-left layout (#1621). */
export function isRTL(): boolean {
  return I18nManager.isRTL;
}

/** Row direction that flips for RTL layouts (#1621). */
export function rowDirection(): 'row' | 'row-reverse' {
  return I18nManager.isRTL ? 'row-reverse' : 'row';
}

/** Start-aligned text alignment that flips for RTL layouts (#1621). */
export function textAlignStart(): 'left' | 'right' {
  return I18nManager.isRTL ? 'right' : 'left';
}

/** Horizontal padding ordered [start, end] so callers stay direction-agnostic (#1621). */
export function paddingStartEnd(start: number, end: number): { paddingLeft: number; paddingRight: number } {
  return I18nManager.isRTL ? { paddingLeft: end, paddingRight: start } : { paddingLeft: start, paddingRight: end };
}
