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

```bash
pnpm --filter @sidewalk/mobile lint
pnpm --filter @sidewalk/mobile typecheck
pnpm --filter @sidewalk/mobile test
```

## Identifiers and versions

- iOS bundle identifier and Android package: `works.sidewalk.mobile`. Confirm the
  organisation owns this before the first store submission.
- `version` in `app.json` is the user-facing version, bumped by hand per release.
- Build numbers are held by EAS (`appVersionSource: remote`) and auto-increment.

## Over-the-air updates

One-time setup: `npx eas-cli update:configure` adds the project's update URL.
The runtime version follows `version`, so an update only reaches builds with the
same app version. Any native change needs a version bump and a new build.

```bash
npx eas-cli update --channel preview --message "..."
npx eas-cli update --channel production --message "..."
```

### Rollback

Republish the last good update to the channel:

```bash
npx eas-cli update:republish --channel production
```

Or return users to the code shipped in the binary with
`npx eas-cli update:roll-back-to-embedded --channel production`.
