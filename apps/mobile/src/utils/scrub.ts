const RULES: [RegExp, string][] = [
  [/Bearer\s+[\w.~+/=-]+/gi, 'Bearer [redacted]'],
  [/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[token]'],
  [/\b(?:Expo|Exponent)PushToken\[[^\]]*\]/g, '[token]'],
  [/\b(token|password|secret|cookie|api[_-]?key)(["']?\s*[=:]\s*["']?)[^\s"',;&]+/gi, '$1$2[redacted]'],
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]'],
  [/-?\d{1,3}\.\d{4,}\s*,\s*-?\d{1,3}\.\d{4,}/g, '[coordinates]'],
];
const SENSITIVE_KEY = /token|password|secret|cookie|authorization|email|latitude|longitude|^(lat|lng|lon)$/i;

/** Removes tokens, emails and coordinates from anything about to leave the device. */
export function scrub(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return RULES.reduce((s, [re, to]) => s.replace(re, to), value);
  if (value instanceof Error) {
    return { name: value.name, message: scrub(value.message), stack: scrub(value.stack ?? '') };
  }
  if (value === null || typeof value !== 'object') return value;
  if (depth > 6) return '[truncated]';
  if (Array.isArray(value)) return value.map((v) => scrub(v, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, SENSITIVE_KEY.test(k) ? '[redacted]' : scrub(v, depth + 1)]),
  );
}
