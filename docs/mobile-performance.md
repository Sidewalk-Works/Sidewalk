# Mobile performance

## Cold-start budget

| Platform | Budget (cold start to interactive) | Baseline |
| --- | --- | --- |
| Android (mid-range device, release build) | 2.5 s | not yet measured |
| iOS (iPhone 12 or newer, release build) | 2.0 s | not yet measured |

## How to measure

1. Build a release build on a physical device.
2. Force-quit, then launch and read `[startup] js-to-interactive` from the device log.
3. On Android, `adb shell am start -W <package>/.MainActivity` gives the native total.
4. Take the median of five launches and record it above.

## Bundle size

Hermes is the engine and Metro `inlineRequires` is on. CI writes the exported
bundle sizes to the job summary of every pull request. Threshold: investigate
when a platform bundle grows by more than 10% or passes 4 MB. It does not fail the build.
