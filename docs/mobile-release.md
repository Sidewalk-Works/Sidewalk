# Mobile release

## Data collection inventory

What the app in this repository sends today. Recheck it against the code before
every submission.

| Data | When | Recipient | Linked to user | Purpose |
| --- | --- | --- | --- | --- |
| Push device token, platform | Enabling notifications (no server endpoint yet) | Sidewalk API | Yes | Notifications |
| Push opt-out choice | Changing the setting | Sidewalk API | Yes | Preferences |
| Crash reports, scrubbed of email, tokens and coordinates | On error, if a DSN is set | Sentry | No | Stability |

No location, photos, contacts or advertising identifiers are collected yet. No
data is sold or used for tracking. Traffic is encrypted in transit.

## Screenshots plan

iPhone 6.9", iPad 13", Android phone and 10" tablet: home, notification
settings, and report screens once they exist.

## Reviewer instructions

The app has no sign-in screen yet. When it does, create a dedicated reviewer
account in production, put its credentials in App Store Connect and Play Console
(never in this repository), and verify it before each submission. Tell reviewers
how to reach notification settings.

## Required secrets

| Secret | Stored in |
| --- | --- |
| `EXPO_TOKEN` | GitHub Actions |
| `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SENTRY_DSN` | EAS environment |
| `SENTRY_AUTH_TOKEN` (source map upload) | EAS secret |
| Apple and Google store credentials | EAS credentials |

## Release steps

1. Bump `version` in `apps/mobile/app.json` and merge to `trunk`.
2. Confirm the Mobile workflow is green.
3. Build: `npx eas-cli build --profile production --platform all` (needs `eas.json`).
4. Test the build through TestFlight and the Play internal track.
5. Submit: `npx eas-cli submit --platform all`.
6. Tag the commit `mobile-v<version>` and use the same version as the Sentry release.
7. Check the Sentry dashboard for readable stack traces.

## Rollback

- Not yet released: halt the rollout in Play Console, or remove the build from review.
- Released: stores cannot downgrade. Ship a higher version built from the last good tag.
- JavaScript only, with EAS Update configured: `npx eas-cli update:republish --channel production`.
