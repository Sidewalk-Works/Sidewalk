/** Returns the API URL, refusing cleartext HTTP outside development. */
export function assertSecureApiUrl(url: string | undefined, isDev: boolean): string {
  if (!url) {
    if (isDev) return 'http://localhost:4000';
    throw new Error('EXPO_PUBLIC_API_URL must be set for release builds');
  }
  if (!isDev && !url.toLowerCase().startsWith('https://')) {
    throw new Error('EXPO_PUBLIC_API_URL must use https in release builds');
  }
  return url.replace(/\/+$/, '');
}

export const API_URL = assertSecureApiUrl(
  process.env.EXPO_PUBLIC_API_URL,
  typeof __DEV__ !== 'undefined' ? __DEV__ : false,
);
