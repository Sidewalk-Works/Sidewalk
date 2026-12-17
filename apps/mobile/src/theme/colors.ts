// Palette for light and dark themes (#1615). Every text token is at least
// 4.5:1 against the background it is paired with, and interactive tokens
// against the surfaces they sit on, meeting WCAG AA in both themes.

export interface ThemePalette {
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  textDisabled: string;
  primary: string;
  onPrimary: string;
  success: string;
  warning: string;
  danger: string;
  border: string;
}

export const lightPalette: ThemePalette = {
  background: '#ffffff',
  surface: '#f8fafc',
  textPrimary: '#0f172a', // ~17:1 on background
  textSecondary: '#475569', // ~7.5:1 on background
  textDisabled: '#64748b', // ~4.8:1 on background
  primary: '#1d4ed8', // ~7.6:1 on background
  onPrimary: '#ffffff',
  success: '#15803d', // ~5.0:1 on background
  warning: '#92400e', // ~6.0:1 on background
  danger: '#b91c1c', // ~5.9:1 on background
  border: '#cbd5e1',
};

export const darkPalette: ThemePalette = {
  background: '#0b1220',
  surface: '#111a2c',
  textPrimary: '#f8fafc', // ~16:1 on background
  textSecondary: '#cbd5e1', // ~11:1 on background
  textDisabled: '#94a3b8', // ~7:1 on background
  primary: '#93c5fd', // ~10:1 on background
  onPrimary: '#0b1220',
  success: '#86efac', // ~13:1 on background
  warning: '#fcd34d', // ~12:1 on background
  danger: '#fca5a5', // ~10:1 on background
  border: '#334155',
};

export const themeColors = { light: lightPalette, dark: darkPalette };
