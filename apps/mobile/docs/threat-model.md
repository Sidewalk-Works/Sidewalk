# Mobile threat model and secure-coding checklist

Scope: the Expo app in `apps/mobile`. Backend trust boundary: the NestJS API
under `/api/v1` with cookie sessions and CSRF echo headers.

## Assets

- Session cookies (HttpOnly) and the CSRF token mirrored in secure storage.
- Report content typed by users, including optional photos and coordinates.
- Push registration state and the device token issued by Expo.

## Actors

- Signed-in citizen (normal app user).
- Anonymous network observer (public transport Wi-Fi, carrier middleboxes).
- Malicious payload sender: any party able to deliver a push or deep link to
  the device.

## Trust boundaries and threats

| Boundary | Threat | Mitigation |
| --- | --- | --- |
| Network | Token or report interception; session cookie leakage | HTTPS-only `EXPO_PUBLIC_API_URL` enforced at startup by `src/config/env.ts`; release builds reject cleartext |
| Deep link entry | Forged routes exfiltrating or corrupting app state | `parseDeepLink` allow-lists `sidewalk://` and `sidewalk.works` hosts, and accepts only UUID report/case ids |
| Push payload entry | Oversized or control-character text reaching UI | `sanitizeNotificationPayload` clamps lengths, strips control characters and drops unknown fields |
| On-device storage | Token or preferences readable by another app | Sensitive values go to `expo-secure-store`; plain storage only holds non-secret preferences |
| Error paths | Stack traces or user content in logs | `ErrorBoundary` logs the error object only; analytics properties are allow-listed in the README |

## Secure-coding checklist

- [ ] Treat every payload from `Linking` or a notification listener as hostile: route it through `src/utils/payloadValidation.ts`.
- [ ] Never write tokens, emails or report bodies to `console` outside `__DEV__`.
- [ ] Keep mutating requests on the shared client so CSRF and refresh handling stay central.
- [ ] Prefer allow-lists over block-lists when accepting identifiers or URLs.
- [ ] Validate field lengths and formats before any network call.
- [ ] Run `pnpm --filter @sidewalk/mobile lint typecheck test` before opening a PR.
