// Validation and sanitisation for untrusted inputs: deep links and push
// notification payloads (#1645). Everything that arrives from outside the
// app goes through one of these helpers before it reaches navigation or UI.

export type DeepLinkTarget =
  | { kind: 'report'; id: string }
  | { kind: 'case'; id: string }
  | { kind: 'inbox' }
  | null;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_HTTPS_HOSTS = new Set(['sidewalk.works', 'www.sidewalk.works']);

/** Parses a deep link and returns only allow-listed targets; anything else is rejected. */
export function parseDeepLink(url: string | null | undefined): DeepLinkTarget {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const scheme = parsed.protocol.replace(':', '').toLowerCase();
  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return '';
      }
    });

  if (scheme === 'sidewalk') return route(host, segments);
  if (scheme === 'https' && ALLOWED_HTTPS_HOSTS.has(host)) return route(segments[0] ?? '', segments.slice(1));
  return null;
}

function route(firstSegment: string, segments: string[]): DeepLinkTarget {
  if (firstSegment === 'inbox' || segments[0] === 'inbox') return { kind: 'inbox' };
  const [kind, id] = segments.length >= 2 ? segments : [firstSegment, segments[0] ?? ''];
  if (kind === 'reports' && UUID.test(id)) return { kind: 'report', id };
  if (kind === 'cases' && UUID.test(id)) return { kind: 'case', id };
  return null;
}

export interface SanitizedNotification {
  title: string;
  body: string;
  reportId?: string;
  caseId?: string;
}

const MAX_TITLE = 80;
const MAX_BODY = 300;

/** Clamps and strips a push payload to known fields, dropping control characters. */
export function sanitizeNotificationPayload(input: unknown): SanitizedNotification | null {
  if (typeof input !== 'object' || input === null) return null;
  const source = input as Record<string, unknown>;
  const text = (value: unknown, limit: number) =>
    typeof value === 'string'
      ? value
          .replace(/[\u0000-\u001f\u007f]/g, ' ')
          .trim()
          .slice(0, limit)
      : '';
  const id = (value: unknown) => (typeof value === 'string' && UUID.test(value) ? value : undefined);

  const title = text(source.title, MAX_TITLE);
  const body = text(source.body, MAX_BODY);
  if (!title && !body) return null;
  return {
    title: title || 'Sidewalk',
    body,
    reportId: id(source.reportId),
    caseId: id(source.caseId),
  };
}
