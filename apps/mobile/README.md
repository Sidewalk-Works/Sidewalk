# Sidewalk Mobile

Expo / React Native app. This is an early foundation: it has a home screen and
push-notification components, but no sign-in or report screens yet.

## Prerequisites

- Node.js 22 and pnpm (the version in the root `package.json`)
- Xcode with a simulator, or Android Studio with an emulator, or Expo Go

## Set up and run

From the repository root:

```bash
pnpm install
cp apps/mobile/.env.example apps/mobile/.env
pnpm --filter @sidewalk/mobile dev
```

Then press `i` (iOS), `a` (Android), or scan the QR code with Expo Go.

## Environment

| Variable | Meaning |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | API base URL |
| `EXPO_PUBLIC_CONFIG_URL` | Optional JSON with feature flags and `minimumMobileVersion` |

## Networking

The API is the NestJS app in `apps/api`, served on port 4000 under `/api/v1`
with cookie sessions. It has no push-notification endpoints yet.

| Running on | `EXPO_PUBLIC_API_URL` |
| --- | --- |
| iOS Simulator | `http://localhost:4000` |
| Android Emulator | `http://10.0.2.2:4000` |
| Physical device | `http://<your LAN IP>:4000`, same network |

## Scripts

`dev`, `ios`, `android`, `lint`, `typecheck`, `test`, run with
`pnpm --filter @sidewalk/mobile <script>`.

## Layout

| Folder | Contents |
| --- | --- |
| `src/components` | UI components, including the push prompt and settings |
| `src/hooks` | `usePushRegistration` |
| `src/services` | Push registration state and storage |
| `src/config` | Feature flags, network constants |
| `src/features` | Self-contained features (`update`) |
| `src/utils` | Analytics, platform helpers |

The push flow is: prompt → `usePushRegistration` → `pushRegistrationService`.

## Flags and analytics

`useFlag(name)` reads defaults in `src/config/flags.ts`, overridden by the config
URL. Development builds show override switches.

`track(event)` only sends events and properties listed here; no provider is
connected yet.

| Event | Properties |
| --- | --- |
| `app_opened` | none |
| `signup_completed` | none |
| `report_submitted` | `hasPhoto` |
| `push_opt_changed` | `optedOut` |

## Troubleshooting

- Requests fail on a phone: use the LAN IP and allow port 4000 through the firewall.
- Stale bundle: restart with `pnpm --filter @sidewalk/mobile dev --clear`.
- Push does not arrive in Expo Go: use a development build.
