/** True when `current` is older than `minimum` (dotted numeric versions). */
export function isBelowMinimum(current: string, minimum: string): boolean {
  const a = current.split('.').map(Number);
  const b = minimum.split('.').map(Number);
  if ([...a, ...b].some(Number.isNaN)) return false;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff < 0;
  }
  return false;
}

/** Never blocks when the check cannot be made (offline, error, missing field). */
export async function needsUpdate(url: string, current: string, fetchFn: typeof fetch = fetch): Promise<boolean> {
  try {
    const res = await fetchFn(url);
    if (!res.ok) return false;
    const { minimumMobileVersion } = (await res.json()) as { minimumMobileVersion?: unknown };
    return typeof minimumMobileVersion === 'string' && isBelowMinimum(current, minimumMobileVersion);
  } catch {
    return false;
  }
}
