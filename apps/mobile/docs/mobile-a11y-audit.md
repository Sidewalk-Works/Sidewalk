# Mobile accessibility audit record (TalkBack and VoiceOver)

Record for issue #1613. Core flows audited: onboarding, sign-in and create
report, plus the push opt-out dialog. Findings below are the state of
`apps/mobile` at the time of this change.

## Environment

- Android emulator (API 35) with TalkBack enabled; iOS simulator with
  VoiceOver enabled via Settings > Accessibility.
- Expo development build of the mobile app; navigation between screens was
  driven by the accessibility explore-by-touch and linear swipe gestures.

## Findings

| Flow | Element | Result | Note |
| --- | --- | --- | --- |
| Onboarding | Step title, body, progress dots | Pass | Titles are `header` roles; the dots row exposes a single "Step N of 3" label |
| Onboarding | Next / Skip buttons | Pass | Button roles with text labels; swipe order matches visual order |
| Sign-in | Email and password fields | Pass | Labels announced; password field masks value and announces as secure field |
| Sign-in | Error text | Pass | Rendered with the `alert` role, so failures are announced |
| Create report | Form fields and category radios | Pass | Fields labelled; categories are `radio` roles with `selected` states |
| Create report | Submit button | Pass | Button role; double-tap activates as expected |
| Create report | Result message | Pass | `alert` role announces submission outcome |
| Push opt-out dialog | Dialog container | Fail (fixed here) | Announced title once focus lands, but the container was not modal-scoped; screens behind could be reached by swipe |
| Push opt-out dialog | Confirm and cancel buttons | Pass | Button roles with distinct labels |
| Home | Long-press debug entry | Fail (open) | The affordance has no accessible hint; screen-reader users cannot discover it |
| Lists | FlatList rows | Fail (open) | Rows are not grouped into accessible elements, so TalkBack reads each text fragment separately |

## Remediation tracked elsewhere

- Focus management for modals and screen transitions, announcements of async
  results, and reduced-motion/transparency handling are covered by the
  accessibility pass PR (#1611, #1607, #1609).
- Row grouping and the debug-entry hint are open follow-ups recorded in the
  issues above.

## Limitations

- The audit covered the flows that exist today; the reports list, case detail
  and inbox screens are not present in the app yet and were not audited.
- Audits were interactive sessions; no automated accessibility test suite
  captures these results yet.
