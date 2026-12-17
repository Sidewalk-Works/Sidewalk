# Push flows: physical-device checklist and limitations

Push registration runs `usePushRegistration` → `pushRegistrationService`,
and native notifications come from `expo-notifications`. All checks below
require a development build on hardware; Expo Go and simulators do not
exercise the full flow.

## Prerequisites

- An EAS development or preview build installed on a real device (Android
  with FCM configured, iOS with an APNs push capability and a provisioning
  profile that includes it).
- `EXPO_PUBLIC_API_URL` pointing at a reachable API over https.

## Checklist

1. Fresh install, signed out: open the app; the push prompt must not appear
   before onboarding completes.
2. Complete onboarding, then trigger the registration prompt and accept the
   OS permission dialog on both platforms.
3. Confirm the stored state shows `permissionState: 'granted'` in the push
   settings screen and the device appears in the API registration table.
4. Send a push to the device while it is foregrounded: an in-app banner must
   show rather than a silent drop.
5. Send a push while it is backgrounded: the system notification appears with
   the expected channel (Android) and badge count (iOS).
6. Tap the notification: the app returns to the foreground on the intended
   screen.
7. Open the notifications inbox: the app badge count drops to zero and the
   delivered notification is dismissed (`clearDeliveredNotifications`).
8. Deny the permission prompt, reinstall, and verify the prompt is not
   re-shown while permission remains denied at the OS level.
9. Toggle push opt-out in settings and verify a backgrounded device receives
   nothing further.

## Limitations

- The API has no push-notification endpoints yet, so server registration and
  opt-out sync only run through the injectable functions passed to the hook.
- Notification actions and rich images (`buildRichNotification`) are defined
  client-side; categories still need to be registered in a native build
  before buttons appear.
- iOS provisional delivery and Android channel importance behave differently;
  the state row in settings is the single place to read what the OS reports.
- Nothing in this checklist has been executed on hardware by this change.
